#!/usr/bin/env bash
# The image of the console, alone and then in a k3d cluster named calada-console, or $K3D_CLUSTER.
# Needs docker, k3d, kubectl, curl and jq. Builds the image, unless $CONSOLE_IMAGE names one that Docker has.
set -euo pipefail
cd "$(dirname "$0")/.."
k3d=${K3D_CLUSTER:-calada-console}
KUBECONFIG=$(k3d kubeconfig write "$k3d")
export KUBECONFIG
started=()
forward=
finish() {
  [[ -z $forward ]] || kill "$forward" || true
  [[ ${#started[@]} == 0 ]] || docker rm -f "${started[@]}" >/dev/null
}
trap finish EXIT

same() { # same <what> <expected> <actual>
  [[ $3 == "$2" ]] || { echo "FAIL $1: expected '$2', got '$3'"; exit 1; }
  echo "ok   $1"
}
if [[ -n ${CONSOLE_IMAGE:-} ]]; then docker tag "$CONSOLE_IMAGE" calada-console:dev; else docker build -t calada-console:dev .; fi

start() { # start <name of the installation>: prints the address of its console
  local container
  container=$(docker run -d --read-only --tmpfs /tmp --cap-drop ALL -p 127.0.0.1::8080 \
    -e "VITE_API_URL=https://api.$1.example.org" -e "VITE_AUTH_ISSUER=https://id.$1.example.org/realms/calada" calada-console:dev)
  echo "$container $(docker port "$container" 8080)"
}
status() { curl -s -o /dev/null --retry 20 --retry-delay 1 --retry-all-errors -w '%{http_code}' "$1"; }
code() { curl -s -o /dev/null -w '%{http_code}' "$1"; }

read -r container first <<<"$(start one)"
started+=("$container")
read -r container second <<<"$(start two)"
started+=("$container")
same "the console answers, without root and without writing to its disk" "200 200" "$(status "$first") $(status "$second")"
same "it does not run as root" 101 "$(docker exec "$container" id -u)"
same "one image serves an installation" "https://api.one.example.org https://id.one.example.org/realms/calada calada-console" \
  "$(curl -s "$first/settings.json" | jq -r '"\(.apiUrl) \(.issuer) \(.clientId)"')"
same "and another one" "https://api.two.example.org https://id.two.example.org/realms/calada calada-console" \
  "$(curl -s "$second/settings.json" | jq -r '"\(.apiUrl) \(.issuer) \(.clientId)"')"
same "a page opens directly" "$(curl -s "$first/")" "$(curl -s "$first/projects/boutique")"
script=$(curl -s "$first/" | grep -o '/assets/[^"]*\.js' | head -1)
same "its script is there, and one that is missing is not the page" "200 404" "$(code "$first$script") $(code "$first/assets/none.js")"

refused() { # refused <what> <message> <docker options...>
  local answer code=0
  answer=$(docker run --rm "${@:3}" calada-console:dev 2>&1) || code=$?
  same "$1" "1 $2" "$code $answer"
}
api=VITE_API_URL=https://api.example.org issuer=VITE_AUTH_ISSUER=https://id.example.org
refused "it stops without an API" "VITE_API_URL is missing" -e "$issuer"
refused "it stops without an issuer" "VITE_AUTH_ISSUER is missing" -e "$api"
refused "it stops when a setting could break the others" 'VITE_API_URL is not an http address: https://a","issuer":"https://b' \
  -e 'VITE_API_URL=https://a","issuer":"https://b' -e "$issuer"

k3d image import calada-console:dev --cluster "$k3d"
kubectl create namespace calada
kubectl -n calada create configmap calada-console --from-literal "$api" --from-literal "$issuer"
kubectl apply -f deploy/calada-console.yaml
kubectl -n calada rollout status deploy/calada-console --timeout 120s
kubectl -n calada port-forward svc/calada-console 14173:80 >/dev/null &
forward=$!
same "the console answers in a cluster" "200 https://api.example.org" \
  "$(status http://localhost:14173/projects/boutique) $(curl -s http://localhost:14173/settings.json | jq -r .apiUrl)"

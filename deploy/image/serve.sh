#!/bin/sh
# Writes the settings of this installation, then serves the console.
set -eu

fail() {
	echo "$1" >&2
	exit 1
}
address() { # address <name> <value>
	[ -n "$2" ] || fail "$1 is missing"
	printf %s "$2" | grep -Eqx 'https?://[A-Za-z0-9._~:/%-]+' || fail "$1 is not an http address: $2"
	[ "$(printf %s "$2" | wc -l)" -eq 0 ] || fail "$1 has several lines"
}

client=${VITE_AUTH_CLIENT_ID:-calada-console}
address VITE_API_URL "${VITE_API_URL:-}"
address VITE_AUTH_ISSUER "${VITE_AUTH_ISSUER:-}"
case $client in
*[!A-Za-z0-9._-]*) fail "VITE_AUTH_CLIENT_ID has a character that is not allowed: $client" ;;
esac

mkdir -p /tmp/console
printf '{"apiUrl":"%s","issuer":"%s","clientId":"%s"}\n' "$VITE_API_URL" "$VITE_AUTH_ISSUER" "$client" >/tmp/console/settings.json
exec nginx -g 'daemon off;'

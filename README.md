# console

La console web de [Calada](https://github.com/calada-cloud), le cloud interne open source.

> Statut : l'accueil du projet, les services, le catalogue, la vue d'ensemble de l'infra, les organisations, les équipes, les quotas et le journal fonctionnent. Quand l'API est configurée, la connexion passe par FerrisKey et tous les écrans lisent l'API.

## Lancer

```sh
pnpm install
pnpm dev
```

En développement, le compte, en haut à droite, permet de changer de compte d'exemple et de rendre les réponses lentes ou en échec.

## Brancher l'API

| Variable | Rôle |
|---|---|
| `VITE_API_URL` | Adresse de l'API de Calada. Sans elle, la console reste sur les comptes d'exemple. |
| `VITE_AUTH_ISSUER` | Émetteur OpenID Connect de FerrisKey. Obligatoire avec `VITE_API_URL`. |
| `VITE_AUTH_CLIENT_ID` | Client public de la console. `calada-console` par défaut. |

Pour travailler avec une API locale, démarre d'abord l'API et FerrisKey du dépôt `api` comme son README le dit, puis :

```sh
VITE_API_URL=http://localhost:4200 VITE_AUTH_ISSUER=http://localhost:4210/realms/calada pnpm dev
```

## Installer dans un cluster

L'image sert la version compilée de la console et lit les mêmes variables à son démarrage. `VITE_API_URL` et `VITE_AUTH_ISSUER` sont obligatoires : s'il en manque une, le conteneur s'arrête et dit laquelle. Il n'y a jamais de comptes d'exemple dans l'image.

L'image est `ghcr.io/calada-cloud/console`, pour `linux/amd64` et `linux/arm64`. Chaque commit de `main` a un tag avec son SHA complet, chaque version `v1.2.3` a le tag `1.2.3`. Un tag ne change jamais d'image.

[`deploy/calada-console.yaml`](deploy/calada-console.yaml) la lance dans le namespace `calada`, avec les réglages de la ConfigMap `calada-console` :

```sh
kubectl create namespace calada
kubectl -n calada create configmap calada-console \
  --from-literal VITE_API_URL=https://api.example.org \
  --from-literal VITE_AUTH_ISSUER=https://id.example.org/realms/calada

ref=<SHA du commit>
curl -sSfL "https://raw.githubusercontent.com/calada-cloud/console/$ref/deploy/calada-console.yaml" \
  | sed "s|calada-console:dev|ghcr.io/calada-cloud/console:$ref|" | kubectl apply -f -
```

Pour une version publiée, utilise `v1.2.3` dans l'adresse et `1.2.3` comme tag de l'image.

Si l'API est déjà installée dans ce cluster, le namespace existe : passe la première commande. Après un changement de la ConfigMap, relance la console avec `kubectl -n calada rollout restart deploy/calada-console`.

L'adresse de la console, par exemple `https://console.example.org`, doit aussi être connue :

- de l'API, dans `ALLOWED_ORIGINS` ;
- de FerrisKey, avec `https://console.example.org/callback` dans les adresses de retour du client `calada-console`.

Le manifeste ne contient ni ingress ni TLS.

## Vérifier

```sh
pnpm check
pnpm typecheck
pnpm test
pnpm build
```

`tests/image.sh` construit l'image et la vérifie, seule puis dans un cluster k3d vide :

```sh
k3d cluster create calada-console --kubeconfig-update-default=false
tests/image.sh
k3d cluster delete calada-console
```

## Contribuer

L'architecture, les écrans et les règles sont dans [`docs/kit/PROMPT.md`](docs/kit/PROMPT.md).

## Licence

[Apache 2.0](LICENSE)

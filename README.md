# console

La console web de [Calada](https://github.com/calada-cloud), le cloud interne open source.

> Statut : l'accueil du projet, les services, le catalogue, la vue d'ensemble de l'infra, les organisations, les équipes, les quotas et le journal fonctionnent. Quand l'API est configurée, la connexion passe par FerrisKey ; les autres données restent en mémoire.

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

## Vérifier

```sh
pnpm check
pnpm typecheck
pnpm test
pnpm build
```

## Contribuer

L'architecture, les écrans et les règles sont dans [`docs/kit/PROMPT.md`](docs/kit/PROMPT.md).

## Licence

[Apache 2.0](LICENSE)

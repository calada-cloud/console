# Construire la console de Calada

Tu construis la console web de **Calada**, un cloud interne open source. Une équipe infra l'installe, puis les autres équipes créent elles-mêmes leurs bases, leurs stockages et leurs applications, dans la limite de leur quota.

L'API n'existe pas encore. Tu construis donc une console complète sur des données en mémoire, prête à brancher sur l'API sans toucher aux écrans.

## 1. Ce que tu as

| Fichier | Usage |
|---|---|
| `maquette/maquette.html` | La maquette cliquable. Ouvre-la dans un navigateur : c'est la référence visuelle. |
| `maquette/captures/` | Chaque écran à 1440 px, et l'accueil à 390 px. |
| `maquette/sources/` | Les sources : mesures exactes, textes, données d'exemple, logique du catalogue et du journal. |
| `depart/styles.css` | Le thème Tailwind v4. À reprendre tel quel. |
| `depart/pixel-icons.ts` | Les 12 icônes en pixel art, en données. |
| `depart/calada-mark-*.svg` | Le logo, pour fond clair (`sombre`) et fond noir (`clair`). |
| `depart/biome.json` | Lint et format. Il bloque les imports qui cassent l'architecture. |

**Les sources disent quoi afficher, pas comment le coder.** Ne copie ni leurs styles en ligne, ni leur moteur, ni leur découpage.

**En cas de désaccord :** ce prompt l'emporte, puis la maquette, puis tes habitudes.

## 2. Stack

- React 19, TypeScript strict, Vite, pnpm.
- Tailwind CSS v4, configuré en CSS. Pas de `tailwind.config`.
- TanStack : **Router** (routes par fichiers), **Query** (données), **Form** (création de service), **Table** (tableaux et journal), **Virtual** (lignes du journal).
- Radix pour les composants accessibles, `lucide-react` pour les icônes d'interface, `class-variance-authority` pour les variantes.
- Biome, Vitest, Testing Library, axe-core.
- Polices `@fontsource-variable/inter` et `@fontsource-variable/jetbrains-mono`, servies par la console. Aucun appel à Google Fonts.

Prends les dernières versions stables et fige-les. **Lis la documentation des versions installées avant d'écrire :** TanStack Table v9, par exemple, n'a pas la même API que la v8.

N'ajoute ni Redux, ni Zustand, ni Axios, ni bibliothèque de graphiques. Les jauges, les barres du journal et la courbe se font en HTML et SVG.

## 3. Architecture hexagonale

**La règle :** le domaine ne connaît ni React, ni TanStack, ni HTTP. Les dépendances vont toujours vers lui.

```
src/
  app/                    composition
    container.ts            choisit les adaptateurs, seul fichier à les importer
    ports.ts                le type qui réunit tous les ports
    router.tsx              router et QueryClient
  modules/<contexte>/
    domain/                 modèles, règles, erreurs, ports. TypeScript pur
    adapters/               memory-*.ts aujourd'hui, http-*.ts demain
    hooks/                  TanStack Query, à travers les ports
    feature/                assemble données et état d'un écran
    ui/                     affichage, tout arrive par les props
  shared/
    domain/                 quantités, identifiants, résultats
    ui/                     boutons, jauges, tableaux, icônes
  routes/                 fichiers minces : paramètres, loader, une feature
```

| Couche | Peut importer |
|---|---|
| `domain` | Du domaine, rien d'autre |
| `adapters` | Le domaine, `fetch`, la validation des réponses |
| `hooks` | Le domaine, les ports reçus du contexte, TanStack Query |
| `ui` | Les types du domaine, `shared/ui` |
| `feature` | `hooks`, `ui`, `domain` |
| `routes` | `feature`, et les options de requête de `hooks` pour les loaders |

**Pas de couche « use case ».** Les règles sont des fonctions pures du domaine, et les hooks appellent les ports directement. Une classe qui ne fait que transmettre un appel n'a pas sa place ici.

### Contextes et ports

| Contexte | Port | Ce qu'il porte |
|---|---|---|
| `catalog` | `CatalogPort` | Les services proposés et leurs champs |
| `services` | `ServicesPort` | Lister, lire, créer, redimensionner, supprimer, accès, restaurer |
| `quotas` | `QuotasPort` | Quota, utilisation et règles d'une équipe |
| `teams` | `TeamsPort` | Équipes, membres, rôles |
| `platform` | `PlatformPort` | Capacité et machines, pour l'équipe infra |
| `audit` | `AuditPort` | Entrées du journal, comptages, suivi en direct |
| `session` | `SessionPort` | Qui est connecté, son rôle, son projet courant |

Un port parle le langage du domaine :

```ts
// modules/services/domain/services.port.ts
export interface ServicesPort {
	list(project: ProjectId, signal?: AbortSignal): Promise<readonly Service[]>
	get(project: ProjectId, name: ServiceName, signal?: AbortSignal): Promise<Service>
	create(project: ProjectId, request: CreateService): Promise<Service>
}
```

- **Les ports passent par le contexte du router,** typé par `createRootRouteWithContext`. Aucun singleton importé.
- **Les erreurs du domaine sont typées :** `QuotaExceeded`, `NameTaken`, `Forbidden`, `NotFound`, `Unavailable`. Les adaptateurs traduisent, l'interface ne lit jamais un code HTTP.
- **Une même suite de tests vérifie chaque port.** Elle tourne sur l'adaptateur mémoire, et tournera sans changement sur l'adaptateur HTTP.
- **N'écris pas d'adaptateur HTTP.** Sans contrat d'API, tu l'inventerais.

### Ce qui appartient au domaine, avec ses tests

- Quantités : `"4Gi"`, `"500m"`, additions, comparaisons, affichage en français. Le contrat compte en `Gi`, l'écran affiche « Go ».
- Quota : ce qu'il reste, ce qui bloque, combien il manque, quels services prennent la place.
- Règles d'une équipe : `Libre`, `Limité`, `Sur demande`.
- Recherche du catalogue : sans accents, sans pluriels, sans mots vides. « envoyer des messages » trouve la file de messages.
- Requête du journal : analyse, écriture, et ajout ou retrait d'un filtre.

## 4. TanStack

- **L'URL porte l'état partageable :** recherche et catégorie du catalogue, requête, période et entrée ouverte du journal. Valide avec `validateSearch`. Recharger ou partager un lien redonne le même écran.
- **Query :** une fabrique de clés et de `queryOptions` par contexte, utilisée par les loaders et par les hooks. `ensureQueryData` dans les loaders, préchargement au survol des liens.
- **Mutations :** invalide précisément ce qui change. Créer un service invalide les services, le quota et le journal. Pas de mise à jour optimiste pour une création : le service démarre, montre-le.
- **Form :** l'écran de configuration se construit **à partir des champs du catalogue** (`choice`, `text`, `toggle`, tailles). Ajouter un service au catalogue ne demande aucun nouvel écran.
- **Table et Virtual :** le journal reste fluide avec 10 000 entrées, lignes dépliées comprises.

## 5. Écrans et routes

| Route | Écran | Capture |
|---|---|---|
| `/projets/$projet` | Accueil du projet | `01` |
| `/projets/$projet/creer` | Catalogue | `02` |
| `/projets/$projet/creer/$service` | Configuration et effet sur le quota | `03`, `04` |
| `/projets/$projet/services/$nom` | Page d'un service | `05` |
| `/infra` | Vue d'ensemble | `06` |
| `/infra/equipes/$equipe` | Équipe, quota, règles | `07` |
| `/infra/journal` | Journal | `08` |

Les entrées « Bases de données », « Stockage » et « Applications » du menu ouvrent la liste des services du projet, filtrée par type. Réutilise les cartes de l'accueil.

### Là où tu t'écartes de la maquette

1. **Trois services seulement sont disponibles :** base de données, stockage de fichiers, application. Les autres portent « Bientôt » et ne s'ouvrent pas. Les services IA portent « Sur demande » et ne s'ouvrent pas non plus.
2. **Pas de MySQL.** Le choix du moteur devient la version : PostgreSQL 18 ou 17.
3. **Les heures de sauvegarde sont en UTC dans le contrat.** Affiche l'heure locale, avec son fuseau.
4. **La section Infrastructure du menu** n'apparaît que pour l'équipe infra. Prévois deux comptes d'exemple : Samira Benali (infra) et Léa Martin (développeuse). Hors production, un sélecteur permet de passer de l'un à l'autre. Ce masquage est du confort : la sécurité sera dans l'API.
5. **Sous 1024 px,** la maquette empile le menu au-dessus de la page. Remplace-le par un bouton et un panneau latéral.
6. **Les boutons sans effet dans la maquette** (« Donner un accès », « Changer de taille », « Restaurer une copie », « Supprimer la base », « Créer une équipe », « Exporter ») doivent fonctionner sur les données en mémoire. « Créer une alerte » attendra : ne l'affiche pas.

### L'état d'un service

Le contrat Kubernetes donne des conditions. Le domaine les traduit :

| Condition | À l'écran |
|---|---|
| `Ready: True` | En ligne |
| `Ready: False`, raison `Starting` | Démarre |
| `Ready: False`, autre raison | En panne, avec le message |
| `Accepted: False` | La dernière demande est refusée, avec le message. La base peut rester en ligne. |
| `BackedUp: False` | **« Non sauvegardée »**, bien visible |

**N'affiche jamais une garantie que la plateforme n'a pas confirmée.** Sans sauvegarde confirmée, pas de « Sauvegardée à 03:00 ».

## 6. Interface

- **Reproduis la maquette au plus près à 1440 px :** tailles, graisses, espacements, textes. Compare tes captures aux siennes, écran par écran.
- **Couleurs : seulement les jetons de `styles.css`.** Aucun code hexadécimal dans un composant, sauf les icônes en pixel art.
- **La couleur signale un état ou une action.** Le bouton principal est noir. Le jaune est réservé au logo.
- **Tuiles et cartes :** `squircle`, avec un rayon classique en secours. Pas d'ombre, sauf sous les icônes en relief.
- **Les pages infra restent denses.** Pas de grands graphiques, pas de grandes cartes vides.
- **Les nombres sont alignés** (`tabular-nums`) et écrits à la française : « 20 000 », « 5,1 Go ».
- **Pas de thème sombre** dans cette version, mais aucune couleur en dur qui l'empêcherait.

**Chaque écran prévoit quatre états :** chargement (squelette de la même forme), vide (dit quoi faire), erreur (dit ce qui s'est passé, avec « Réessayer ») et rempli.

**Textes :** en français, au tutoiement, courts. Un bouton dit ce qu'il fait. Les noms internes (granit, gres, basalte, namespace, cluster) n'apparaissent jamais. Regroupe les textes par module, pour pouvoir traduire en anglais ensuite.

**Accessibilité :** tout se fait au clavier, le focus se voit, le contraste atteint WCAG AA, et la couleur n'est jamais seule à porter une information. Une suppression demande de retaper le nom du service.

## 7. Façon de travailler

**Une PR par étape, chacune utilisable et relue avant la suivante :**

1. **Socle :** projet, thème, polices, Biome, tests, CI, menu, routes vides, contexte des ports, session d'exemple.
2. **Accueil du projet :** contextes `services` et `quotas`, `shared/ui` au fil du besoin.
3. **Catalogue et configuration.**
4. **Page d'un service :** accès, taille, restauration, suppression.
5. **Vue d'ensemble, équipes et quotas.**
6. **Journal.**

**Une étape est finie quand :**

- `pnpm check`, `pnpm typecheck`, `pnpm test` et `pnpm build` passent ;
- les règles du domaine sont testées sans React, et l'écran a un test de son parcours principal ;
- axe ne trouve aucune erreur ;
- tu as regardé l'écran dans un vrai navigateur, à 1440 et à 390 px, à côté de la capture ;
- la PR contient ces captures et dit ce qui diffère de la maquette, et pourquoi.

**Règles :**

- Ne désactive aucune règle de lint, n'utilise ni `any` ni `as` pour faire taire TypeScript. Une exception s'explique dans la PR.
- N'écris pas de composant ou d'option « au cas où ».
- Les données d'exemple restent dans `adapters/memory-*`. Ajoute-leur un délai et des erreurs déclenchables, pour voir les états de chargement et d'échec.
- Commits : `<type>(<sujet>): <verbe> <message>`. Aucun outil d'IA comme auteur ou co-auteur.
- Si un choix engage le produit et n'est pas tranché ici, pose la question. Pour le reste, choisis le plus simple et dis-le dans la PR.

**Commence par l'étape 1 seulement.** Avant de coder, ouvre la maquette, puis donne en dix lignes au plus ton plan et tes questions.

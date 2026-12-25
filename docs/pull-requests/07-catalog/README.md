# feat(catalog): add the catalog and service creation

A project member can find a service, set it up, see what it takes from the quota and create it. The new service shows as "Démarre" on the project home, and the quota, the menu and the activity follow.

- The form is built from the catalog fields (`choice`, `text`, `toggle`) and sizes. A new service needs no new screen.
- The search ignores accents, plurals and empty words. The search and the category are in the URL.
- The quota lists the services that use it, so the panel can say what blocks, how much is missing and what takes the space.
- `ServicesPort.create` refuses with `NameTaken` or `QuotaExceeded`. The memory adapters share one list of services, so a creation changes the services, the quota and the activity together.
- While a service starts, its list refreshes every 5 seconds. In memory it goes online after 15 seconds. A page reload drops what was created.

Differences from the mockup:

- Three services open. The others say "Bientôt", the AI ones "Sur demande", as the brief asks.
- PostgreSQL 18 or 17 replaces the choice of engine. The backup hour is local, with its zone.
- "Souvent créés par ton équipe" becomes "Disponibles maintenant". No port knows what a team creates often, and an empty project has created nothing.
- "Tout se modifie ensuite" becomes "Tu pourras l'agrandir ensuite". The contract does not let a disk shrink.
- "L'équipe infra" replaces the name of Samira Benali. No port gives a contact yet.
- The image of an application is an example under the label, not a value in the field. Otherwise a click creates an application from an image that may not exist.

Choices the brief leaves open:

- A resource that is already full does not block a service that uses none of it.
- An application without an image and an invalid name are refused when the form is sent, then checked while typing.

Also fixed: `/services?type=cache` crashed the page. The router keeps an invalid parameter unless `validateSearch` sets it to `undefined`.

All URLs are now in English, unlike the routes of the brief: `/projects/$project/create/$service?search=…&category=…`, `/infra/teams/$team`, `/infra/audit`. The texts stay in French.

The service page is still a placeholder. "Quota insuffisant" does not link to the team page yet, which comes with step 5.

Verified: check, typecheck, 220 tests and build pass. In the browser, axe reports nothing on the catalog (light at 1440 and 390 px, dark at 1440 px), on the database form (light and dark at 1440 px, quota too small and created included) and on the application form (dark at 390 px). Not looked at in the browser: the loading and error states, which only the tests cover.

![Catalog at 1440 px](catalog-1440.png)
![Configuration at 1440 px](configure-1440.png)
![Quota too small at 1440 px](quota-1440.png)
![Service created, dark, at 1440 px](created-dark-1440.png)
![Catalog at 390 px](catalog-390.png)
![Application form, dark, at 390 px](application-dark-390.png)

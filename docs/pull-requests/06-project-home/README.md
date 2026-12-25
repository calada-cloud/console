# feat(services): add the project home

The project home shows its services, the quota of the team and the last changes. The three service entries of the menu open the same cards, filtered by type. The menu gets its counts and the quota card, and the search finds services.

- `services`, `quotas` and `audit` each have a port, a memory adapter and a contract test. Each port has only the call this step needs.
- `audit` was planned for step 6. The "Activité" section needs it, so its port exists now, with the recent changes of a project only.
- The domain translates the conditions of the platform. A backup time shows only when the platform confirms it. Otherwise the card says "Non sauvegardée" or "Sauvegarde non confirmée".
- Each section loads, fails and retries on its own.
- The Ventes project shows the other states: refused request, no backup, starting, failed. Prototype is empty.

Differences from the mockup:

- Backup times are stored in UTC and shown in local time with the zone: "Sauvegardée à 04:00 UTC+1". A backup older than a day also shows its date.
- Section titles are 21 px instead of 17, like in the Matos console.
- Below the menu entries, the quota card links to the quota section of the home.

Choices the brief leaves open:

- A disk is "à surveiller" from 80 % used.
- When the platform gives no `Ready` condition, or an unknown one, the card says "État inconnu".
- A failed request in the menu shows nothing there. The error and "Réessayer" are in the page.
- `resources.test.ts` covers the sum of quantities, which the brief asks for, but no screen uses it before step 3.

Service pages, the catalog and the infra pages are still placeholders.

Verified: check, typecheck, 165 tests and build pass. axe reports nothing in the browser on Boutique (light, 1440 and 390 px), on Ventes (light and dark, 1440 px), on the error state at 1440 px and on the side panel at 390 px.

![Home at 1440 px](home-1440.png)
![Other states, dark, at 1440 px](states-dark-1440.png)
![Errors at 1440 px](errors-1440.png)
![Loading at 1440 px](loading-1440.png)
![Home at 390 px](home-390.png)

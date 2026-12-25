# feat(services): only owners and developers change services

The contract lets the owners and the developers of a team change its services, and the infra team change all of them. A viewer only looks. The console showed every button to everyone.

## What changes

| | Owner, developer, infra | Viewer |
|---|---|---|
| See the services, their usage and their access | yes | yes |
| See the deleted services | yes | yes |
| Create, resize, restore, delete, recover | yes | no |
| Give or remove an access | yes | no |

- For a viewer, the buttons are gone, and so is « Créer un service » in the menu and in the search. The addresses under `/create` answer « Accès refusé ».
- The project, the services page and the page of a service say why: « Tu as le rôle « Lecture » dans l'équipe Produit web : tu vois les services sans pouvoir les modifier. »
- The empty pages no longer ask a viewer to create a service.
- Paul Girard, a viewer of Produit web, is a new sample account.

## Choices

- The buttons are absent rather than disabled. A disabled button would need its own explanation, and one sentence on the page is enough.
- The « Restaurer » section is absent too: choosing a night only serves to restore it. The date of the last backup stays on the card of the database.
- The rule is one function of the domain, `canChangeServices`. A member of the infra team who is a viewer in a team can still change its services.

## Known limits

- The sample data does not refuse a change by itself: the console does not offer it. The API has to refuse it, and the console already has the message for that.
- When a role changes, the person sees it after they reload the page.

## Verified

Check, typecheck, 542 tests and build pass.

In the browser, axe reports nothing on the page of a database at 1440 px (light) and 390 px (dark), nor on the project at 390 px (dark), as a viewer.

![Database seen by a viewer at 1440 px](reader-1440.png)
![Project seen by a viewer, dark, at 390 px](reader-dark-390.png)

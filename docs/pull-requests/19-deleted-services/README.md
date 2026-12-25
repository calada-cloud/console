# feat(services): list the deleted services and recover them

A deleted database or storage kept counting in the quota for 7 days, but the console did not show it. This lifts the first limit of PR 18.

## What changes

- The services page has a « Services supprimés » section, last deleted first. It follows the type of the page: databases on « Bases de données », storages on « Stockage ».
- Each line says when the service was deleted and until when it can be recovered. When the platform confirms no date, the line says so.
- « Récupérer » asks to confirm, because the access does not come back. It then opens the page of the service, where access is given again.
- The recovery is in the journal and in the activity of the project (`db.recover`, `storage.recover`).

## Choices

- The section is absent when nothing is deleted, and while it loads. Most projects would otherwise show an empty block. It does appear when the list fails to load, with « Réessayer ».
- An application never shows up here: it has no data to keep, so it cannot be recovered.
- The confirm button is black, not red: nothing is lost.
- The page of the service is read again before it is shown. Otherwise it showed « En ligne » and the access from before the deletion for a moment.

## Known limits

- The contract says a service comes back with its data, version, copies and resources. It does not mention its backups. The sample data keeps them, and the dialog does not promise them.
- The contract lets owners and developers recover a service. As for every other action on services, the console does not hide the button from the other roles yet.
- The team page counts the deleted services but does not link to them.
- The contract names the action `service.recover`. Actions on services keep their own names here, as in PR 18.

## Verified

Check, typecheck, 529 tests and build pass. The build warns that the main file is over 500 kB, as before.

In the browser, axe reports nothing on the list at 1440 px (light) and 390 px (dark), on the dialog at 390 px (dark) and on the recovered service at 1440 px (light). The recovery was also done with the keyboard only.

![Deleted services at 1440 px](deleted-1440.png)
![Recovered database at 1440 px](recovered-1440.png)
![Deleted services, dark, at 390 px](deleted-dark-390.png)
![Recovery dialog, dark, at 390 px](recover-dark-390.png)

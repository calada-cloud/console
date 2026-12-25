# feat(services): add the service page

A project member can see how a service is doing, give access to it, change its size, restore a backup and delete it. Every button works on the memory data, and the quota, the menu and the activity follow.

- `ServicesPort` gains `get`, `grantAccess`, `resize`, `restore` and `delete`. The contract tests cover them, so a future HTTP adapter runs the same ones.
- A new `TeamsPort` lists the members of a team, for the access dialog.
- A disk never shrinks: a smaller size keeps the current disk. Keeping or lowering what a service takes is allowed even when the team is over its quota.
- A backup is restored in a new database. The copy starts without any access.
- To delete a service, you type its name again. The dialog lists who loses access.
- "Non sauvegardée", a refused request and a failure show at the top of the page.

Differences from the mockup:

- The grid shows the backups that are confirmed, not always 14 nights. The hour is local, with its zone.
- The mockup shows the buttons only. The four dialogs are new.
- The status uses the same dot and label as the service cards.
- The page adapts to the service: no backups for a storage, no access or backups for an application.

Choices the brief leaves open:

- A service without measurements says "Pas encore mesuré", not 0.
- Access goes to the applications of the project and the members of its team. It starts at "Lire".
- A deleted application cannot be recovered, and the page says so.
- The access table is a plain `<table>`. TanStack Table comes with the audit log.

Not in this step: an access cannot be removed or changed. Neither the mockup nor the port of the brief has it.

Verified: check, typecheck, 255 tests and build pass. In the browser, axe reports nothing on the database page (light at 1440 px, dark at 390 px), on a database with warnings (dark at 1440 px), on a restored copy (light at 390 px) and on the four dialogs. Not looked at in the browser: the storage and application pages, the loading and error states. The tests cover the application page and the errors.

![Service page at 1440 px](service-1440.png)
![Database with warnings, dark, at 1440 px](warnings-dark-1440.png)
![Give access at 1440 px](give-access-1440.png)
![Change the size, dark, at 1440 px](resize-dark-1440.png)
![Service page, dark, at 390 px](service-dark-390.png)
![Restore a copy at 390 px](restore-390.png)
![Delete at 390 px](delete-390.png)

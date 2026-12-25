# feat(organizations): rename, delete, and remove a member

- "Renommer", for the infra team and the owners. The breadcrumb, the teams and the projects follow. The address does not change, so links keep working.
- "Supprimer l'organisation", at the bottom of the page, for the infra team only. It needs an organization without a team. Otherwise the page says how many are left.
- "Retirer", on each member, for the infra team and the owners. The dialog names the teams the person leaves. They also lose the access they had been given on services.
- The three changes are in the journal: `organization.rename`, `organization.delete`, `organization.leave`.

## Choices the brief leaves open

- Deleting an organization never deletes a team, a project or a service.
- Someone who leads a team alone cannot be removed. The dialog links to the team, where another owner can be added.
- Nobody removes themselves, just as nobody changes their own role.
- Someone removed stays on the platform and can be added again.
- Someone without any organization sees a page that says to ask the infra team.
- An id is never used twice: a new "Fabrique" does not get the journal of the deleted one.

## Known limits

- A team cannot be deleted yet, so only an organization that never had one can be deleted.
- The role of a team member cannot be changed. To replace the only owner, another owner has to come from outside the team.
- Past journal entries keep the name the organization had at the time.
- The contract describes none of these three operations.

## Also changed

- Under 640 px, what a role allows is written under the name, which leaves room for "Retirer".

## Verified

Check, typecheck, 472 tests and build pass. The build warns that the main file is over 500 kB (190 kB compressed).

In the browser, axe reports nothing on the page, the three dialogs, the journal and the page without organization at 1440 px (light), nor on the page and the member dialogs at 390 px (dark). After a removal, the focus goes to "Ajouter un membre" and the change is announced.

![Organization at 1440 px](organization-1440.png)
![Remove a member at 1440 px](remove-member-1440.png)
![Delete an organization at 1440 px](delete-1440.png)
![Journal at 1440 px](journal-1440.png)
![Members, dark, at 390 px](members-dark-390.png)

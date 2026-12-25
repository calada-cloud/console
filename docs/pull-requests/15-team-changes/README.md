# feat(teams): delete a team, and change a role

- "Supprimer l'équipe", at the bottom of the page, for the infra team and the owners of the organization. It needs a team without a service. Otherwise the page says how many are left.
- A role select on each member of the team, for the same people.
- Both changes are in the journal: `team.delete` and `member.role`.

## Choices the brief leaves open

- The empty projects of a deleted team are deleted with it. The dialog names them.
- Its members stay in the organization, and its quota goes back to the organization.
- A team always keeps an owner. The role of the only one cannot be changed until someone else is named, and the page says so.
- An id is never used twice: a new "Atelier" gets `atelier-2`, not the journal of the deleted one.

## Known limits

- A member cannot be removed from one team. They can only be removed from the whole organization.
- Roles are shown and changed, but they do not restrict what someone can do in the console yet.
- The contract keeps a deleted service recoverable for a few days. Deleting its team in the meantime would lose it.
- The contract describes the change of a role (`setMember`), but not the deletion of a team.

## Also changed

- On the pages of an organization, the breadcrumb went back to the first project. It now keeps the last one opened.
- Job titles are gone from the members of a team. The name of the role replaces them.
- "Rôle de Olivier" is now "Rôle d'Olivier", here and in the other texts that contain a name.
- The team and organization pages share the members table and the role select. The confirmation dialogs share their form.
- A deleted team no longer blocks the deletion of its organization, which PR 14 listed as a limit.

## Verified

Check, typecheck, 487 tests and build pass. The build warns that the main file is over 500 kB.

In the browser, axe reports nothing on the team page and the deletion dialog, at 1440 px (light) and 390 px (dark). Two paths were run from start to end:

- Name a second owner, change the role of the first one, then remove them from the organization.
- Create an organization and a team, then delete the team and the organization.

![Team at 1440 px](team-1440.png)
![Delete a team at 1440 px](delete-1440.png)
![Journal at 1440 px](journal-1440.png)
![Members, dark, at 390 px](members-dark-390.png)
![Delete a team, dark, at 390 px](delete-dark-390.png)

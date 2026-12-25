# feat(teams): remove a member from one team

- "Retirer", on each member of a team, for the infra team and the owners of the organization.
- The person no longer sees the projects of the team. They stay in the organization and in their other teams.
- The change is in the journal: `member.leave`.

## What the contract says

`removeMember` keeps the accesses the person was given on services. The dialog says so, and says where to take them back. It also refuses to remove the only owner, so that row has no button and the page explains why.

## Choices the brief leaves open

- An owner of the organization can leave a team. They still manage it, and can come back.

## Known limits

- The dialog does not list the accesses that are kept. That needs a request per service.
- Removing someone from the whole organization does take their accesses back. The difference is intended: someone who leaves the organization should no longer reach its services. The contract does not describe that operation yet, and will have to say the same.

## Also changed

- An owner who joins or leaves a team sees their list of projects change at once. Before, it took a reload.
- The role column is wide enough for "Développement" at 390 px, on both pages that use the table.
- The text of PR 15 said that the contract did not describe the change of a role. It does, with `setMember`.

## Verified

Check, typecheck, 505 tests and build pass. The build warns that the main file is over 500 kB.

In the browser, axe reports nothing on the team page and the dialog at 1440 px (light) and 390 px (dark), nor on the organization page at 390 px (dark). After a removal, the focus goes to "Ajouter un membre" and the change is announced.

![Members at 1440 px](members-1440.png)
![Remove a member at 1440 px](remove-1440.png)
![Members, dark, at 390 px](members-dark-390.png)

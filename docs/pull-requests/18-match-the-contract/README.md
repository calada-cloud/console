# feat(console): match the organizations of the contract

The contract now describes organizations (branch `feat/openapi-organization-member` of `contracts`, not merged yet). The console differed from it in three places.

## A deleted service counts until its data is erased

- A deleted database or storage stays in the quota for 7 days, and keeps its name. The deletion dialog says so. An application has no data to keep, so its quota is free at once.
- A team with such a service cannot be deleted. The page says how many are left.
- Creating a service with the name of a deleted one says why the name is taken.

## The owners of a team change its members

- They open the page of their team from the organization page. They add and remove members, and change roles.
- They only read the quota and the rules. The page says who can change them.
- Marc Lefort, the owner of Données, is a new sample account.

## The journal uses the names of the contract

| Before | Now |
|---|---|
| `member.add`, `member.role` | `member.set` |
| `member.leave` | `member.remove` |
| `organization.member`, `organization.role` | `organization_member.set` |
| `organization.leave` | `organization_member.remove` |
| `organization.rename` | `organization.update` |
| `organization.quota` | `organization_quota.update` |
| `rules.update` | `rule.update` |

- Someone who leaves an organization gets one entry for each team they leave and each access they lose. The project shows the lost access in its activity.
- Someone who joins an organization through a team gets an entry for each.
- The action column is wide enough for the longest name.

## Choices the contract leaves open

- An owner of a team does not change their own role or leave, as in an organization. The contract allows it when there is another owner, but they would lose the page they are on.

## Known limits

- A deleted service cannot be seen or recovered in the console yet, and the date its data is erased is not shown.
- Actions on services keep their own names (`db.create`). The contract says `service.create`, with the kind next to it.
- Opening a database or reading a file is in the journal here, but not in the contract.

## Verified

Check, typecheck, 519 tests and build pass. The build warns that the main file is over 500 kB.

In the browser, axe reports nothing on the team page of an owner at 1440 px (light) and 390 px (dark), nor on the deletion dialog, the team page with a deleted service and the journal at 1440 px (light).

![Team page of its owner at 1440 px](team-owner-1440.png)
![Team with a deleted service at 1440 px](deleted-service-1440.png)
![Journal at 1440 px](journal-1440.png)
![Team page of its owner, dark, at 390 px](team-owner-dark-390.png)

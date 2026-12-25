# feat(organizations): make the organization an entity

An organization was a label on a team. It now has its own page, quota, members, owners and journal.

- `/organizations/:id`: the quota and what is left to hand out, the teams with their projects, the members and their roles.
- The infra team gives a quota to the organization. Its owners share it between the teams, and cannot go beyond it.
- Owners create teams, set their quotas, invite people and read the journal of their organization. They see nothing of the others.
- "Créer une organisation" is in the organizations menu of the breadcrumb, for the infra team only. It asks for a name and opens the page, which is empty.
- "Créer une équipe" is on the organization page. The team page has no creation button any more.
- `/organizations/:id/audit`: the same journal, limited to the organization. Creating an organization, changing its quota, its members or their roles is recorded.
- The team page moves from `/infra/teams/:id` to `/organizations/:id/teams/:id`.
- The overview lists the organizations, with what each one received and handed out.
- A third sample account, Karim Haddad, is the owner of Exemple.

## Differences from the mockup

- The mockup has no organization page. It reuses the gauges, tables and dialogs of the team page.
- "À distribuer" on the overview is now what the infra team has not given to an organization, so its figures changed.

## Choices the brief leaves open

- A new organization has a quota of 0, and its page asks the infra team to give one.
- A new team takes its small starting quota from the organization, or what is left of it.
- Adding someone to a team also makes them a member of the organization.
- An owner manages the teams, but only opens the projects of the teams they belong to.
- Nobody changes their own role, so an owner cannot lock themselves out.

## Known limits

- An organization cannot be renamed or deleted, and a member cannot be removed.
- The contract says an organization is "for display only. It gives no right", and only has quotas for teams. It has to change before this console can use the real API.

## Also fixed

- In the journal, the count next to a checked filter was too pale (4.28:1).

## Verified

Check, typecheck, 456 tests and build pass. The build warns that the main file is over 500 kB (188 kB compressed).

In the browser, axe reports nothing on the organization page, the creation dialogs, the empty organization, the overview and the organization journal at 1440 px (light), nor on the organization page, the team page, the journal and the team dialog at 390 px (dark). Loading and failed states of the organization page were looked at. An organization was created with the keyboard only.

![Organization at 1440 px](organization-1440.png)
![Organizations menu at 1440 px](create-menu-1440.png)
![New organization at 1440 px](empty-1440.png)
![Journal of the organization at 1440 px](journal-1440.png)
![Overview at 1440 px](overview-1440.png)
![Organization, dark, at 390 px](organization-dark-390.png)
![Team, dark, at 390 px](team-dark-390.png)

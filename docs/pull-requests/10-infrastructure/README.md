# feat(infra): add the overview, teams and quotas

The infra team sees the whole platform on one page, and sets the quota and the rules of each team on another.

- `/infra`: capacity, teams, machines, what needs attention, memory over 14 days, services and the last activity. Each card loads, fails and retries on its own.
- `/infra/teams/$team`: quota, rules and members.
- "Créer une équipe" and "Créer une organisation" open from the team page. An organization is created with its first team and project, so it is never empty.
- The rules apply when someone creates or resizes a service. Past the maximum, the button says "Limite dépassée". The infra team gets a link to the team page, the others read who can change the rule.
- New `platform` module, and a `TeamsPort` that lists, reads and creates teams. Quota, rule and team changes are written to the activity.

## Differences from the mockup

- A quota change needs "Enregistrer le quota", so one decision makes one line in the activity. The figure can also be typed.
- The status pill says "1 service en panne": the sample data has a failed application. "Tout fonctionne" only shows when every source has answered and nothing is down.
- "À surveiller" also lists the failed application and the database without backup.
- Refusals are counted over 24 hours instead of "aujourd'hui", which would be empty every morning.
- The organization name is written under each team.
- The team page has a link back to all the teams, and the column on roles is called "Ce que ce rôle permet".
- Titles are 34 px, as on the other pages.

## Choices the brief leaves open

- A limit goes from what the team already uses to what the platform still has to give.
- A new team starts with 16 GB of memory, 8 cores and 200 GB of disk.
- A card turns amber from 75 % of a quota.
- The infra team reaches every project. The others only reach the projects of their teams.
- The memory curve does not start at zero, as in the mockup. The first and last values are written below it.
- The team "Innovation" of the sample data becomes "Recherche", as in the mockup.

## Known limits

- Members cannot be added or removed yet: the mockup shows no way to do it.
- With the current catalog, only the large storage (500 GB) is over a maximum. No database or application size goes past its rule.
- The tables are plain HTML. TanStack Table comes with the journal.

## Verified

Check, typecheck, 340 tests and build pass.

In the browser, axe reports nothing on the overview and on the team page (light at 1440 px, dark at 390 px), on both dialogs, on the blocked creation and on the failed overview. Quota change, rule change, organization creation and retry were run by hand.

![Overview at 1440 px](overview-1440.png)
![Team page at 1440 px](team-1440.png)
![Create an organization](create-organization-1440.png)
![Over the maximum of the team](limit-exceeded-1440.png)
![Overview, dark, at 390 px](overview-dark-390.png)
![Refused limit, dark, at 390 px](team-error-dark-390.png)

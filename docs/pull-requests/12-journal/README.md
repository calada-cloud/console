# feat(audit): add the journal

The infra team reads what happened on the platform, filters it and follows it live.

- `/infra/audit`: query, period, timeline, filters with their counts, and the entries.
- The query uses `champ:valeur`. Filters on the same field add up, filters on different fields narrow down. Accents and capitals do not matter. The filters on the left write the same query.
- The URL holds the query, the period and the open entry. A link reaches the entry even when it is far down.
- "En direct" adds the entries as they arrive. What one reads stays in place.
- "Exporter" saves everything the filter keeps as JSON, with the same fields as "Copier le JSON".
- An entry now says its team, its origin and its outcome. A refused creation is a `db.create` with a "refusé" outcome, no longer an action of its own.
- On the overview, the refused actions open the journal on `gravite:attention`.

## Differences from the mockup

- No "Créer une alerte": the brief asks not to show it.
- The filters on the left are real checkboxes.
- Under 1024 px, the filters fold behind a button that says how many are active.
- The next entries load by themselves near the end of the list. "Charger la suite" stays for the keyboard and for a failed page.
- The detail starts with the summary, because the column can be cut on a narrow screen.
- "Création refusée, 16 Go maximum" replaces a longer sentence that did not fit.
- The title is 34 px, as on the other pages.

## Choices the brief leaves open

- The export is JSON, 100 entries make a page, and each filter shows its six most frequent values.
- The open entry of a link that is out of the results is announced above the table.
- The project page and the overview only list changes and failures, not each connection.
- The entries, their fields and the JSON follow the mockup. The `contracts` repository does not describe the journal yet.

## Known limits

- Free words search the actor, the action, the resource, the team, the address and the id, not the summary.
- A period is relative to now: an entry shared today leaves the 24 h view tomorrow.
- When the journal is opened again, or when "En direct" is turned on, every page already read is read again.
- The tables of teams, machines and members stay plain HTML: they are short and have no sorting.

## Verified

Check, typecheck, 412 tests and build pass. The build warns that the main file is over 500 kB (170 kB compressed).

In the browser, axe reports nothing at 1440 px (light, live, entry open) or at 390 px (dark, entry open). Loading, failed and empty states were looked at.

With 10,160 entries read and one open, the page holds about 50 rows. Over 4 seconds of scrolling in development mode, the median frame took 14 ms, 95 % took under 21 ms and the longest took 78 ms. A row being read did not move while two entries arrived.

![Journal, live, at 1440 px](journal-1440.png)
![Nothing found at 1440 px](empty-1440.png)
![Journal, dark, at 390 px](journal-dark-390.png)
![Filters, dark, at 390 px](filters-dark-390.png)

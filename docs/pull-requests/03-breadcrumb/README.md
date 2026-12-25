# feat(console): switch organization and project from a breadcrumb

The organization and project now sit in a top bar, as a breadcrumb: logo, organization, project. This replaces the block in the side menu, at the maintainer's request.

- Each list has a search field that ignores case and accents. Enter opens the first result, the arrow keys move through the list, Escape closes it.
- A level with a single choice is plain text.
- The bar is 56 px high at every width, so the logo leaves the side menu and every screen starts 56 px lower than in the mockup. Compare captures from below the bar.
- Under 640 px the organization is reduced to its initial, and the team name is hidden. Both stay readable by screen readers.
- Samira gets a second project in Exemple, Ventes, so the project list can be tried. Its team, Données, comes from the mockup.
- Creating an organization is not offered: no screen exists for it.

Verified: check, typecheck, 80 tests and build pass. axe reports nothing in the browser with the organization list open at 1440 px, and with the project list and the side panel open at 390 px.

![Organization list at 1440 px](organization-1440.png)
![Project list at 390 px](project-390.png)

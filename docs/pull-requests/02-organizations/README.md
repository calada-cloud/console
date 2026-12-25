# feat(console): add organizations

An organization now sits above teams: organization, team, project. Quotas stay on the team, so the mockup screens do not change. A person can belong to several organizations and switches between them in the menu.

- The project block of the menu gains a first row for the organization, which makes it 39 px taller than the mockup. With a single organization the row is plain text.
- Switching organization opens its first project. Addresses stay `/projets/$projet`: in the contract a project is a namespace, so its name is unique across the platform.
- An organization without a project is not listed, since no screen can show it yet.
- `SessionPort` gains `openProject`. Without it the menu fell back to the first project on the infra pages.
- Samira gets a second sample organization, Exemple Labo, with the project Prototype. Léa only belongs to Exemple.

The branch starts from `feat/menu-animations`, which adds enter and exit animations to menus, the side panel and screens. They are defined in `styles.css`, the kit file, and stop when the system asks for reduced motion.

The shared contract in `../contracts` has no organization. It needs one before the HTTP adapter.

Verified: check, typecheck, 74 tests and build pass. axe reports nothing in the browser with the organization menu open.

![Organization menu at 1440 px](organization-menu-1440.png)

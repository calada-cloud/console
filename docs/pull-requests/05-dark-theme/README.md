# feat(ui): follow the system dark theme

The console now has the dark palette of Matos. It follows the system setting, in the browser, with no script. At the maintainer's request, this replaces the "no dark theme" rule of the prompt.

- Only the tokens in `styles.css` change. `white` is split into `surface` (cards, fields), `popover` (menus, dialogs) and `on-action` (text on the main button), because these no longer share a color.
- The logo and the tab icon have a light version for dark backgrounds.
- There is no switch to force a theme. Matos has one; it can come later if someone needs it.

Differences with the dark palette of Matos:

- `input` is lighter, #75756e instead of #6a6a64: the Matos value has less than 3:1 contrast on a menu.
- `highlight` is new. In Matos dark, the highlighted search row is almost the color of the menu.
- The gauge backgrounds have no equivalent in Matos and are derived from its grays.

Verified: check, typecheck, 84 tests and build pass. axe reports nothing in dark with the organization menu and the search open at 1440 px, and with the side panel open at 390 px.

![Organization menu at 1440 px](menu-1440.png)
![Side panel at 390 px](panel-390.png)

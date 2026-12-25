# feat(console): move the account to the header and add a search

The account now sits at the right of the header, and a search field stands next to it. Colors and text sizes follow the Matos console, at the maintainer's request.

- The search opens with a click, ⌘K or Ctrl+K. It covers the pages of the side menu, the projects and the organizations the person can see. Services join it with step 2, when they exist.
- It uses the same list as the breadcrumb menus: case and accents are ignored, Enter opens the highlighted first result, the arrow keys move, Escape closes.
- Under 768 px the search is reduced to its icon. Under 1024 px the account is reduced to its initials. Names stay readable by screen readers.
- The fonts were already the same as in Matos, Inter and JetBrains Mono. The body text is now 13 px with a line height of 1.4, and page titles go from 28 to 34 px.
- Seven color tokens change value. `chip` had the same value as the Matos `secondary` and is gone; the active menu entry has its own token, `rail-accent`.

Differences with Matos:

- Light palette only. Matos also has a dark one, and the prompt rules out a dark theme in this version.
- The yellow of the logo stays, and menus keep no shadow, as the prompt asks.
- `track`, `track-strong`, `border-strong` and `info` have no equivalent in Matos and keep the mockup values.

Verified: check, typecheck, 84 tests and build pass. axe reports nothing in the browser with the search open and closed at 1440 and 390 px, and with the account menu open at 1440 px. Nothing is cut in the header at 390, 768 and 1024 px.

![Search at 1440 px](search-1440.png)
![Account menu at 1440 px](account-1440.png)
![Search at 390 px](search-390.png)

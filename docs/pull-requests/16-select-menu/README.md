# feat(console): a select menu of our own

The browser drew the lists, so they looked different from the other menus. They now share the same panel, highlight, check mark and animation.

- Role of a member, on the team and organization pages.
- Person to add, owner of a new team, and who gets an access.

## Choices the brief leaves open

- The menu uses the Radix `Popover`, not the Radix `Select`. The latter hides the whole page from screen readers while it is open, and axe reports it as an error. The list follows the ARIA "select-only combobox" pattern, and the focus stays on the field.
- "Tab" and "Escape" close the list without choosing. A role changes only with a click, "Enter" or the space bar.

## Keyboard

Arrows, "Home" and "End" move. Typing the first letters goes to a name, accents ignored. The same letter again goes to the next match.

## Known limits

- On a phone, the list no longer opens the system picker.
- Not tried with a real screen reader, nor in Safari and Firefox.

## Verified

Check, typecheck, 500 tests and build pass. The build warns that the main file is over 500 kB.

In the browser, axe reports nothing with a list open: in the table at 1440 px (light), and in a dialog at 1440 px (light) and 390 px (dark). In a dialog, "Escape" closes the list and keeps the dialog.

![Role of a member at 1440 px](role-1440.png)
![Person to add at 1440 px](person-1440.png)
![Person to add, dark, at 390 px](person-dark-390.png)

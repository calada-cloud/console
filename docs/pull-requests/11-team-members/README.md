# feat(teams): add a member to a team

The members of a team have an "Ajouter un membre" button. It asks for a person and a role, and says what the role allows.

- `TeamsPort` gains `addMember`, covered by the contract tests. The activity records it.
- The new member reaches the projects of the team at once, and keeps their other teams.
- `Section` accepts an action next to its title.
- On a phone, "Développeuse" no longer breaks in the members table.

## Choices

- The mockup has no such button. Only people who are already in another team can be added: nothing says yet how a person joins the platform.
- The roles are called "Responsable", "Développement" and "Lecture". They fit anyone, unlike "Développeuse" or "Lecteur" in the sample data.
- Members cannot be removed yet, and their role cannot change.

## Verified

Check, typecheck, 344 tests and build pass. In the browser, axe reports nothing on the dialog (light at 1440 px) and on the page (dark at 390 px). A member was added by hand: the row appears, the focus goes back to the button and the change is announced.

![Add a member at 1440 px](add-member-1440.png)
![Members, dark, at 390 px](members-dark-390.png)

# feat(services): remove an access

Each row of the access table has a "Retirer" button. A dialog says who loses access before anything changes, and the activity records it.

- `ServicesPort` gains `revokeAccess`, covered by the contract tests.
- The row leaves with its button, so the focus moves to "Donner un accès". `Dialog` accepts where the focus goes when it closes.
- The access section moves out of the service page into its own component.

The mockup has no such button. To change a role, you remove the access and give it again.

Verified: check, typecheck, 258 tests and build pass. In the browser, axe reports nothing on the page (dark at 390 px) and on the dialog (light at 1440 px).

![Remove an access at 1440 px](revoke-1440.png)
![Access table, dark, at 390 px](access-dark-390.png)

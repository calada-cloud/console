# feat(console): add foundation

Sets up the console: stack, theme, fonts, lint, tests, CI, navigation, port context and sample session. Every route exists and shows a placeholder, so the next steps only fill screens.

The service counts and the quota card are missing from the menu. They need the `services` and `quotas` ports, which come with the project home. TanStack Form, Table and Virtual, and the six other ports, are added by the step that first uses them.

Differences from the mockup:

- Below 1024 px the menu is a side panel, as the brief asks.
- Interface icons come from `lucide-react`. It has no bucket, so Stockage uses `Archive`.
- In development the account block opens a menu to switch account and to make responses slow or failing. Failing mode fails each operation once, so "Réessayer" always leads back. The production build does not show it.

Differences from the brief:

- Loaders use `queryClient.query({ staleTime: 'static' })`. `ensureQueryData` is deprecated in the installed Query 5.108.9 in favour of this call.
- The session is loaded in the root `beforeLoad`, because the project and infra guards need it before any loader runs.
- `/projets/$projet/services?type=db|storage|app` is an extra route, for the three service entries of the menu.
- `ui/` may import `Link` from TanStack Router, to keep typed links. The provided lint rules allow it.
- `src/shared/adapters` does not exist. Delays and failures live in a `sandbox` module that memory adapters share.
- `biome.json` ignores `docs`, since Biome rejects the nested configuration of the kit, and points to the 2.6.12 schema.
- Vite is 8.4.5, not 8.4.6: pnpm holds back versions published less than a day ago.

"Équipes et quotas" opens the team of the current project, as there is no team list route. The entry is not highlighted for other teams until the teams step.

Verified: check, typecheck, 46 tests and build pass. axe reports nothing in the browser on the home, error, panel and account menu states at 390 px, contrast included. Not verified: the GitHub Actions workflow, which has never run.

![Menu at 1440 px](menu-1440.png)
![Access denied at 1440 px](access-denied-1440.png)
![Loading at 1440 px](loading-1440.png)
![Home at 390 px](home-390.png)
![Menu at 390 px](menu-390.png)

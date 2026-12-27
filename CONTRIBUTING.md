# Contributing to TaskFlow

## Branches and environments

| Branch | Environment | Rule |
|---|---|---|
| `feature/*`, `fix/*`, `ci/*`, `docs/*` | Local | Created from `qa`. One topic per branch. |
| `qa` | QA (AWS, `EnvironmentName=qa`) | Receives pull requests from work branches. Deployed automatically after each merge. |
| `main` | Production (AWS, `EnvironmentName=prod`) | Only receives pull requests from `qa` after the QA checklist is complete. |

Flow: `feature/*` → pull request → `qa` → QA checklist → pull request → `main`.

If something breaks in QA, it is fixed immediately on a `fix/*` branch created from `qa`
and merged back to `qa` through a pull request before promoting to `main`.

## Conventional Commits

Every commit message must follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<optional scope>): <description>
```

Allowed types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`.

Examples:

```
feat(api): add health check endpoint
fix(ui): keep dark mode after reload
ci: run lint and tests on pull requests
docs(readme): explain Docker setup
```

Check the commits of your branch before opening a pull request:

```bash
npm run lint:commits            # compares your branch with origin/qa
npm run lint:commits -- origin/main
```

## Pull requests

1. Update your local `qa`: `git checkout qa && git pull`.
2. Create your branch: `git checkout -b feature/<short-name>`.
3. Commit with Conventional Commits and push: `git push -u origin feature/<short-name>`.
4. Open a pull request to `qa` and complete the template checklist.
5. Another member reviews it; after approval it is merged and deployed to QA.
6. When QA is verified with `docs/QA_CHECKLIST.md`, open a pull request `qa` → `main`
   and follow `docs/DEPLOYMENT_CHECKLIST.md`.

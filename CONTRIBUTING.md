# Contributing

Thanks for helping. Bug reports with a failing value are especially welcome:
please include the input, the expected result and, for identifiers, a source
for the rule (never share real personal codes: use test data).

## Setup

Requirements: Node.js 26 (see `.nvmrc`).

```bash
npm install
npm test
```

| Command                 | What it does                                 |
| ----------------------- | -------------------------------------------- |
| `npm test`              | Unit and property-based tests                |
| `npm run test:coverage` | Tests with coverage thresholds               |
| `npm run lint`          | oxlint (type-aware)                          |
| `npm run typecheck`     | TypeScript                                   |
| `npm run format`        | Prettier                                     |
| `npm run build`         | Build `dist/` with tsdown                    |
| `npm run check:package` | publint + Are The Types Wrong on the package |

## Pull requests

- One topic per pull request, with tests.
- If the change affects the published package, add a changeset:
  `npm run changeset`.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org).

## Release process (maintainers)

1. `npm run version-packages`: applies the pending changesets, bumps the version
   in `package.json` and updates `CHANGELOG.md`.
2. Commit (`chore: release vX.Y.Z`), tag `vX.Y.Z` and push both.
3. Create a GitHub release for the tag. The `Publish` workflow checks that the
   tag matches `package.json`, runs all checks and publishes to npm with
   trusted publishing.

### One-time setup

npm can only configure a trusted publisher for a package that already exists,
so the very first version is published manually:

1. `npm login`, then `npm publish` from a clean checkout of the release tag
   (`prepack` builds `dist/` first).
2. On npmjs.com, package settings → **Trusted Publisher** → GitHub Actions:
   user `eveningostudio`, repository `zod-italia`, workflow `publish.yml`,
   environment `npm`, and allow `npm publish`.
3. Publish the next release from GitHub Actions within 2 days (an unused
   trusted publisher configuration expires).
4. In package settings → **Publishing access**, choose
   "Require two-factor authentication and disallow tokens".

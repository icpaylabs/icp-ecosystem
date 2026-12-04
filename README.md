# ICP Ecosystem Directory

Open-source, community-maintained registry of dApps, wallets, DeFi protocols, and developer infrastructure on the Internet Computer.

- **Submissions:** Open a Pull Request adding `projects/<id>.json` or use the [Submit ICP Project](../../issues/new?template=project-submission.yml) issue form.
- **Validation:** Every PR is checked by `node scripts/validate.mjs` against `schema/project.schema.json` and `categories.json`.
- **Bundle Output:** Merges to `main` automatically rebuild `dist/directory.json` for fast client consumption (`?id=<project_id>`).

## Local Commands

```bash
node scripts/validate.mjs
node scripts/bundle.mjs
```

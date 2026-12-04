# Contributing to ICP Ecosystem Directory

Anyone building on the Internet Computer can list their dApp, wallet, DeFi protocol, or infrastructure project here.

## How to Submit via Pull Request

1. Fork this repository.
2. Create `projects/<your-project-id>.json` (must match `"id"` in lowercase `kebab-case`).
3. Follow `schema/project.schema.json` and pick a valid `category` from `categories.json`.
   - **`onchainUrl` (required):** Must point to an official IC canister gateway (`https://<canister-id>.icp0.io`, `.ic0.app`, `.raw.icp0.io`, `.raw.ic0.app`, or `.icp.xyz`).
   - **`logo` (required):** Must be a valid `https://` image URL.
   - **`canisters` (required):** At least 1 valid IC canister ID (`...-cai`).
4. Run local validation before opening your PR:
   ```bash
   node scripts/validate.mjs
   node scripts/bundle.mjs
   ```
5. Open a Pull Request. GitHub Actions will automatically validate your JSON.

Once merged to `main`, `dist/directory.json` rebuilds automatically.

# Publishing MazAPI to the extension stores

Everything technical is automated: when you publish a GitHub Release, the
[`release.yml`](../.github/workflows/release.yml) workflow builds the packages, attaches them to the
release, and publishes to every store whose credentials are saved as repository secrets.

What only you can do is **create the store accounts, do each store's first submission, and save the
tokens**. Each store below takes 10–20 minutes. You can do them in any order; stores without secrets are
simply skipped.

| Store | Reaches | Cost | First submission | Secrets for auto-publish |
|---|---|---|---|---|
| [VS Code Marketplace](#1-vs-code-marketplace) | VS Code | Free | Automatic | `VSCE_PAT` |
| [Open VSX](#2-open-vsx) | Cursor, Windsurf, VSCodium, Antigravity, Gitpod | Free | Automatic | `OVSX_PAT` |
| [Chrome Web Store](#3-chrome-web-store) | Chrome, Brave, Opera, Vivaldi, Arc | US$5 once | Manual upload | `CHROME_EXTENSION_ID`, `CHROME_CLIENT_ID`, `CHROME_CLIENT_SECRET`, `CHROME_REFRESH_TOKEN` |
| [Microsoft Edge Add-ons](#4-microsoft-edge-add-ons) | Edge | Free | Manual upload | `EDGE_PRODUCT_ID`, `EDGE_CLIENT_ID`, `EDGE_API_KEY` |
| [Firefox Add-ons](#5-firefox-add-ons-amo) | Firefox | Free | Manual upload | `AMO_JWT_ISSUER`, `AMO_JWT_SECRET` |

**Saving a secret:** GitHub → *Mazonia/MazAPI* → **Settings → Secrets and variables → Actions → New
repository secret**. Or, from a terminal in the repo, run `gh secret set NAME` and paste the value when
prompted (it is never echoed or stored in your shell history). Never paste tokens into chats, issues or commits.

Store-listing text, permission justifications and images are ready in
[`store-assets/`](../store-assets/STORE_LISTING.md). The privacy policy URL for every form is
`https://github.com/Mazonia/MazAPI/blob/main/PRIVACY.md`.

---

## 1. VS Code Marketplace

1. Go to <https://marketplace.visualstudio.com/manage> and sign in with a Microsoft account.
2. **Create publisher** → set **ID** to exactly `MazAPI` (it must match `publisher` in
   `mazapi-vscode/package.json`) and **Name** to `MazAPI`. If the ID is taken, choose another, then change
   `"publisher"` in `mazapi-vscode/package.json` to match.
3. Create a token at <https://dev.azure.com> (create a free organization if asked) → your avatar →
   **Personal access tokens → New Token**:
   - Organization: **All accessible organizations**
   - Scopes: **Custom defined → Marketplace → Manage**
   - Expiration: up to 1 year (set a reminder to renew)
4. Save it as the secret `VSCE_PAT`.
5. Re-run publishing for the current release (see [Re-running a release](#re-running-a-release)).
   The extension appears at `https://marketplace.visualstudio.com/items?itemName=MazAPI.mazapi-scanner`
   within a few minutes.

## 2. Open VSX

Open VSX is the registry used by VS Code–compatible editors that can't use Microsoft's Marketplace.

1. Sign in at <https://open-vsx.org> with GitHub.
2. Open your avatar → **Settings**, link an Eclipse account and accept the **Publisher Agreement** (one-time).
3. **Settings → Access Tokens → Generate New Token**. Save it as the secret `OVSX_PAT`.
4. Create the namespace once (must match the publisher ID):
   ```bash
   npx ovsx create-namespace MazAPI -p <your token>
   ```
5. Re-run publishing for the current release.

## 3. Chrome Web Store

1. Register at <https://chrome.google.com/webstore/devconsole> and pay the one-time US$5 fee. Verify your
   contact email.
2. **New item** → upload `mazapi-extension-chrome-<version>.zip` from the
   [latest release](https://github.com/Mazonia/MazAPI/releases/latest).
3. Fill in the tabs using [`STORE_LISTING.md`](../store-assets/STORE_LISTING.md):
   - **Store listing:** description, category *Developer Tools*, the 3 screenshots, the 440×280 small
     promo tile, and the 128×128 icon.
   - **Privacy:** single purpose, one justification per permission, "No" to remote code, data-usage
     disclosures and the privacy-policy URL.
   - **Distribution:** Public, all regions.
4. **Submit for review.** Because MazAPI requests access to all sites, expect an in-depth review of
   several days to a few weeks. Reply to any reviewer email with the reviewer note in `STORE_LISTING.md`.
5. *(Optional, for automatic updates afterwards)* Create API credentials by following
   <https://github.com/fregante/chrome-webstore-upload-keys>. You'll end up with a client ID, client secret
   and refresh token. Save them, plus the 32-letter item ID from the dashboard URL, as
   `CHROME_CLIENT_ID`, `CHROME_CLIENT_SECRET`, `CHROME_REFRESH_TOKEN` and `CHROME_EXTENSION_ID`.

## 4. Microsoft Edge Add-ons

1. Register (free) at <https://partner.microsoft.com/dashboard/microsoftedge/overview>.
2. **Create new extension** → upload the same `mazapi-extension-chrome-<version>.zip`.
3. Fill **Properties** (category *Developer tools*, privacy-policy URL), **Store listings** (description,
   screenshots, small tile) and **Availability** (Public, all markets), then **Publish**. Review usually
   takes up to 7 business days.
4. *(Optional, automatic updates)* In the dashboard open **Publish API → Create API credentials**. Save the
   **Client ID** as `EDGE_CLIENT_ID`, the **API key** as `EDGE_API_KEY`, and the extension's **Product ID**
   (on its overview page) as `EDGE_PRODUCT_ID`.

## 5. Firefox Add-ons (AMO)

1. Sign in at <https://addons.mozilla.org/developers/> with a Mozilla account.
2. **Submit a New Add-on → On this site** → upload `mazapi-extension-firefox-<version>.zip`.
   The add-on ID `mazapi-scanner@mazonia` is built into the package and becomes permanent.
3. Answer "No" to "Do you need to submit source code?" (the package is not minified). Fill in the listing
   from `STORE_LISTING.md`, choose *Developer Tools* and *Privacy & Security*, add the privacy-policy URL and
   the reviewer note, then submit.
4. *(Optional, automatic updates)* Create API keys at
   <https://addons.mozilla.org/developers/addon/api/key/> and save the **JWT issuer** as `AMO_JWT_ISSUER`
   and the **JWT secret** as `AMO_JWT_SECRET`.

Firefox shows MazAPI as a **sidebar** (Firefox has no side-panel API); the toolbar button toggles it.

---

## Releasing a new version

Every store rejects a version number it has already seen, so bump versions first.

1. Update versions:
   - Browser extension: `"version"` in `mazapi-extension/manifest.json`
   - VS Code extension: `"version"` in `mazapi-vscode/package.json`, plus a `CHANGELOG.md` entry
2. Commit and push to `main`.
3. Create the release (the workflow takes it from there):
   ```bash
   gh release create v3.1.0 --title "MazAPI v3.1.0" --generate-notes
   ```
4. Watch progress under **Actions → Release — build & publish extensions**. Each store job prints
   either a success message or "skipping — secret not set".

## Re-running a release

After adding secrets for a store, publish the current version without making a new release:
**Actions → Release — build & publish extensions → Run workflow** → enter the tag (for example
`v3.0.0`). Or from a terminal:

```bash
gh workflow run release.yml -f tag=v3.0.0
```

## Building locally

```bash
cd mazapi-vscode && npm ci && cd ..
python scripts/build_extensions.py --vsix     # writes dist/*.zip and dist/*.vsix
```

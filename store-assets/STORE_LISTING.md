# Store listing copy

Copy-paste text for the Chrome Web Store, Microsoft Edge Add-ons and Firefox Add-ons (AMO),
plus the answers each store's review form asks for. Images are in this folder.

---

## Name
MazAPI — API Security Scanner

## Short description (Chrome summary ≤ 132 chars · AMO summary ≤ 250)
Find API vulnerabilities while you browse: map endpoints, inspect JWTs, replay BOLA/IDOR tests and run OWASP API Top 10 scans. 100% local.

## Category
- Chrome / Edge: **Developer Tools**
- Firefox: **Developer Tools**, **Privacy & Security**

## Full description

MazAPI turns your browser into an API security workbench. Open it on any web app you are testing and it quietly maps the APIs the page talks to, then helps you find the flaws attackers look for first.

WHAT IT DOES
• Endpoint discovery — catalogues every API call (method, path, parameters, whether auth is required) and templates IDs, e.g. /users/42 → /users/{id}.
• Token inspector — captures bearer tokens and API keys and decodes JWTs, flagging alg:none, weak symmetric secrets and missing expiry.
• Request replay — edit and resend any captured request with a smart parameter picker to test BOLA / IDOR in seconds.
• OWASP API Top 10 scanner — broken object- and function-level authorization, broken authentication, mass assignment, rate limiting, SSRF, misconfiguration, shadow APIs and more.
• Threat view — a security score, attack-surface map and correlated attack chains that show how individual findings combine.
• Exports — OpenAPI 3.0, Postman, SARIF 2.1.0 (GitHub Code Scanning) and HTML reports; optional Slack / Teams alerts.
• Hard-coded secret detection in the page's own JavaScript.

PRIVATE BY DESIGN
MazAPI has no server, no account and no telemetry. Everything it captures stays in your browser. It only sends the tests you run, to the target you choose.

USE RESPONSIBLY
MazAPI sends real security tests. Only scan applications you own or are explicitly authorised to test. A free, intentionally vulnerable practice lab is included in the open-source project.

Open source (MIT): https://github.com/Mazonia/MazAPI

## Single purpose (Chrome)
Help developers and security testers find security vulnerabilities in the web APIs used by sites they are testing, by observing those API calls and running tests the user initiates.

## Permission justifications (Chrome / Edge)

| Permission | Justification |
|---|---|
| `webRequest` | Observes the API requests made by the page under test (URL, method, status, auth headers) to build the endpoint map and detect tokens. Requests are never modified or blocked. |
| `storage` | Saves captured endpoints, scan results, history and settings locally on the user's device. |
| `activeTab` | Reads the URL of the tab the user is testing so scans and the endpoint map apply to the right site. |
| `scripting` | Runs the content script that inspects the page's own JavaScript for hard-coded API keys when the user opens the panel. |
| `tabs` | Detects when the user switches or navigates tabs so the panel shows data for the current site. |
| `contextMenus` | Adds "Scan this link with MazAPI" to the right-click menu. |
| `sidePanel` | Shows the MazAPI workbench in Chrome's side panel so it stays open while the user browses the site under test. |
| Host permission `<all_urls>` | The user chooses which site to test, which can be any origin; observing that site's API traffic and sending the user-initiated tests requires access to it. |

## Remote code
**No.** All JavaScript is packaged with the extension. No remote scripts, eval of remote content or remotely hosted WebAssembly.

## Data usage disclosures (Chrome "Privacy practices" tab)
- Data collected: **Authentication information** (tokens observed in the page's own requests) and **Website content** (API request metadata) — processed **locally only**, never transmitted to the developer.
- Tick all three certifications: not sold to third parties; not used or transferred for purposes unrelated to the item's single purpose; not used for creditworthiness or lending.
- Privacy policy URL: `https://github.com/Mazonia/MazAPI/blob/main/PRIVACY.md`

## Firefox (AMO) specifics
- Add-on ID: `mazapi-scanner@mazonia` (permanent — do not change after the first upload)
- Data collection: declared as **none** in the manifest (`data_collection_permissions`)
- Source code: the package is not minified or bundled, so no separate source upload is needed.
- Note for reviewers: "MazAPI is an API security testing tool. innerHTML assignments render values that are passed through an esc() HTML-escaping helper first. Network requests are only sent to the target the user enters, the user's own localhost console, or a webhook the user configures."

## Assets in this folder
| File | Use |
|---|---|
| `screenshot-1-1280x800.png` … `screenshot-3-1280x800.png` | Store screenshots (all three stores) |
| `chrome-small-promo-440x280.png` | Chrome small promo tile (required) · Edge small tile |
| `chrome-marquee-1400x560.png` | Chrome marquee tile (optional) |
| `github-social-1280x640.png` | GitHub repository social preview |
| `../mazapi-extension/icons/icon128.png` | Store icon (128×128) |

## VS Code Marketplace / Open VSX
Listing text comes from `mazapi-vscode/README.md`, `package.json` (`displayName`, `description`, `categories`, `keywords`) and `CHANGELOG.md` automatically.

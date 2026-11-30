# MazAPI Privacy Policy

_Last updated: 30 November 2026_

This policy covers the **MazAPI browser extension** (Chrome, Microsoft Edge, Firefox), the **MazAPI Scanner extension for VS Code**, and the self-hosted **MazAPI console**. MazAPI is open-source software published by Mazonia at <https://github.com/Mazonia/MazAPI>.

## The short version

- MazAPI has **no server of its own**. We don't run a backend, an account system, analytics or telemetry.
- Everything MazAPI captures **stays on your device**.
- MazAPI only sends network requests that **you** ask for: the security tests you run against a target you choose, and the optional integrations you configure.
- We **do not sell, share or transfer** any data, because we never receive any.

## What the browser extension processes, and why

To do its job (finding API security problems in sites you test), the extension observes network activity in your browser:

| Data | Purpose | Where it is kept |
|---|---|---|
| URLs, HTTP methods and status codes of requests made by pages you visit | Build the list of API endpoints and the live traffic view | Your browser's local extension storage |
| Request headers such as `Authorization`, cookies and API-key headers | Detect and decode tokens (for example weak or unsigned JWTs) and let you replay requests | Your browser's session storage, cleared when the browser closes |
| JavaScript already loaded by the page you are on | Detect API keys hard-coded in front-end code | Analysed in memory, not stored |
| Scan results and history | Show findings, regressions and reports | Your browser's local extension storage |

You can delete everything at any time with **Clear** in the side panel, or by removing the extension.

## Network requests the extension makes

The extension only contacts:

1. **The target you choose to scan or replay against.** Security tests (for example, requesting another user's record to check for BOLA) are sent to the site you enter. Only scan systems you own or are authorised to test.
2. **Your own MazAPI console, if you link it** (by default `http://localhost:9000` on your machine), to stream scan summaries to your local dashboard.
3. **A webhook URL you configure** (for example Slack or Microsoft Teams), only when you press "Send alert".

No other destinations are contacted. The extension contains no third-party analytics, advertising or remote code.

## VS Code extension

The VS Code extension scans files in your workspace locally. Live endpoint scans are sent to the MazAPI backend URL set in `mazapi.backendUrl` (your own machine by default), which then tests the target you specify. Webhook alerts go only to the URL in `mazapi.webhookUrl`. No telemetry is collected.

## MazAPI console (self-hosted)

The console runs on your own computer or server. Traffic logs and reports are stored in files you control (`traffic.db` and the `reports` folder). Nothing is sent to Mazonia.

## Children

MazAPI is a developer security tool and is not directed at children.

## Changes

If this policy changes, the new version will be published at <https://github.com/Mazonia/MazAPI/blob/main/PRIVACY.md> with a new date above.

## Contact

Questions or concerns: open an issue at <https://github.com/Mazonia/MazAPI/issues>. For security reports, see [SECURITY.md](SECURITY.md).

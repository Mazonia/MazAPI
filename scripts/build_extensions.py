#!/usr/bin/env python3
"""Build store-ready packages for every MazAPI client from one source tree.

    python scripts/build_extensions.py            # browser zips only
    python scripts/build_extensions.py --vsix     # also package the VS Code extension

Outputs (in ./dist):
    mazapi-extension-chrome-<ver>.zip   Chrome Web Store + Microsoft Edge Add-ons
    mazapi-extension-firefox-<ver>.zip  Firefox Add-ons (AMO): sidebar instead of side panel
    mazapi-scanner-<ver>.vsix           VS Code Marketplace + Open VSX (with --vsix)
"""
import json
import os
import shutil
import subprocess
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXT = os.path.join(ROOT, "mazapi-extension")
VSC = os.path.join(ROOT, "mazapi-vscode")
DIST = os.path.join(ROOT, "dist")

# Files that ship in the browser extension. Anything else in the folder (docs, notes) stays out.
EXT_FILES = ["manifest.json", "background.js", "content.js", "popup.html", "popup.css", "popup.js"]
EXT_DIRS = ["icons", "fonts"]

FIREFOX_ID = "mazapi-scanner@mazonia"


def chrome_manifest(m: dict) -> dict:
    m = json.loads(json.dumps(m))
    m["icons"] = {"16": "icons/icon16.png", "32": "icons/icon32.png", "48": "icons/icon48.png", "128": "icons/icon128.png"}
    m["action"]["default_icon"] = {"16": "icons/icon16.png", "32": "icons/icon32.png", "48": "icons/icon48.png", "128": "icons/icon128.png"}
    return m


def firefox_manifest(m: dict) -> dict:
    m = chrome_manifest(m)
    m["permissions"] = [p for p in m["permissions"] if p != "sidePanel"]
    m["background"] = {"scripts": ["background.js"]}          # Firefox MV3 uses event pages, not service workers
    m.pop("side_panel", None)
    m["sidebar_action"] = {
        "default_panel": "popup.html",
        "default_title": "MazAPI Security",
        "default_icon": {"16": "icons/icon16.png", "32": "icons/icon32.png"},
        "open_at_install": False,
    }
    m["browser_specific_settings"] = {
        "gecko": {
            "id": FIREFOX_ID,
            "strict_min_version": "128.0",
            # MazAPI collects nothing: scans run locally and results stay on the device.
            "data_collection_permissions": {"required": ["none"]},
        }
    }
    return m


def write_zip(path: str, manifest: dict) -> None:
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("manifest.json", json.dumps(manifest, indent=2) + "\n")
        for f in EXT_FILES[1:]:
            z.write(os.path.join(EXT, f), f)
        for d in EXT_DIRS:
            for name in sorted(os.listdir(os.path.join(EXT, d))):
                full = os.path.join(EXT, d, name)
                if os.path.isfile(full) and not name.endswith(".md"):
                    z.write(full, f"{d}/{name}")
                elif name.endswith(".md"):
                    z.write(full, f"{d}/{name}")  # font licence notice travels with the fonts
    print(f"  built {os.path.relpath(path, ROOT)}  ({os.path.getsize(path) // 1024} KB)")


def main() -> None:
    os.makedirs(DIST, exist_ok=True)
    with open(os.path.join(EXT, "manifest.json"), encoding="utf-8") as fh:
        base = json.load(fh)
    ver = base["version"]
    print(f"MazAPI browser extension v{ver}")
    write_zip(os.path.join(DIST, f"mazapi-extension-chrome-{ver}.zip"), chrome_manifest(base))
    write_zip(os.path.join(DIST, f"mazapi-extension-firefox-{ver}.zip"), firefox_manifest(base))

    if "--vsix" in sys.argv:
        npx = shutil.which("npx") or "npx"
        print("VS Code extension")
        subprocess.run([npx, "vsce", "package", "-o", DIST + os.sep], cwd=VSC, check=True, shell=os.name == "nt")


if __name__ == "__main__":
    main()

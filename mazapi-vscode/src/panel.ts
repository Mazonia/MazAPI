import * as vscode from 'vscode';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

export class MazAPIPanel {
    public static currentPanel: MazAPIPanel | undefined;
    private readonly _panel: vscode.WebviewPanel;
    private readonly _extensionUri: vscode.Uri;
    private _target: string;
    private _lastData: unknown = null;

    public static createOrShow(extensionUri: vscode.Uri, target: string) {
        const col = vscode.window.activeTextEditor ? vscode.ViewColumn.Beside : vscode.ViewColumn.One;
        if (MazAPIPanel.currentPanel) {
            MazAPIPanel.currentPanel._panel.reveal(col);
            MazAPIPanel.currentPanel._target = target;
            MazAPIPanel.currentPanel._update(target);
            return;
        }
        const panel = vscode.window.createWebviewPanel(
            'mazapiScanner', 'MazAPI Scanner', col,
            { enableScripts: true, retainContextWhenHidden: true }
        );
        MazAPIPanel.currentPanel = new MazAPIPanel(panel, extensionUri, target);
    }

    private constructor(panel: vscode.WebviewPanel, extensionUri: vscode.Uri, target: string) {
        this._panel = panel;
        this._extensionUri = extensionUri;
        this._target = target;
        this._update(target);
        this._panel.onDidDispose(() => { MazAPIPanel.currentPanel = undefined; });
        this._panel.webview.onDidReceiveMessage(async msg => {
            switch (msg.type) {
                case 'runScan':      await this._runScan(msg.target, msg.token); break;
                case 'exportSARIF': this._exportSARIF(msg.data); break;
                case 'exportHTML':  this._exportHTML(msg.html); break;
                case 'sendWebhook': {
                    // URL comes from VS Code settings, not from webview (prompt() is blocked in webviews)
                    const url = vscode.workspace.getConfiguration('mazapi').get<string>('webhookUrl') || '';
                    await this._sendWebhook(url, msg.data);
                    break;
                }
                case 'triggerExport':
                    // Triggered by mazapi.exportSARIF / mazapi.exportHTML commands from command palette
                    if (this._lastData) {
                        if (msg.format === 'sarif') this._exportSARIF(this._lastData);
                        if (msg.format === 'html')  this._panel.webview.postMessage({ type: 'requestHtml' });
                    } else {
                        vscode.window.showWarningMessage('MazAPI: Run a scan first.');
                    }
                    break;
            }
        });
    }

    public postToWebview(msg: unknown) {
        this._panel.webview.postMessage(msg);
    }

    private async _runScan(target: string, token: string) {
        const cfg = vscode.workspace.getConfiguration('mazapi');
        const backendUrl = cfg.get<string>('backendUrl') || 'http://localhost:9000';
        this._panel.webview.postMessage({ type: 'scanStarted' });
        try {
            const payload: Record<string, unknown> = { target, tests: null };
            if (token) payload.direct_token = token;
            const resp = await fetch(`${backendUrl}/monitor/scan`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
                signal: AbortSignal.timeout(120000),
            });
            const data = await resp.json();
            this._lastData = data;
            this._panel.webview.postMessage({ type: 'scanResult', data });
        } catch (err: unknown) {
            const m = err instanceof Error ? err.message : String(err);
            this._panel.webview.postMessage({ type: 'scanError', message: m });
        }
    }

    private _exportSARIF(data: unknown) {
        const d = data as Record<string, unknown>;
        const categories = (d.categories as unknown[]) || [];
        const seen = new Set<string>();
        const rules: unknown[] = [];
        for (const cat of categories as Record<string, unknown>[]) {
            const rid = String(cat.category).replace(/[ /]/g, '-').slice(0, 64);
            if (!seen.has(rid)) { seen.add(rid); rules.push({ id: rid, name: String(cat.category).split(' - ')[0], shortDescription: { text: String(cat.category) }, helpUri: 'https://owasp.org/API-Security/' }); }
        }
        const results: unknown[] = [];
        for (const cat of categories as Record<string, unknown>[]) {
            const rid = String(cat.category).replace(/[ /]/g, '-').slice(0, 64);
            for (const t of (cat.tests as Record<string, unknown>[]) || []) {
                if (!t.vulnerable) continue;
                results.push({ ruleId: rid, level: ['CRITICAL','HIGH'].includes(String(t.severity)) ? 'error' : 'warning', message: { text: `${t.test}: ${t.actual}` }, locations: [{ physicalLocation: { artifactLocation: { uri: String(d.target || ''), uriBaseId: 'TARGETROOT' } } }], properties: { severity: t.severity, compliance: (cat as Record<string,unknown>).compliance || {} } });
            }
        }
        const sarif = { version: '2.1.0', $schema: 'https://json.schemastore.org/sarif-2.1.0.json', runs: [{ tool: { driver: { name: 'MazAPI Scanner', version: '2.0.0', rules } }, results, properties: { target: d.target, scannedAt: new Date().toISOString() } }] };
        this._downloadJSON(sarif, `mazapi-${Date.now()}.sarif`);
    }

    private _exportHTML(html: string) {
        const wsFolder = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        const filePath = path.join(wsFolder || os.tmpdir(), `mazapi-report-${Date.now()}.html`);
        fs.writeFileSync(filePath, html, 'utf8');
        vscode.env.openExternal(vscode.Uri.file(filePath));
        vscode.window.showInformationMessage(`MazAPI HTML report saved: ${filePath}`);
    }

    private async _sendWebhook(webhookUrl: string, data: unknown) {
        if (!webhookUrl) { vscode.window.showWarningMessage('No webhook URL configured (mazapi.webhookUrl).'); return; }
        try {
            const d = data as Record<string, unknown>;
            const categories = (d.categories as Record<string,unknown>[]) || [];
            const vulns = categories.flatMap(c => (c.tests as Record<string,unknown>[]).filter(t => t.vulnerable));
            const payload = { source: 'MazAPI VS Code Extension', target: d.target, score: d.score, total_tests: d.total_tests, total_vulnerable: d.total_vulnerable, text: `*MazAPI Alert* — \`${d.target}\`\nScore: *${d.score}%* | Vulnerable: ${d.total_vulnerable}/${d.total_tests}`, findings: vulns.slice(0,10).map(t => ({ test: t.test, severity: t.severity, actual: t.actual })) };
            await fetch(webhookUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: AbortSignal.timeout(10000) });
            vscode.window.showInformationMessage('MazAPI: Webhook alert sent.');
        } catch (e) {
            vscode.window.showErrorMessage(`MazAPI webhook failed: ${e instanceof Error ? e.message : e}`);
        }
    }

    private _downloadJSON(obj: unknown, filename: string) {
        const wsFolder = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        const filePath = path.join(wsFolder || os.tmpdir(), filename);
        fs.writeFileSync(filePath, JSON.stringify(obj, null, 2), 'utf8');
        vscode.env.openExternal(vscode.Uri.file(filePath));
        vscode.window.showInformationMessage(`MazAPI: ${filename} saved to workspace.`);
    }

    private _update(target: string) {
        this._panel.title = 'MazAPI Scanner';
        this._panel.webview.html = this._getHtml(target);
    }

    private _getHtml(target: string): string {
        const nonce = Array.from({ length: 24 }, () => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'.charAt(Math.floor(Math.random() * 62))).join('');
        const attr = (s: string) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as Record<string, string>)[c]);
        // Inner script avoids backticks and "${" so it can live inside this template literal unescaped.
        return `<!DOCTYPE html><html lang="en"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; script-src 'nonce-${nonce}';">
<style>
/* MazAPI "Shoreline" palette layered on top of the active VS Code theme:
   surfaces and text follow the editor, accents and severities follow MazAPI. */
:root{
  --bg:var(--vscode-editor-background);
  --sur:var(--vscode-editorWidget-background, #13262f);
  --sur2:color-mix(in srgb, var(--vscode-foreground) 5%, var(--bg));
  --bdr:var(--vscode-widget-border, color-mix(in srgb, var(--vscode-foreground) 16%, transparent));
  --txt:var(--vscode-foreground);
  --txt2:var(--vscode-descriptionForeground);
  --rust:#d9733f; --rust-strong:#b9592d; --ocean:#6aa6b8;
  --ok:#5cbf9c; --warn:#e0b155; --danger:#ef6b6b; --crit:#e05555;
  --r:10px;
}
body.vscode-light{ --rust:#a64b25; --rust-strong:#8a3a1b; --ocean:#1f4a5b; --ok:#2b7660; --warn:#9a6d12; --danger:#b0303a; --crit:#b0303a; }
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:var(--vscode-font-family);font-size:13px;line-height:1.5;color:var(--txt);background:var(--bg);padding:18px 22px 40px;max-width:980px}
.hd{display:flex;align-items:center;gap:12px;margin-bottom:14px}
.hd h1{font-family:Georgia,"Iowan Old Style",serif;font-size:1.35em;font-weight:600;letter-spacing:-.01em}
.hd .ver{font-size:.72em;font-weight:700;color:var(--rust);border:1px solid color-mix(in srgb,var(--rust) 40%,transparent);background:color-mix(in srgb,var(--rust) 12%,transparent);border-radius:99px;padding:1px 8px;text-transform:uppercase;letter-spacing:.05em}
.note{display:flex;gap:8px;align-items:center;font-size:.8em;color:var(--txt2);padding:8px 11px;border-radius:8px;background:var(--sur2);border:1px solid var(--bdr);margin-bottom:16px}
.note svg{color:var(--ok);flex-shrink:0}
.card{background:var(--sur);border:1px solid var(--bdr);border-radius:var(--r);padding:16px}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
@media(max-width:560px){.grid2{grid-template-columns:1fr}}
label{display:block;font-size:.78em;font-weight:600;color:var(--txt2);margin-bottom:5px}
input{width:100%;background:var(--vscode-input-background);border:1px solid var(--vscode-input-border,var(--bdr));color:var(--vscode-input-foreground);padding:7px 10px;border-radius:7px;font-family:var(--vscode-editor-font-family);font-size:.92em}
input:focus{outline:1px solid var(--vscode-focusBorder);outline-offset:-1px}
.hint{font-size:.74em;color:var(--txt2);margin-top:4px}
.actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:14px}
button{font-family:inherit;font-size:.86em;font-weight:600;cursor:pointer;border-radius:7px;padding:7px 13px;display:inline-flex;align-items:center;gap:6px;border:1px solid var(--bdr);background:var(--sur2);color:var(--txt)}
button:hover:not(:disabled){border-color:var(--ocean)}
button:disabled{opacity:.45;cursor:not-allowed}
button.primary{background:var(--rust);border-color:var(--rust);color:#fffaf4}
body.vscode-dark button.primary,body.vscode-high-contrast button.primary{color:#1a0d06}
button.primary:hover:not(:disabled){background:var(--rust-strong);border-color:var(--rust-strong)}
.spacer{flex:1}
#status{font-size:.84em;color:var(--txt2);margin-top:12px;min-height:1.2em;display:flex;align-items:center;gap:8px}
#status.err{color:var(--danger)}
.spin{width:13px;height:13px;border-radius:50%;border:2px solid currentColor;border-right-color:transparent;animation:s .7s linear infinite}
.bar{height:3px;background:var(--sur2);border-radius:3px;overflow:hidden;position:relative;margin-top:10px}
.bar::after{content:"";position:absolute;inset:0;width:40%;background:linear-gradient(90deg,transparent,var(--rust),transparent);animation:sl 1.3s ease-in-out infinite}
@keyframes s{to{transform:rotate(360deg)}}@keyframes sl{from{transform:translateX(-100%)}to{transform:translateX(250%)}}
.sum{display:grid;grid-template-columns:auto 1fr;gap:20px;align-items:center;margin-top:18px}
.ring{width:96px;height:96px;border-radius:50%;display:grid;place-items:center;position:relative}
.ring::before{content:"";position:absolute;inset:8px;border-radius:50%;background:var(--sur)}
.ring b{position:relative;font-size:1.6em;letter-spacing:-.03em}
.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
.stats div{background:var(--sur2);border:1px solid var(--bdr);border-radius:8px;padding:9px 10px}
.stats b{display:block;font-size:1.35em;line-height:1.15}
.stats span{font-size:.72em;color:var(--txt2);font-weight:600}
.tools{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:18px 0 10px}
.seg{display:inline-flex;border:1px solid var(--bdr);border-radius:8px;overflow:hidden}
.seg button{border:0;border-radius:0;background:transparent;color:var(--txt2);padding:5px 11px}
.seg button[aria-pressed="true"]{background:var(--sur2);color:var(--txt);box-shadow:inset 0 -2px 0 var(--rust)}
.res{display:grid;grid-template-columns:18px 1fr;gap:9px;padding:11px 13px;border:1px solid var(--bdr);border-radius:8px;background:var(--sur);margin-bottom:7px}
.res.v{border-left:3px solid var(--danger)}.res.p{border-left:3px solid var(--ok)}
.res .ic{font-weight:800;line-height:1.35}.res.v .ic{color:var(--danger)}.res.p .ic{color:var(--ok)}
.rh{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.rh b{font-size:.92em}
.sev{font-size:.68em;font-weight:800;letter-spacing:.05em;text-transform:uppercase;padding:1px 7px;border-radius:99px}
.sev-CRITICAL{color:var(--crit);background:color-mix(in srgb,var(--crit) 14%,transparent)}
.sev-HIGH{color:var(--rust);background:color-mix(in srgb,var(--rust) 14%,transparent)}
.sev-MEDIUM{color:var(--warn);background:color-mix(in srgb,var(--warn) 16%,transparent)}
.sev-LOW{color:var(--ocean);background:color-mix(in srgb,var(--ocean) 14%,transparent)}
.reg{font-size:.66em;font-weight:800;border:1px solid currentColor;border-radius:4px;padding:0 5px}
.reg-NEW{color:var(--danger)}.reg-RECURRING{color:var(--warn)}.reg-FIXED{color:var(--ok)}
.cat{font-size:.76em;color:var(--txt2);margin-top:2px}
.act{font-size:.86em;margin-top:4px}
.comp{font-size:.72em;color:var(--txt2);margin-top:6px}
.comp b{color:var(--txt);font-weight:600}
details{margin-top:6px}summary{font-size:.78em;color:var(--ocean);cursor:pointer}
pre{background:var(--vscode-textCodeBlock-background,var(--sur2));border:1px solid var(--bdr);border-radius:7px;padding:8px 10px;font-family:var(--vscode-editor-font-family);font-size:.78em;white-space:pre-wrap;word-break:break-all;margin-top:6px}
.empty{padding:24px;text-align:center;color:var(--txt2)}
</style></head><body>
<div class="hd">
  <svg width="30" height="30" viewBox="0 0 34 34" aria-hidden="true"><rect width="34" height="34" rx="10" fill="#1f4a5b"/><path d="M9 22V11.5l8 7 8-7V22" fill="none" stroke="#f4eee4" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 27c2 0 2-1.6 4-1.6s2 1.6 4 1.6 2-1.6 4-1.6 2 1.6 4 1.6 2-1.6 4-1.6" fill="none" stroke="#d9733f" stroke-width="1.9" stroke-linecap="round"/></svg>
  <h1>MazAPI Scanner</h1><span class="ver">v3</span>
</div>
<div class="note"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>Runs on your machine via the local MazAPI backend (localhost:9000). No telemetry — the only outbound traffic is the tests you run.</div>

<div class="card">
  <div class="grid2">
    <div><label for="target">Target URL</label><input id="target" value="${attr(target)}" placeholder="https://api.example.com" spellcheck="false"><div class="hint">The API root, e.g. http://vulnerable-api:8000 for the lab.</div></div>
    <div><label for="token">Bearer token <span style="font-weight:400">— optional</span></label><input id="token" type="password" placeholder="eyJhbGciOiJIUzI1NiIs…" autocomplete="off"><div class="hint">Enables BOLA, mass-assignment and admin-route tests.</div></div>
  </div>
  <div class="actions">
    <button class="primary" id="btn-scan">&#9654; Run full scan</button>
    <span class="spacer"></span>
    <button id="btn-sarif" disabled title="SARIF 2.1.0 for GitHub Code Scanning">&#8595; SARIF</button>
    <button id="btn-html" disabled>&#8595; HTML report</button>
    <button id="btn-webhook" disabled title="Uses the mazapi.webhookUrl setting">Send alert</button>
  </div>
  <div id="status" role="status"></div>
</div>
<div id="results"></div>

<script nonce="${nonce}">
(function(){
var vscode = acquireVsCodeApi();
var data = null, filter = 'all';
var $ = function(id){ return document.getElementById(id); };
var ESC = { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' };
function esc(v){ return String(v == null ? '' : v).replace(/[&<>"']/g, function(c){ return ESC[c]; }); }
function tone(s){ return s >= 80 ? 'var(--ok)' : s >= 50 ? 'var(--warn)' : 'var(--danger)'; }
function setBusy(b){ $('btn-scan').disabled = b; ['btn-sarif','btn-html','btn-webhook'].forEach(function(id){ $(id).disabled = b || !data; }); }
function run(){
  var target = $('target').value.trim(), token = $('token').value.trim().replace(/^Bearer\\s+/i, '');
  if (!/^https?:\\/\\/\\S+/i.test(target)) { var s = $('status'); s.className = 'err'; s.textContent = 'Enter a full URL starting with http:// or https://'; $('target').focus(); return; }
  vscode.postMessage({ type: 'runScan', target: target, token: token });
}
$('btn-scan').addEventListener('click', run);
['target','token'].forEach(function(id){ $(id).addEventListener('keydown', function(e){ if (e.key === 'Enter') run(); }); });
$('btn-sarif').addEventListener('click', function(){ if (data) vscode.postMessage({ type: 'exportSARIF', data: data }); });
$('btn-html').addEventListener('click', function(){ if (data) vscode.postMessage({ type: 'exportHTML', html: report(data) }); });
$('btn-webhook').addEventListener('click', function(){ if (data) vscode.postMessage({ type: 'sendWebhook', data: data }); });

function render(){
  var d = data; if (!d) return;
  var sc = d.score == null ? 0 : d.score, vuln = d.total_vulnerable || 0, total = d.total_tests || 0;
  var sev = { CRITICAL:0, HIGH:0, MEDIUM:0, LOW:0 };
  (d.categories || []).forEach(function(c){ (c.tests || []).forEach(function(t){ if (t.vulnerable && sev[t.severity] != null) sev[t.severity]++; }); });
  var h = '<div class="sum"><div class="ring" style="background:conic-gradient(' + tone(sc) + ' ' + sc + '%, var(--sur2) 0)"><b>' + esc(sc) + '%</b></div>' +
    '<div><div style="font-family:var(--vscode-editor-font-family);font-size:.9em;margin-bottom:8px;word-break:break-all">' + esc(d.target) + '</div><div class="stats">' +
    '<div><b style="color:var(--danger)">' + vuln + '</b><span>Vulnerable</span></div><div><b style="color:var(--ok)">' + (total - vuln) + '</b><span>Passed</span></div>' +
    '<div><b>' + total + '</b><span>Tests</span></div><div><b style="color:var(--crit)">' + (sev.CRITICAL + sev.HIGH) + '</b><span>Critical + high</span></div></div></div></div>';
  h += '<div class="tools"><div class="seg" id="seg">' + [['all','All'],['v','Vulnerable'],['p','Passed']].map(function(x){ return '<button data-f="' + x[0] + '" aria-pressed="' + (filter === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div></div>';
  var shown = 0;
  (d.categories || []).forEach(function(cat){
    var comp = cat.compliance;
    (cat.tests || []).slice().sort(function(a, b){ return (b.vulnerable ? 1 : 0) - (a.vulnerable ? 1 : 0); }).forEach(function(t){
      if (filter === 'v' && !t.vulnerable) return; if (filter === 'p' && t.vulnerable) return;
      shown++;
      var ev = '';
      if (t.evidence && t.evidence.request) {
        var e = t.evidence, txt = (e.request.method || '') + ' ' + (e.request.url || '') + (e.request.body ? '\\nBody: ' + e.request.body : '') + '\\n\\n-> HTTP ' + (e.response ? e.response.status : '?') + (e.response && e.response.snippet ? '\\n' + e.response.snippet : '');
        ev = '<details><summary>Evidence</summary><pre>' + esc(txt) + '</pre></details>';
      }
      h += '<div class="res ' + (t.vulnerable ? 'v' : 'p') + '"><span class="ic">' + (t.vulnerable ? '&#10007;' : '&#10003;') + '</span><div>' +
        '<div class="rh"><b>' + esc(t.test) + '</b>' + (t.severity ? '<span class="sev sev-' + esc(t.severity) + '">' + esc(t.severity) + '</span>' : '') + (t.regression ? '<span class="reg reg-' + esc(t.regression) + '">' + esc(t.regression) + '</span>' : '') + '</div>' +
        '<div class="cat">' + esc(cat.category) + '</div>' + (t.actual ? '<div class="act">' + esc(t.actual) + '</div>' : '') +
        (comp ? '<div class="comp"><b>PCI-DSS</b> ' + esc((comp.pci_dss || []).join(', ')) + ' &nbsp; <b>GDPR</b> ' + esc((comp.gdpr || []).join(', ')) + ' &nbsp; <b>ISO 27001</b> ' + esc((comp.iso27001 || []).join(', ')) + '</div>' : '') + ev + '</div></div>';
    });
  });
  if (!shown) h += '<div class="empty">Nothing to show for this filter.</div>';
  $('results').innerHTML = h;
  Array.prototype.forEach.call(document.querySelectorAll('#seg button'), function(b){ b.addEventListener('click', function(){ filter = b.getAttribute('data-f'); render(); }); });
}

function report(d){
  var sc = d.score == null ? 0 : d.score, rows = '';
  var SEV = { CRITICAL:'#b0303a', HIGH:'#a64b25', MEDIUM:'#9a6d12', LOW:'#2c6478' };
  (d.categories || []).forEach(function(cat){ (cat.tests || []).forEach(function(t){
    var c = SEV[t.severity] || '#66706f';
    rows += '<div class="t" style="border-left-color:' + (t.vulnerable ? c : '#c6b59d') + '"><div class="h"><b style="color:' + (t.vulnerable ? c : '#2b7660') + '">' + (t.vulnerable ? '&#10007; ' : '&#10003; ') + esc(t.test) + '</b><span style="margin-left:auto;color:' + c + ';font-weight:700;font-size:.75em">' + esc(t.severity || '') + '</span></div><div class="c">' + esc(cat.category) + '</div><div>' + esc(t.actual || '') + '</div></div>';
  }); });
  var col = sc >= 80 ? '#2b7660' : sc >= 50 ? '#9a6d12' : '#b0303a';
  return '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MazAPI report - ' + esc(d.target) + '</title>' +
    '<style>body{font-family:Inter,system-ui,sans-serif;background:#f1ebe1;color:#1b2a31;margin:0;padding:32px;line-height:1.5}.w{max-width:960px;margin:0 auto}h1{font-family:Georgia,serif;font-weight:600;margin:0}.m{color:#66706f;font-size:.9em}.g{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:22px 0}.k{background:#fbf8f2;border:1px solid #ddd1bf;border-radius:12px;padding:14px;text-align:center}.k b{display:block;font-size:1.8em}.t{background:#fbf8f2;border:1px solid #ddd1bf;border-left:4px solid;border-radius:8px;padding:10px 14px;margin:8px 0;font-size:.9em}.h{display:flex;gap:8px;align-items:center}.c{color:#66706f;font-size:.8em}footer{margin-top:28px;color:#66706f;font-size:.78em;text-align:center}</style></head><body><div class="w">' +
    '<p class="m">API security scan report</p><h1>MazAPI Scanner</h1><p class="m">' + esc(d.target) + ' &middot; ' + esc(new Date().toLocaleString()) + '</p><div class="g">' +
    '<div class="k"><b style="color:' + col + '">' + esc(sc) + '%</b><span class="m">Score</span></div><div class="k"><b style="color:#b0303a">' + esc(d.total_vulnerable || 0) + '</b><span class="m">Vulnerable</span></div>' +
    '<div class="k"><b style="color:#2b7660">' + esc((d.total_tests || 0) - (d.total_vulnerable || 0)) + '</b><span class="m">Passed</span></div><div class="k"><b style="color:#1f4a5b">' + esc(d.total_tests || 0) + '</b><span class="m">Tests</span></div></div>' +
    rows + '<footer>Generated locally by the MazAPI VS Code extension &middot; OWASP API Security Top 10 (2023)</footer></div></body></html>';
}

window.addEventListener('message', function(e){
  var msg = e.data, s = $('status');
  if (msg.type === 'requestHtml') { if (data) vscode.postMessage({ type: 'exportHTML', html: report(data) }); return; }
  if (msg.type === 'scanStarted') { s.className = ''; s.innerHTML = '<span class="spin"></span>Scanning &mdash; this can take up to two minutes&hellip;'; s.insertAdjacentHTML('afterend', '<div class="bar" id="bar"></div>'); $('results').innerHTML = ''; setBusy(true); }
  if (msg.type === 'scanError') { var b = $('bar'); if (b) b.remove(); s.className = 'err'; s.textContent = msg.message + ' — is the MazAPI backend running on localhost:9000? (docker compose up)'; setBusy(false); }
  if (msg.type === 'scanResult') { var b2 = $('bar'); if (b2) b2.remove(); data = msg.data; filter = (data.total_vulnerable ? 'v' : 'all'); s.className = ''; s.textContent = 'Scan finished ' + new Date().toLocaleTimeString(); setBusy(false); render(); }
});
})();
</script></body></html>`;
    }
}

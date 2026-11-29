/* ═══════════════════════════════════════════════════════════════════════════
   MazAPI console runtime — shared by every page rendered inside base.html.
   Exposes a single global: window.MZ
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  /* ── Icons (Lucide-style, 24×24 stroke) ───────────────────────────────── */
  const P = {
    dashboard: '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
    activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    list: '<path d="M3 6h.01M3 12h.01M3 18h.01M8 6h13M8 12h13M8 18h13"/>',
    file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8M16 13H8M16 17H8"/>',
    network: '<rect x="16" y="16" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="9" y="2" width="6" height="6" rx="1"/><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"/><path d="M12 12V8"/>',
    radar: '<path d="M19.07 4.93A10 10 0 0 0 6.99 3.34"/><path d="M4 6h.01"/><path d="M2.29 9.62A10 10 0 1 0 21.31 8.35"/><path d="M16.24 7.76A6 6 0 1 0 8.23 16.67"/><path d="M12 18h.01"/><path d="M17.99 11.66A6 6 0 0 1 15.77 16.67"/><circle cx="12" cy="12" r="2"/><path d="m13.41 10.59 5.66-5.66"/>',
    plug: '<path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"/>',
    table: '<path d="M12 3v18"/><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/>',
    bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
    book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    monitor: '<rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8M12 17v4"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    pause: '<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>',
    play: '<polygon points="6 3 20 12 6 21 6 3"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    checkCircle: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    xCircle: '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    alertCircle: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
    chevronRight: '<path d="m9 18 6-6-6-6"/>',
    chevronLeft: '<path d="m15 18-6-6 6-6"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    filter: '<polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
    shieldCheck: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    shieldAlert: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="M12 8v4M12 16h.01"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>',
    zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    arrowRight: '<path d="M5 12h14M12 5l7 7-7 7"/>',
    arrowLeft: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
    eye: '<path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/>',
    flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
    sliders: '<path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    compare: '<circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M13 6h3a2 2 0 0 1 2 2v7"/><path d="M11 18H8a2 2 0 0 1-2-2V9"/>',
    server: '<rect width="20" height="8" x="2" y="2" rx="2"/><rect width="20" height="8" x="2" y="14" rx="2"/><path d="M6 6h.01M6 18h.01"/>',
    cpu: '<rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2M15 20v2M2 15h2M2 9h2M20 15h2M20 9h2M9 2v2M9 20v2"/>',
    laptop: '<path d="M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16"/>',
    timer: '<path d="M10 2h4M12 14l3-3"/><circle cx="12" cy="14" r="8"/>',
    percent: '<path d="M19 5 5 19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
    userCheck: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="m16 11 2 2 4-4"/>',
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
    undo: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    terminal: '<path d="m4 17 6-6-6-6M12 19h8"/>',
    braces: '<path d="M8 3H7a2 2 0 0 0-2 2v5a2 2 0 0 1-2 2 2 2 0 0 1 2 2v5c0 1.1.9 2 2 2h1M16 21h1a2 2 0 0 0 2-2v-5c0-1.1.9-2 2-2a2 2 0 0 1-2-2V5a2 2 0 0 0-2-2h-1"/>',
    send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
    printer: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect width="12" height="8" x="6" y="14"/>',
    ban: '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
    collapse: '<path d="m7 20 5-5 5 5M7 4l5 5 5-5"/>',
    expand: '<path d="m7 15 5 5 5-5M7 9l5-5 5 5"/>',
    wave: '<path d="M2 12c2.5 0 2.5-3 5-3s2.5 3 5 3 2.5-3 5-3 2.5 3 5 3"/><path d="M2 18c2.5 0 2.5-3 5-3s2.5 3 5 3 2.5-3 5-3 2.5 3 5 3"/>',
    command: '<path d="M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3"/>',
  };
  function icon(name, cls) {
    const body = P[name] || P.info;
    return '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (cls ? ' class="' + cls + '"' : "") + ">" + body + "</svg>";
  }
  function hydrateIcons(root) {
    (root || document).querySelectorAll("[data-icon]").forEach(function (el) {
      if (el.dataset.iconDone) return;
      el.insertAdjacentHTML("afterbegin", icon(el.dataset.icon));
      el.dataset.iconDone = "1";
    });
  }

  /* ── Escaping & formatting ────────────────────────────────────────────── */
  const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  function esc(v) { return v == null ? "" : String(v).replace(/[&<>"']/g, function (c) { return ESC[c]; }); }
  function fmtNum(n) { return n == null || isNaN(n) ? "—" : Number(n).toLocaleString(); }
  function plural(n, one, many) { return n + " " + (n === 1 ? one : (many || one + "s")); }
  function relTime(secs) {
    if (secs == null || secs < 0) return "never";
    if (secs < 5) return "just now";
    if (secs < 60) return Math.round(secs) + "s ago";
    if (secs < 3600) return Math.round(secs / 60) + "m ago";
    if (secs < 86400) return Math.round(secs / 3600) + "h ago";
    return Math.round(secs / 86400) + "d ago";
  }
  function scoreTone(score) { return score >= 80 ? "ok" : score >= 50 ? "warn" : "danger"; }
  function debounce(fn, ms) { let t; return function () { const a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms || 150); }; }
  function cssVar(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }

  /* ── Storage (never throws) ───────────────────────────────────────────── */
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} },
  };

  /* ── Theme ────────────────────────────────────────────────────────────── */
  const mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  function themePref() { return store.get("mz-theme", "system"); }
  function resolvedTheme(pref) { pref = pref || themePref(); return pref === "system" ? (mq && mq.matches ? "dark" : "light") : pref; }
  function applyTheme(pref) {
    const t = resolvedTheme(pref);
    document.documentElement.setAttribute("data-theme", t);
    document.querySelectorAll(".theme-switch button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.theme === (pref || themePref()))); });
    window.dispatchEvent(new CustomEvent("mz:theme", { detail: { theme: t } }));
  }
  function setTheme(pref) { store.set("mz-theme", pref); applyTheme(pref); }
  if (mq && mq.addEventListener) mq.addEventListener("change", function () { if (themePref() === "system") applyTheme("system"); });

  /* ── Toasts ───────────────────────────────────────────────────────────── */
  const TOAST_ICON = { ok: "checkCircle", danger: "xCircle", warn: "alert", info: "info" };
  function toast(msg, opts) {
    opts = opts || {};
    const type = opts.type || "info";
    let host = document.querySelector(".toasts");
    if (!host) { host = document.createElement("div"); host.className = "toasts"; host.setAttribute("role", "status"); host.setAttribute("aria-live", "polite"); document.body.appendChild(host); }
    const el = document.createElement("div");
    el.className = "toast " + type;
    el.innerHTML = icon(TOAST_ICON[type] || "info") +
      '<div class="t-body">' + (opts.title ? '<div class="t-title">' + esc(opts.title) + "</div>" : "") + '<div class="t-msg"></div></div>' +
      '<button class="t-close" aria-label="Dismiss">' + icon("x") + "</button>";
    const m = el.querySelector(".t-msg");
    if (opts.html) m.innerHTML = msg; else m.textContent = msg;
    if (opts.action) {
      const a = document.createElement("button");
      a.className = "t-action"; a.textContent = opts.action.label; a.style.marginLeft = "6px";
      a.addEventListener("click", function () { opts.action.run(); close(); });
      m.appendChild(document.createTextNode(" ")); m.appendChild(a);
    }
    function close() { el.classList.add("out"); setTimeout(function () { el.remove(); }, 200); }
    el.querySelector(".t-close").addEventListener("click", close);
    host.appendChild(el);
    const ms = opts.timeout === 0 ? 0 : (opts.timeout || (type === "danger" ? 7000 : 4200));
    if (ms) setTimeout(close, ms);
    return close;
  }

  /* ── Confirm dialog ───────────────────────────────────────────────────── */
  function confirmDialog(o) {
    o = o || {};
    return new Promise(function (resolve) {
      const d = document.createElement("dialog");
      d.className = "dlg";
      d.innerHTML = '<div class="dlg-box"><div class="dlg-bd"><div class="dlg-icon"' + (o.danger === false ? ' style="background:var(--primary-soft);color:var(--primary)"' : "") + ">" + icon(o.icon || (o.danger === false ? "info" : "alert")) + "</div><div><h3>" + esc(o.title || "Are you sure?") + "</h3><p>" + esc(o.body || "") + '</p></div></div><div class="dlg-ft"><button class="btn" value="cancel">' + esc(o.cancelText || "Cancel") + '</button><button class="btn ' + (o.danger === false ? "btn-ocean" : "btn-danger-solid") + '" value="ok">' + esc(o.confirmText || "Confirm") + "</button></div></div>";
      document.body.appendChild(d);
      let result = false;
      d.querySelectorAll("button").forEach(function (b) { b.addEventListener("click", function () { result = b.value === "ok"; d.close(); }); });
      d.addEventListener("close", function () { d.remove(); resolve(result); });
      d.addEventListener("click", function (e) { if (e.target === d) d.close(); });
      d.showModal();
      d.querySelector('[value="ok"]').focus();
    });
  }

  /* ── Drawer ───────────────────────────────────────────────────────────── */
  function drawer(id) {
    const el = document.getElementById(id);
    if (!el) return null;
    let scrim = el.nextElementSibling;
    if (!scrim || !scrim.classList.contains("drawer-scrim")) { scrim = document.createElement("div"); scrim.className = "drawer-scrim"; el.after(scrim); }
    let lastFocus = null;
    const api = {
      el: el,
      open: function () { lastFocus = document.activeElement; el.classList.add("open"); el.setAttribute("aria-hidden", "false"); const f = el.querySelector("[autofocus], input, button"); if (f) setTimeout(function () { f.focus(); }, 60); },
      close: function () { el.classList.remove("open"); el.setAttribute("aria-hidden", "true"); if (lastFocus && lastFocus.focus) lastFocus.focus(); },
      isOpen: function () { return el.classList.contains("open"); },
    };
    if (!el.dataset.wired) {
      el.dataset.wired = "1";
      scrim.addEventListener("click", api.close);
      el.querySelectorAll("[data-close]").forEach(function (b) { b.addEventListener("click", api.close); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && api.isOpen() && !document.querySelector("dialog[open]")) api.close(); });
    }
    return api;
  }

  /* ── Fetch helper ─────────────────────────────────────────────────────── */
  async function api(path, o) {
    o = o || {};
    const opts = { method: o.method || "GET", headers: {}, signal: o.signal };
    if (o.body !== undefined) { opts.headers["Content-Type"] = "application/json"; opts.body = JSON.stringify(o.body); }
    let r;
    try { r = await fetch(path, opts); }
    catch (e) { if (e.name === "AbortError") throw e; throw new Error("Network error — is the MazAPI monitoring service running?"); }
    const ct = r.headers.get("content-type") || "";
    const data = ct.indexOf("json") >= 0 ? await r.json().catch(function () { return null; }) : await r.text();
    if (!r.ok) {
      let msg = "HTTP " + r.status;
      if (data && data.detail) msg = typeof data.detail === "string" ? data.detail : JSON.stringify(data.detail).slice(0, 240);
      else if (typeof data === "string" && data) msg = data.slice(0, 240);
      const err = new Error(msg); err.status = r.status; throw err;
    }
    return data;
  }

  function download(content, filename, type) {
    const body = typeof content === "string" ? content : JSON.stringify(content, null, 2);
    const blob = new Blob([body], { type: type || (typeof content === "string" ? "text/plain" : "application/json") });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
  }

  async function copy(text, label) {
    try { await navigator.clipboard.writeText(text); toast((label || "Copied") + " to clipboard", { type: "ok", timeout: 1800 }); }
    catch (e) { toast("Copy failed — your browser blocked clipboard access", { type: "warn" }); }
  }

  /* ── Command palette ──────────────────────────────────────────────────── */
  const commands = [];
  function addCommands(list) { list.forEach(function (c) { const i = commands.findIndex(function (x) { return x.id === c.id; }); if (i >= 0) commands[i] = c; else commands.push(c); }); }
  let cmdk = null;
  function openPalette() {
    if (cmdk && cmdk.open) return;
    const d = document.createElement("dialog");
    d.className = "dlg cmdk";
    d.setAttribute("aria-label", "Command palette");
    d.innerHTML = '<div class="dlg-box"><div class="cmdk-input">' + icon("search") + '<input type="text" placeholder="Jump to a page or run an action…" aria-label="Search commands" autocomplete="off" spellcheck="false"><span class="kbd">Esc</span></div><div class="cmdk-list" role="listbox"></div><div class="cmdk-ft"><span><span class="kbd">↑</span> <span class="kbd">↓</span> navigate</span><span><span class="kbd">Enter</span> run</span><span><span class="kbd">Ctrl</span> <span class="kbd">K</span> toggle</span></div></div>';
    document.body.appendChild(d);
    cmdk = d;
    const input = d.querySelector("input"), list = d.querySelector(".cmdk-list");
    let items = [], sel = 0;
    function render() {
      const q = input.value.trim().toLowerCase();
      items = commands.filter(function (c) { return !q || (c.title + " " + (c.group || "") + " " + (c.keywords || "")).toLowerCase().indexOf(q) >= 0; });
      if (!items.length) { list.innerHTML = '<div class="cmdk-empty">No matches for “' + esc(input.value) + "”</div>"; return; }
      sel = Math.min(sel, items.length - 1);
      let html = "", g = null;
      items.forEach(function (c, i) {
        if (c.group !== g) { g = c.group; html += '<div class="cmdk-group eyebrow">' + esc(g || "") + "</div>"; }
        html += '<div class="cmdk-item" role="option" data-i="' + i + '" aria-selected="' + (i === sel) + '">' + icon(c.icon || "arrowRight") + "<span>" + esc(c.title) + "</span>" + (c.hint ? '<span class="hint">' + esc(c.hint) + "</span>" : "") + "</div>";
      });
      list.innerHTML = html;
      const s = list.querySelector('[aria-selected="true"]'); if (s) s.scrollIntoView({ block: "nearest" });
    }
    function run(i) { const c = items[i]; if (!c) return; d.close(); setTimeout(function () { c.run(); }, 10); }
    input.addEventListener("input", function () { sel = 0; render(); });
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); sel = (sel + 1) % Math.max(items.length, 1); render(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); sel = (sel - 1 + items.length) % Math.max(items.length, 1); render(); }
      else if (e.key === "Enter") { e.preventDefault(); run(sel); }
    });
    list.addEventListener("click", function (e) { const it = e.target.closest(".cmdk-item"); if (it) run(+it.dataset.i); });
    list.addEventListener("mousemove", function (e) { const it = e.target.closest(".cmdk-item"); if (it && +it.dataset.i !== sel) { sel = +it.dataset.i; list.querySelectorAll(".cmdk-item").forEach(function (n) { n.setAttribute("aria-selected", String(+n.dataset.i === sel)); }); } });
    d.addEventListener("click", function (e) { if (e.target === d) d.close(); });
    d.addEventListener("close", function () { d.remove(); cmdk = null; });
    d.showModal();
    render();
    input.focus();
  }

  /* ── Shell wiring ─────────────────────────────────────────────────────── */
  function navCommands() {
    const out = [];
    document.querySelectorAll(".nav .nav-item[href]").forEach(function (a) {
      const label = a.querySelector(".nav-text");
      const group = a.closest(".nav-group");
      out.push({ id: "nav:" + a.getAttribute("href"), title: label ? label.textContent : a.textContent.trim(), group: "Go to", keywords: group ? group.dataset.group : "", icon: a.dataset.cmdIcon || "arrowRight", run: function () { if (a.target === "_blank") window.open(a.href, "_blank", "noopener"); else location.href = a.href; } });
    });
    out.push({ id: "theme:light", title: "Theme: Cream (light)", group: "Preferences", icon: "sun", run: function () { setTheme("light"); } });
    out.push({ id: "theme:dark", title: "Theme: Deep Water (dark)", group: "Preferences", icon: "moon", run: function () { setTheme("dark"); } });
    out.push({ id: "theme:system", title: "Theme: Match system", group: "Preferences", icon: "monitor", run: function () { setTheme("system"); } });
    return out;
  }

  function markCurrentNav() {
    const here = location.pathname + location.hash;
    let best = null, bestLen = -1;
    document.querySelectorAll(".nav .nav-item[href]").forEach(function (a) {
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin) return;
      const key = u.pathname + u.hash;
      const matches = here === key || (u.hash === "" && location.pathname === u.pathname) || (location.hash === "" && u.pathname === location.pathname && a.hasAttribute("data-default"));
      if (matches && key.length > bestLen) { best = a; bestLen = key.length; }
      a.removeAttribute("aria-current");
    });
    if (best) best.setAttribute("aria-current", "page");
  }

  async function pollServices() {
    const host = document.getElementById("svc-list");
    if (!host) return;
    try {
      const d = await api("/monitor/services");
      host.innerHTML = Object.keys(d).map(function (k) {
        const s = d[k], tone = s.status === "up" ? "ok" : s.status === "degraded" ? "warn" : "down";
        const port = (String(s.url || "").match(/:(\d+)/) || [])[1] || "";
        return '<div class="svc" title="' + esc(k + " — " + s.status + (s.error ? " (" + s.error + ")" : "")) + '"><span class="dot ' + tone + '"></span><span>' + esc(s.label || k) + '</span><span class="port">' + esc(port) + "</span></div>";
      }).join("");
    } catch (e) {
      host.innerHTML = '<div class="svc"><span class="dot down"></span><span>Monitoring offline</span></div>';
    }
  }

  function initShell() {
    hydrateIcons();
    applyTheme();
    document.querySelectorAll(".theme-switch button").forEach(function (b) { b.addEventListener("click", function () { setTheme(b.dataset.theme); }); });
    const menuBtn = document.querySelector(".menu-btn");
    if (menuBtn) menuBtn.addEventListener("click", function () { document.body.classList.toggle("nav-open"); });
    document.addEventListener("click", function (e) {
      if (document.body.classList.contains("nav-open") && !e.target.closest(".sidebar") && !e.target.closest(".menu-btn")) document.body.classList.remove("nav-open");
    });
    document.querySelectorAll(".nav .nav-item").forEach(function (a) { a.addEventListener("click", function () { document.body.classList.remove("nav-open"); }); });
    const st = document.querySelector(".search-trigger");
    if (st) st.addEventListener("click", openPalette);
    addCommands(navCommands());
    document.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); if (cmdk) cmdk.close(); else openPalette(); }
      else if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || "") && !document.querySelector("dialog[open]")) {
        const s = document.querySelector("[data-slash-focus]:not([hidden])");
        if (s && s.offsetParent !== null) { e.preventDefault(); s.focus(); s.select && s.select(); }
      }
    });
    markCurrentNav();
    window.addEventListener("hashchange", markCurrentNav);
    pollServices();
    setInterval(pollServices, 30000);
    document.querySelectorAll(".codeblock").forEach(addCopyButton);
  }

  function addCopyButton(block) {
    if (block.querySelector(".copy")) return;
    const b = document.createElement("button");
    b.className = "btn btn-sm btn-icon copy"; b.type = "button"; b.setAttribute("aria-label", "Copy"); b.innerHTML = icon("copy");
    b.addEventListener("click", function () { copy(block.textContent.trim(), "Snippet copied"); });
    block.appendChild(b);
  }

  /* ── Chart.js helpers ─────────────────────────────────────────────────── */
  function chartColors() {
    return {
      text: cssVar("--muted"), grid: cssVar("--chart-grid"), surface: cssVar("--surface"),
      primary: cssVar("--primary"), accent: cssVar("--accent"), ok: cssVar("--ok"), warn: cssVar("--warn"),
      danger: cssVar("--danger"), info: cssVar("--info"), slate: "#4a6274", sand: "#c9a27a",
      series: [cssVar("--primary"), cssVar("--accent"), cssVar("--ok"), cssVar("--warn"), cssVar("--danger"), "#8a7a9b", "#c9a27a", "#4a6274"],
    };
  }
  function alpha(hex, a) {
    hex = (hex || "").trim();
    if (hex.indexOf("rgb") === 0) return hex.replace(/rgba?\(([^)]+)\)/, function (_, v) { const p = v.split(",").slice(0, 3); return "rgba(" + p.join(",") + "," + a + ")"; });
    const h = hex.replace("#", ""); if (h.length !== 6) return hex;
    return "rgba(" + parseInt(h.slice(0, 2), 16) + "," + parseInt(h.slice(2, 4), 16) + "," + parseInt(h.slice(4, 6), 16) + "," + a + ")";
  }
  function sparkline(values, color) {
    values = (values || []).slice(-30);
    if (values.length < 2) return "";
    const max = Math.max.apply(null, values.concat([1])), w = 84, h = 30, step = w / (values.length - 1);
    const pts = values.map(function (v, i) { return (i * step).toFixed(1) + "," + (h - 2 - (v / max) * (h - 4)).toFixed(1); });
    return '<svg class="kpi-spark" viewBox="0 0 84 30" preserveAspectRatio="none"><polyline points="0,30 ' + pts.join(" ") + ' 84,30" fill="' + alpha(color, .12) + '" stroke="none"/><polyline points="' + pts.join(" ") + '" fill="none" stroke="' + color + '" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>';
  }

  window.MZ = {
    icon: icon, hydrateIcons: hydrateIcons, esc: esc, fmtNum: fmtNum, plural: plural, relTime: relTime, scoreTone: scoreTone,
    debounce: debounce, cssVar: cssVar, store: store, setTheme: setTheme, theme: resolvedTheme,
    toast: toast, confirm: confirmDialog, drawer: drawer, api: api, download: download, copy: copy,
    commands: { add: addCommands, open: openPalette }, chartColors: chartColors, alpha: alpha, sparkline: sparkline,
    addCopyButton: addCopyButton, markCurrentNav: markCurrentNav,
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initShell); else initShell();
})();

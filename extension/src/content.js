// claude-usage-bar — barra de uso bajo la caja de texto de claude.ai
"use strict";

(() => {
  if (window.__cubLoaded) return;
  window.__cubLoaded = true;

  const USAGE_TTL = 60 * 1000;     // como mucho una consulta de uso por minuto
  const CONTEXT_TTL = 60 * 1000;
  const CONTEXT_TOKENS = 200000;   // ventana de contexto supuesta para la estimación
  const doFetch = (globalThis.content && globalThis.content.fetch) ? globalThis.content.fetch.bind(globalThis.content) : fetch;

  const state = { cfg: null, usage: null, usageAt: 0, ctx: null, ctxFor: null, ctxAt: 0, org: null, loggedOut: false, panelOpen: false };

  // ---------- Datos ----------
  async function getJSON(path) {
    const r = await doFetch(path, { credentials: "include", headers: { "Content-Type": "application/json" } });
    if (r.status === 401 || r.status === 403) { state.loggedOut = true; throw new Error("auth"); }
    if (!r.ok) throw new Error(String(r.status));
    state.loggedOut = false;
    return r.json();
  }

  async function getOrg() {
    if (state.org) return state.org;
    const m = document.cookie.match(/(?:^|;\s*)lastActiveOrg=([0-9a-f-]{36})/i);
    if (m) return (state.org = m[1]);
    const orgs = await getJSON("/api/organizations");
    const list = Array.isArray(orgs) ? orgs : [];
    const chat = list.find((o) => (o.capabilities || []).includes("chat")) || list[0];
    if (!chat || !chat.uuid) throw new Error("no-org");
    return (state.org = chat.uuid);
  }

  async function refreshUsage(force) {
    if (!force && Date.now() - state.usageAt < USAGE_TTL) return;
    state.usageAt = Date.now();
    try {
      const org = await getOrg();
      state.usage = await getJSON(`/api/organizations/${org}/usage`);
      checkNotifications();
    } catch (_) { /* se mantiene el último dato */ }
    render();
  }

  function chatId() {
    const m = location.pathname.match(/\/chat\/([0-9a-f-]{36})/i);
    return m ? m[1] : null;
  }

  function textLength(v) {
    if (v == null) return 0;
    if (typeof v === "string") return v.length;
    if (Array.isArray(v)) return v.reduce((a, x) => a + textLength(x), 0);
    if (typeof v === "object") {
      let n = 0;
      for (const k of ["text", "thinking", "input", "content", "extracted_content"]) n += textLength(v[k]);
      for (const k of ["attachments", "files"]) n += textLength(v[k]);
      return n;
    }
    return 0;
  }

  async function refreshContext(force) {
    const id = chatId();
    if (!id) { state.ctx = null; state.ctxFor = null; render(); return; }
    if (!force && id === state.ctxFor && Date.now() - state.ctxAt < CONTEXT_TTL) return;
    state.ctxAt = Date.now();
    try {
      const org = await getOrg();
      const conv = await getJSON(`/api/organizations/${org}/chat_conversations/${id}?tree=True&rendering_mode=messages&render_all_tools=true`);
      const msgs = conv.chat_messages || [];
      const chars = msgs.reduce((a, m) => a + textLength(m.content) + textLength(m.text) + textLength(m.attachments) + textLength(m.files), 0);
      state.ctx = Math.min(100, Math.round((chars / 4) / CONTEXT_TOKENS * 100));
      state.ctxFor = id;
    } catch (_) { /* sin estimación */ }
    render();
  }

  // ---------- Avisos ----------
  async function checkNotifications() {
    const cfg = state.cfg, u = state.usage;
    if (!cfg || !u) return;
    const t = cubT(cfg);
    let seen = {};
    try { seen = (await CUB_API.storage.local.get("cubSeen")).cubSeen || {}; } catch (_) {}
    let changed = false;

    const s = u.five_hour && u.five_hour.utilization;
    if (cfg.notifyAlert && s != null && cubClamp(s) >= cfg.alertPct) {
      const key = `${u.five_hour.resets_at}|${cfg.alertPct}`;
      if (seen.alert !== key) {
        const mins = cubMinsUntil(u.five_hour.resets_at);
        notify(t.nAlertT.replace("{p}", cubClamp(s)), mins ? t.nAlertB.replace("{r}", cubDur(mins, t)) : "");
        seen.alert = key; changed = true;
      }
    }

    const p = cubPeakInfo(cfg);
    if (cfg.notifyPeak && p.in) {
      const day = new Date().toDateString();
      if (seen.peak !== day) {
        const end = cubPeakLocalRange(cfg).split("–")[1];
        notify(t.nPeakT, t.nPeakB.replace("{h}", end));
        seen.peak = day; changed = true;
      }
    }
    if (changed) { try { await CUB_API.storage.local.set({ cubSeen: seen }); } catch (_) {} }
  }

  function notify(title, message) {
    try { CUB_API.runtime.sendMessage({ type: "cub-notify", title, message }); } catch (_) {}
  }

  // ---------- Barra ----------
  const CSS = `
:host{all:initial;display:block}
.wrap{font:12px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--cub-fg,inherit);margin:6px 4px 2px}
.bar{display:flex;flex-wrap:wrap;align-items:center;gap:4px 16px;opacity:.92}
.it{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.lb{opacity:.7}
.val{color:#378ADD;font-variant-numeric:tabular-nums}
.g{color:#1D9E75}.y{color:#D08A1E}.r{color:#E24B4A}
.track{position:relative;width:96px;height:6px;border-radius:3px;background:rgba(128,128,128,.3);display:inline-block}
.fill{position:absolute;left:0;top:0;bottom:0;border-radius:3px}
.mk{position:absolute;top:-5px;width:2px;height:12px;background:#E24B4A;border-radius:1px}
.mk::before{content:"";position:absolute;top:-6px;left:-4px;border:5px solid transparent;border-top:6px solid #E24B4A}
.pk0{font-size:12px}.pk1{font-size:13px;font-weight:700}.pk2{font-size:15px;font-weight:800;letter-spacing:.02em}
.gear{margin-left:auto;background:none;border:none;color:inherit;opacity:.65;cursor:pointer;padding:2px;display:inline-flex}
.gear:hover{opacity:1}
.pop{margin-top:8px;border:1px solid rgba(128,128,128,.35);border-radius:12px;background:var(--cub-bg,#fff)}
.muted{opacity:.6}
` + CUB_PANEL_CSS;

  let host = null, shadow = null;

  function findComposer() {
    const ed = document.querySelector('div.ProseMirror[contenteditable="true"], [contenteditable="true"][role="textbox"], fieldset [contenteditable="true"], textarea[data-testid*="chat" i]');
    if (!ed) return null;
    let el = ed;
    for (let i = 0; i < 12 && el.parentElement; i++) {
      el = el.parentElement;
      if (el.tagName === "FIELDSET") return el;
      const r = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
      if (r >= 12 && el.querySelector("button") && el.offsetWidth >= ed.offsetWidth) return el;
    }
    return null;
  }

  function themeColors() {
    // Toma el color del texto y del fondo de la página para encajar en modo claro y oscuro
    const body = getComputedStyle(document.body);
    let bg = body.backgroundColor;
    if (!bg || bg === "rgba(0, 0, 0, 0)" || bg === "transparent") bg = getComputedStyle(document.documentElement).backgroundColor;
    if (!bg || bg === "rgba(0, 0, 0, 0)") bg = matchMedia("(prefers-color-scheme: dark)").matches ? "#1f1e1d" : "#ffffff";
    return { fg: body.color, bg };
  }

  function mount() {
    const composer = findComposer();
    if (!composer) { if (host && host.isConnected) host.remove(); return; }
    if (host && host.isConnected && host.previousElementSibling === composer) return;
    if (!host) {
      host = document.createElement("div");
      host.id = "claude-usage-bar";
      shadow = host.attachShadow({ mode: "open" });
    }
    composer.insertAdjacentElement("afterend", host);
    render();
  }

  function colorClass(p) { return p >= state.cfg.alertPct ? "r" : p >= 50 ? "y" : "g"; }
  function colorHex(p) { return p >= state.cfg.alertPct ? "#E24B4A" : p >= 50 ? "#D08A1E" : "#1D9E75"; }
  function track(p, mark) {
    return `<span class="track"><span class="fill" style="width:${p}%;background:${colorHex(p)}"></span>${mark != null ? `<span class="mk" style="left:calc(${mark}% - 1px)"></span>` : ""}</span>`;
  }

  function render() {
    if (!shadow || !state.cfg) return;
    const cfg = state.cfg, t = cubT(cfg), u = state.usage || {};
    const { fg, bg } = themeColors();
    const ses = u.five_hour && u.five_hour.utilization != null ? cubClamp(u.five_hour.utilization) : null;
    const wk = u.seven_day && u.seven_day.utilization != null ? cubClamp(u.seven_day.utilization) : null;
    const parts = [];

    if (state.loggedOut) parts.push(`<span class="it muted">${t.login}</span>`);

    if (cfg.show.peak) {
      const p = cubPeakInfo(cfg);
      if (!p.in) parts.push(`<span class="it"><span class="g pk0">○ ${t.peak}</span><span class="lb">${t.starts} ${cubDur(p.mins, t)}</span></span>`);
      else if ((ses || 0) >= cfg.alertPct) parts.push(`<span class="it"><span class="r pk2">▲ ${t.PK}</span><span class="lb">${t.ends} ${cubDur(p.mins, t)}</span></span>`);
      else parts.push(`<span class="it"><span class="y pk1">● ${t.peak}</span><span class="lb">${t.ends} ${cubDur(p.mins, t)}</span></span>`);
    }
    if (cfg.show.session && ses != null) {
      const mins = cubMinsUntil(u.five_hour.resets_at);
      const mark = cfg.show.mark && wk != null ? wk : null;
      parts.push(`<span class="it"><span class="lb">${t.session}:</span><span class="${colorClass(ses)}">${ses}%</span>${track(ses, mark)}${mark != null && !cfg.show.weekly ? `<span class="r">${wk}%</span>` : ""}</span>`);
      if (mins) parts.push(`<span class="it"><span class="lb">${t.resets}:</span><span class="val">${cubDur(mins, t)}</span></span>`);
    }
    if (cfg.show.weekly && wk != null) {
      const mins = cubMinsUntil(u.seven_day.resets_at);
      parts.push(`<span class="it"><span class="lb">${t.weekly}:</span><span class="${colorClass(wk)}">${wk}%</span>${mins ? `<span class="lb">${cubDur(mins, t)}</span>` : ""}</span>`);
    }
    const ex = u.extra_usage;
    if (cfg.show.extra && ex && ex.is_enabled && ex.utilization != null) {
      const x = cubClamp(ex.utilization);
      parts.push(`<span class="it"><span class="lb">${t.extra}:</span><span class="${colorClass(x)}">${x}%</span></span>`);
    }
    if (cfg.show.context && state.ctx != null) {
      parts.push(`<span class="it" title="${t.approx}"><span class="lb">${t.context}:</span><span class="val">~${state.ctx}%</span></span>`);
    }

    ensureSkeleton(fg, bg);
    shadow.querySelector(".bar").innerHTML = parts.join("") +
      `<button class="gear" aria-label="${t.settings}" title="${t.settings}" aria-expanded="${state.panelOpen}">${CUB_GEAR_SVG}</button>`;
    shadow.querySelector(".gear").addEventListener("click", togglePanel);
  }

  function ensureSkeleton(fg, bg) {
    if (!shadow.querySelector(".wrap")) {
      shadow.innerHTML = `<style>${CSS}</style><div class="wrap"><div class="bar"></div><div class="pop" hidden></div></div>`;
    }
    const w = shadow.querySelector(".wrap");
    w.style.setProperty("--cub-fg", fg);
    w.style.setProperty("--cub-bg", bg);
  }

  function togglePanel() {
    state.panelOpen = !state.panelOpen;
    const pop = shadow.querySelector(".pop");
    pop.hidden = !state.panelOpen;
    if (state.panelOpen) {
      cubRenderPanel(pop, state.cfg, (c) => { state.cfg = c; cubSaveSettings(c); render(); }, togglePanel);
    } else {
      pop.innerHTML = "";
    }
    render();
  }

  // ---------- Arranque ----------
  async function start() {
    state.cfg = await cubLoadSettings();
    try {
      CUB_API.storage.onChanged.addListener((ch, area) => {
        if (area === "sync" && ch.cub && !state.panelOpen) { state.cfg = cubMerge(CUB_DEFAULTS, ch.cub.newValue); render(); }
      });
    } catch (_) {}

    let lastPath = location.pathname;
    let pending = null;
    new MutationObserver(() => {
      if (pending) return;
      pending = setTimeout(() => {   // claude.ai cambia mucho el DOM mientras escribe: se comprueba como mucho 3 veces por segundo
        pending = null;
        if (!host || !host.isConnected || host.previousElementSibling !== findComposer()) mount();
        if (location.pathname !== lastPath) { lastPath = location.pathname; refreshContext(true); }
      }, 300);
    }).observe(document.body, { childList: true, subtree: true });

    mount();
    refreshUsage(true);
    refreshContext(true);
    setInterval(() => {
      if (document.visibilityState !== "visible") return;
      refreshUsage(false);
      refreshContext(false);
      render(); // actualiza cuentas atrás y franja pico
    }, 30 * 1000);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") refreshUsage(false); });
  }

  start();
})();

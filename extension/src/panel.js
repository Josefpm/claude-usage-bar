// claude-usage-bar — panel de configuración (se usa en la página y en la ventana del icono)
"use strict";

const CUB_PANEL_CSS = `
.cub-panel{font:13px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;color:inherit;padding:12px 14px;min-width:260px}
.cub-head{display:flex;align-items:center;gap:8px;margin-bottom:8px;font-weight:600;font-size:14px}
.cub-head button{margin-left:auto}
.cub-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:0 24px}
.cub-sec{font-size:11px;font-weight:600;opacity:.65;margin:10px 0 4px;text-transform:none}
.cub-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:4px 0}
.cub-sw{width:34px;height:20px;border-radius:10px;background:rgba(128,128,128,.45);position:relative;cursor:pointer;flex:none;border:none;padding:0}
.cub-sw::after{content:"";position:absolute;top:3px;left:3px;width:14px;height:14px;border-radius:50%;background:#fff;transition:left .15s}
.cub-sw[aria-checked="true"]{background:#378ADD}
.cub-sw[aria-checked="true"]::after{left:17px}
.cub-panel select,.cub-panel input{font:inherit;color:inherit;background:rgba(128,128,128,.12);border:1px solid rgba(128,128,128,.35);border-radius:6px;padding:3px 6px}
.cub-panel select{width:100%}
.cub-x{background:none;border:none;color:inherit;cursor:pointer;font-size:16px;opacity:.7;padding:2px 6px}
.cub-x:hover{opacity:1}
.cub-mono{font-family:ui-monospace,Menlo,monospace;font-size:12px}
`;

const CUB_GEAR_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.3 4.3c.4-1.8 3-1.8 3.4 0a1.7 1.7 0 0 0 2.6 1.1c1.5-.9 3.3.8 2.4 2.4a1.7 1.7 0 0 0 1 2.5c1.8.4 1.8 3 0 3.4a1.7 1.7 0 0 0-1 2.6c.9 1.5-.9 3.3-2.4 2.4a1.7 1.7 0 0 0-2.6 1c-.4 1.8-3 1.8-3.4 0a1.7 1.7 0 0 0-2.5-1c-1.6.9-3.3-.9-2.4-2.4a1.7 1.7 0 0 0-1.1-2.6c-1.8-.4-1.8-3 0-3.4a1.7 1.7 0 0 0 1.1-2.5c-.9-1.6.8-3.3 2.4-2.4 1 .6 2.3.1 2.5-1.1z"/><circle cx="12" cy="12" r="3"/></svg>';

// Dibuja el panel dentro de `root`. `onChange(cfg)` se llama al cambiar algo; `onClose` es opcional.
function cubRenderPanel(root, cfg, onChange, onClose) {
  const t = cubT(cfg);
  const sw = (on, key, label) =>
    `<div class="cub-row"><span>${label}</span><button class="cub-sw" role="switch" aria-checked="${on ? "true" : "false"}" data-key="${key}" aria-label="${label}"></button></div>`;
  const langOpts = [`<option value="auto">${t.auto}</option>`]
    .concat(Object.entries(CUB_LANG_NAMES).map(([k, v]) => `<option value="${k}">${v}</option>`)).join("");

  root.innerHTML = `
    <div class="cub-panel">
      <div class="cub-head">${CUB_GEAR_SVG}<span>${t.settings}</span>${onClose ? `<button class="cub-x" data-act="close" aria-label="${t.close}">✕</button>` : ""}</div>
      <div class="cub-grid">
        <div>
          <div class="cub-sec">${t.showIn}</div>
          ${sw(cfg.show.peak, "show.peak", t.peak.charAt(0).toUpperCase() + t.peak.slice(1))}
          ${sw(cfg.show.session, "show.session", t.session)}
          ${sw(cfg.show.mark, "show.mark", t.mark)}
          ${sw(cfg.show.weekly, "show.weekly", t.weekly)}
          ${sw(cfg.show.extra, "show.extra", t.extra)}
          ${sw(cfg.show.context, "show.context", `${t.context} (${t.approx})`)}
        </div>
        <div>
          <div class="cub-sec">${t.lang}</div>
          <select data-key="locale">${langOpts}</select>
          <div class="cub-sec">${t.alerts}</div>
          <div class="cub-row"><span>${t.alertAt}</span><span><input type="number" min="10" max="100" step="5" data-key="alertPct" style="width:56px"> %</span></div>
          ${sw(cfg.notifyAlert, "notifyAlert", t.notifyAlert)}
          ${sw(cfg.notifyPeak, "notifyPeak", t.notifyPeak)}
          <div class="cub-row"><span>${t.window}</span><span class="cub-mono">${cubPeakLocalRange(cfg)}</span></div>
        </div>
      </div>
    </div>`;

  root.querySelector('select[data-key="locale"]').value = cfg.locale;
  root.querySelector('input[data-key="alertPct"]').value = cfg.alertPct;

  const set = (key, value) => {
    const parts = key.split(".");
    if (parts.length === 2) cfg[parts[0]][parts[1]] = value; else cfg[key] = value;
    onChange(cfg);
  };

  root.querySelectorAll(".cub-sw").forEach((b) => {
    b.addEventListener("click", () => {
      const on = b.getAttribute("aria-checked") !== "true";
      b.setAttribute("aria-checked", on ? "true" : "false");
      set(b.dataset.key, on);
    });
  });
  root.querySelector('select[data-key="locale"]').addEventListener("change", (e) => {
    set("locale", e.target.value);
    cubRenderPanel(root, cfg, onChange, onClose); // redibuja en el idioma nuevo
  });
  root.querySelector('input[data-key="alertPct"]').addEventListener("change", (e) => {
    const v = Math.min(100, Math.max(10, Math.round(Number(e.target.value) || 80)));
    e.target.value = v;
    set("alertPct", v);
  });
  const x = root.querySelector('[data-act="close"]');
  if (x) x.addEventListener("click", onClose);
}

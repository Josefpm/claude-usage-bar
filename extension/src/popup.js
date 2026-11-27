// claude-usage-bar — ventana del icono de la extensión: el mismo panel de configuración
"use strict";
(async () => {
  const root = document.getElementById("root");
  const style = document.createElement("style");
  style.textContent = CUB_PANEL_CSS;
  document.head.appendChild(style);
  const cfg = await cubLoadSettings();
  document.documentElement.lang = cubLocale(cfg);
  cubRenderPanel(root, cfg, (c) => cubSaveSettings(c));
})();

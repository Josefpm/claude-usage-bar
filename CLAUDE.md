# claude-usage-bar

Dos piezas que comparten diseño, textos y reglas:

- Plugin de Claude Code (raíz): `.claude-plugin/`, `scripts/statusline.sh` (bash + una sola llamada a jq), `commands/configurar.md`, `commands/setup.md` (alias) y `skills/configurar/`.
- Extensión de navegador (`extension/`): Manifest V3 único para Chrome y Firefox. `src/core.js` (idiomas, ajustes, franja pico), `src/panel.js` (panel), `src/content.js` (barra en claude.ai), `src/background.js` (avisos).

Reglas comunes: verde < 50 %, ámbar hasta el umbral, rojo desde el umbral (80 % por defecto). Pico: lunes a viernes, 5:00–11:00 hora del Pacífico con horario de verano de EE. UU.; "PICO" en rojo si además la sesión supera el umbral.

Al añadir un texto, añádelo en los 7 idiomas (es, en, it, pt, fr, de, ru) en `scripts/statusline.sh` y en `extension/src/core.js`.

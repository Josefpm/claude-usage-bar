---
name: configurar
description: Configura o cambia la barra de uso de claude-usage-bar en la línea de estado de Claude Code (idioma, qué mostrar, umbral de aviso, franja pico). Úsala cuando el usuario quiera instalar, configurar o cambiar esa línea de estado.
allowed-tools: [Read, Write, Edit, Bash, AskUserQuestion]
---

# Configurar claude-usage-bar

Configura la línea de estado de Claude Code para que muestre el uso del plan. Habla con el usuario en su idioma (si escribe en español, en español).

Archivo de configuración: `~/.claude/plugins/claude-usage-bar-cache/config.json` (si existe `$CLAUDE_CONFIG_DIR`, usa esa carpeta en lugar de `~/.claude`).

## Paso 1: comprobar requisitos

Comprueba con Bash que existen `jq` y `curl`. Si falta `jq`, dile cómo instalarlo y para aquí:
- macOS: `brew install jq`
- Debian/Ubuntu: `sudo apt install jq`
- Windows: `winget install jqlang.jq` (Claude Code usa Git Bash, donde también funciona el script)

## Paso 2: preguntar las preferencias

Si ya existe `config.json`, léelo y úsalo como valores actuales: pregunta solo qué quiere cambiar.

Pregunta con AskUserQuestion (de una vez, varias preguntas):

1. **Idioma** (`locale`): Automático (idioma del sistema), Español (`es`), English (`en`), Italiano (`it`), Português (`pt`), Français (`fr`), Deutsch (`de`), Русский (`ru`). Si hay demasiadas opciones para una pregunta, ofrece Automático, Español e English y deja que escriba otro con "Otro".
2. **Qué mostrar** (selección múltiple, todo activado por defecto), claves de `show`:
   - `model`: modelo
   - `peak`: franja pico (lunes a viernes, 5:00–11:00 hora del Pacífico; en España, 14:00–20:00)
   - `session`: sesión de 5 h
   - `mark`: marca roja con el % semanal dentro de la barra de sesión
   - `weekly`: semanal
   - `extra`: uso adicional (solo aparece si lo tienes activado en tu cuenta)
   - `context`: contexto de la conversación
   - `cost`: coste de la conversación
3. **Umbral de aviso** (`alert_pct`): a partir de qué % la barra se pone roja y "pico" pasa a "PICO" (por defecto 80).
4. **Estilo**: barras de progreso (`bars`), cuenta atrás de reinicio (`countdown`) y modo de caracteres simples (`ascii`, para la consola antigua de Windows).

## Paso 3: guardar la configuración

Crea la carpeta si no existe y escribe `config.json` con este formato (conserva las claves que el usuario no haya cambiado):

```json
{
  "locale": "es",
  "show": {"model": true, "peak": true, "session": true, "mark": true, "weekly": true, "extra": true, "context": true, "cost": true},
  "alert_pct": 80,
  "bars": true,
  "countdown": true,
  "ascii": false,
  "bar_width": 20,
  "peak_window": {"start": 5, "end": 11}
}
```

`peak_window` está en horas del Pacífico; cámbialo solo si el usuario lo pide.

## Paso 4: lanzador estable

Escribe `~/.claude/plugins/claude-usage-bar-cache/launcher.sh` (así la línea sigue funcionando cuando el plugin se actualice):

```bash
#!/usr/bin/env bash
set -uo pipefail
CLAUDE_DIR="${CLAUDE_CONFIG_DIR:-$HOME/.claude}"
PLUGINS_FILE="${CLAUDE_DIR}/plugins/installed_plugins.json"
[[ -f "$PLUGINS_FILE" ]] || exit 0
INSTALL_PATH=$(jq -r '.plugins | to_entries[] | select(.key | startswith("claude-usage-bar@")) | .value[0].installPath' "$PLUGINS_FILE" 2>/dev/null | head -n1)
[[ -n "$INSTALL_PATH" ]] || exit 0
SCRIPT="${INSTALL_PATH}/scripts/statusline.sh"
[[ -f "$SCRIPT" ]] && exec bash "$SCRIPT"
```

Ejecuta `chmod +x` sobre el lanzador y sobre `scripts/statusline.sh` del plugin instalado.

## Paso 5: activar la línea de estado

Lee `~/.claude/settings.json` (créalo si no existe), conserva todo lo demás y añade o cambia solo `statusLine`, con la ruta absoluta real del lanzador (sustituye `~` por el valor de `$HOME`):

```json
{
  "statusLine": {
    "type": "command",
    "command": "/ruta/absoluta/.claude/plugins/claude-usage-bar-cache/launcher.sh"
  }
}
```

Si ya había otra `statusLine`, avisa al usuario de que la vas a sustituir antes de hacerlo.

## Paso 6: confirmar

Dile al usuario, en pocas líneas:
- Que ya está y que la línea aparece en el siguiente mensaje (si no, que reinicie Claude Code).
- Colores: verde < 50 %, ámbar 50 % hasta el umbral, rojo desde el umbral.
- "pico" en verde = fuera de la franja; en ámbar y negrita = dentro; "PICO" en rojo = dentro y con la sesión por encima del umbral.
- Que no gasta tokens: consulta tu uso a la API de Anthropic como mucho una vez por minuto.
- Que puede volver a ejecutar `/configurar` cuando quiera cambiar algo.

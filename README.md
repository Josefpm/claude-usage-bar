# claude-usage-bar

Mira cuánto te queda de Claude sin salir de lo que estás haciendo. Funciona en **dos sitios**:

- **En la terminal**: un plugin de Claude Code que pone tu uso en la línea de estado.
- **En el navegador**: una extensión para Chrome y Firefox que pone una barra debajo de la caja de texto de claude.ai.

No gasta tokens: solo consulta tus datos de uso a Anthropic, como mucho una vez por minuto.

**Idiomas:** español, English, italiano, português, français, Deutsch y русский. Por defecto usa el idioma de tu sistema o navegador.

> 🇬🇧 *English summary at the end.*

## Qué muestra

```
Opus 5.5 │ ● pico acaba en 2h 15m │ sesión ━━━━━━━━━━━━━━━━┃─── 85% se restablece en 1h 39m │ semanal ━━━━━━━━──────────── 42% 5d 21h │ contexto ━━────────────────── 10% │ coste 0,42 $
```

| Elemento | Qué es |
|---|---|
| **Sesión** | Uso del límite de 5 horas y cuánto falta para que se restablezca |
| **Marca roja `┃`** | Dentro de la barra de sesión, dónde va tu uso **semanal**. Así ves de un vistazo si la sesión va por delante de la semana |
| **Semanal** | Uso del límite de 7 días y cuánto falta para reiniciarse |
| **Pico** | Franja de más demanda: de lunes a viernes, de 5:00 a 11:00 hora del Pacífico (14:00–20:00 en España). En esa franja la sesión se gasta más rápido |
| **Uso adicional** | % de tu límite de gasto extra, si lo tienes activado |
| **Contexto** | Cuánto de la ventana de contexto llevas en la conversación (en el navegador es una estimación) |
| **Coste** | Coste de la conversación (solo en la terminal) |

**Colores:** verde por debajo del 50 %, ámbar desde el 50 % hasta tu umbral y rojo desde el umbral (80 % por defecto).

**Pico, en tres niveles:**

| Nivel | Cuándo | Cómo se ve |
|---|---|---|
| Normal | Fuera de la franja | `○ pico` en verde |
| Medio | Dentro de la franja | `● pico` en ámbar y negrita |
| Máximo | Dentro de la franja y con la sesión por encima de tu umbral | `▲ PICO` en rojo y mayúsculas (en el navegador, además, más grande) |

> La franja pico es la que anunció Anthropic en marzo de 2026. La barra solo mira el reloj: no puede saber si Anthropic la sigue aplicando ni si la cambia. Puedes ajustarla o desactivarla.

## Plugin para la terminal (Claude Code)

### Instalación

En Claude Code:

```
/plugin marketplace add Josefpm/claude-usage-bar
/plugin install claude-usage-bar
/configurar
```

`/configurar` (o `/setup`) te pregunta el idioma, qué quieres ver y el umbral de aviso, y activa la línea de estado. Puedes volver a ejecutarlo cuando quieras cambiar algo.

### Requisitos

- `jq` y `curl`
  - macOS: `brew install jq`
  - Debian/Ubuntu: `sudo apt install jq`
  - Windows: `winget install jqlang.jq`
- Una suscripción Pro o Max con sesión iniciada en Claude Code

### Sistemas

- **macOS y Linux:** sí.
- **Windows:** con Git Bash (lo que usa Claude Code) o WSL. Si la consola no muestra bien `━ ┃ ●`, activa el modo `ascii` en `/configurar`.

### Configuración a mano

`~/.claude/plugins/claude-usage-bar-cache/config.json`:

```json
{
  "locale": "auto",
  "show": {"model": true, "peak": true, "session": true, "mark": true, "weekly": true, "extra": true, "context": true, "cost": true},
  "alert_pct": 80,
  "bars": true,
  "countdown": true,
  "ascii": false,
  "bar_width": 20,
  "peak_window": {"start": 5, "end": 11}
}
```

`locale`: `auto`, `es`, `en`, `it`, `pt`, `fr`, `de` o `ru`. `peak_window` va en horas del Pacífico.

### Cómo funciona

1. Claude Code le pasa al script el modelo, el contexto y el coste.
2. El script lee tu token de Claude Code (Llavero en macOS, `~/.claude/.credentials.json` en Linux y Windows) y consulta `api.anthropic.com/api/oauth/usage`.
3. Guarda la respuesta 60 segundos. Cuando caduca, pinta la línea al momento con el último dato y actualiza en segundo plano. Si la API pone límite, espera 2 minutos.
4. Todo el formato se hace con una sola llamada a `jq` (unos 35 ms).

## Extensión para el navegador (Chrome y Firefox)

La extensión está en la carpeta [`extension/`](extension/). Es el mismo código para los dos navegadores (y para Edge, Brave y otros basados en Chrome).

### Instalación en Chrome (o Edge, Brave…)

1. Descarga este repositorio (**Code → Download ZIP**) y descomprímelo.
2. Abre `chrome://extensions` y activa el **Modo de desarrollador** (arriba a la derecha).
3. Pulsa **Cargar descomprimida** y elige la carpeta `extension`.
4. Abre o recarga claude.ai.

### Instalación en Firefox

- **Para probar:** abre `about:debugging#/runtime/this-firefox`, pulsa **Cargar complemento temporal…** y elige `extension/manifest.json`. Se quita al cerrar Firefox.
- **Para dejarla instalada:** Firefox exige que esté firmada por Mozilla. La firma es gratuita en [addons.mozilla.org](https://addons.mozilla.org/developers/).

Necesita Firefox 121 o posterior.

### Uso

- La barra aparece debajo de la caja de texto. El **engranaje ⚙** abre la configuración.
- El icono de la extensión abre la misma configuración.
- **Avisos:** te avisa al llegar a tu umbral (una vez por sesión) y, si lo activas, al empezar la franja pico (una vez al día).

### De dónde salen los datos

La extensión consulta tu uso con la misma petición que usa la web de claude.ai, con tu sesión ya iniciada. No pide ni guarda contraseñas ni claves, y no envía nada a ningún otro sitio.

- **Sesión, semanal y cuenta atrás:** exactos.
- **Contexto:** estimación (caracteres de la conversación ÷ 4 sobre 200 000 tokens).
- Esa petición de claude.ai no está documentada: si Anthropic la cambia, la extensión puede dejar de mostrar datos hasta que se actualice.

### Permisos

| Permiso | Para qué |
|---|---|
| `https://claude.ai/*` | Poner la barra y leer tu uso |
| `storage` | Guardar tu configuración |
| `notifications` | Los avisos |

## Privacidad

Ninguna de las dos piezas manda datos a terceros. Solo hablan con Anthropic (`api.anthropic.com` o `claude.ai`) para leer tu propio uso.

## Créditos

Basado en [claude-tokens-plugin](https://github.com/jointime1/claude-tokens-plugin) de Alexander Starodubtsev (MIT). Gracias.

Licencia MIT: consulta [LICENSE](LICENSE).

---

## English summary

**claude-usage-bar** shows your Claude plan usage (5-hour session with a red weekly marker, weekly limit, peak hours, extra usage, context and cost) in two places:

- **Claude Code status line** (plugin): `/plugin marketplace add Josefpm/claude-usage-bar`, `/plugin install claude-usage-bar`, then `/setup` (or `/configurar`). Needs `jq` and `curl`. Works on macOS, Linux and Windows (Git Bash or WSL).
- **Browser extension** for Chrome and Firefox (`extension/` folder): a bar under the claude.ai message box with a ⚙ settings panel and browser notifications. Load it unpacked in Chrome, or as a temporary add-on in Firefox.

7 languages (es, en, it, pt, fr, de, ru). No LLM tokens used. Based on claude-tokens-plugin by Alexander Starodubtsev (MIT).

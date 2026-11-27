#!/usr/bin/env bash
# claude-usage-bar — línea de estado para Claude Code
# Muestra: modelo, franja pico, sesión (5 h) con marca semanal, semanal,
# uso adicional, contexto y coste. 7 idiomas. Sin gastar tokens.
# Basado en claude-tokens-plugin (MIT) de aleksandrstarodubcev.
#
# Funciona en macOS, Linux y Windows (Git Bash / WSL). Requiere jq y curl.

set -uo pipefail

CLAUDE_DIR="${CLAUDE_CONFIG_DIR:-$HOME/.claude}"
CACHE_DIR="${CLAUDE_DIR}/plugins/claude-usage-bar-cache"
CACHE_FILE="${CACHE_DIR}/usage-cache.json"
BACKOFF_FILE="${CACHE_DIR}/backoff.timestamp"
CONFIG_FILE="${CACHE_DIR}/config.json"
LOCK_DIR="${CACHE_DIR}/fetch.lock"
CACHE_TTL=60      # segundos entre consultas a la API
BACKOFF_TTL=120   # segundos de espera si la API pone límite
LOCK_TTL=30       # un bloqueo más antiguo se considera abandonado

mkdir -p "$CACHE_DIR" 2>/dev/null

now="${CLAUDE_USAGE_BAR_NOW:-$(date +%s)}"  # la variable solo sirve para pruebas

file_mtime() {
  stat -f %m "$1" 2>/dev/null || stat -c %Y "$1" 2>/dev/null || echo 0
}

# --- Consulta de uso (sesión / semanal / uso adicional) ---
fetch_usage() {
  local creds_json="" token response
  if [[ "${OSTYPE:-}" == darwin* ]]; then
    creds_json=$(/usr/bin/security find-generic-password -s "Claude Code-credentials" -w 2>/dev/null || true)
  fi
  if [[ -z "$creds_json" && -f "${CLAUDE_DIR}/.credentials.json" ]]; then
    creds_json=$(cat "${CLAUDE_DIR}/.credentials.json")
  fi
  [[ -n "$creds_json" ]] || return 1

  token=$(jq -r '.claudeAiOauth.accessToken // .accessToken // empty' <<<"$creds_json" 2>/dev/null)
  [[ -n "$token" ]] || return 1

  response=$(curl -s --max-time 5 \
    -H "Authorization: Bearer ${token}" \
    -H "anthropic-beta: oauth-2025-04-20" \
    -H "Content-Type: application/json" \
    "https://api.anthropic.com/api/oauth/usage" 2>/dev/null) || return 1
  [[ -n "$response" ]] || return 1

  if jq -e '.error' >/dev/null 2>&1 <<<"$response"; then
    echo "$now" > "$BACKOFF_FILE"
    return 1
  fi
  jq -e 'type == "object"' >/dev/null 2>&1 <<<"$response" || return 1
  # Escritura atómica para que otra ejecución nunca lea un archivo a medias
  printf '%s' "$response" > "${CACHE_FILE}.tmp" && mv -f "${CACHE_FILE}.tmp" "$CACHE_FILE"
}

fetch_with_lock() {
  if [[ -d "$LOCK_DIR" ]] && (( now - $(file_mtime "$LOCK_DIR") > LOCK_TTL )); then
    rmdir "$LOCK_DIR" 2>/dev/null
  fi
  mkdir "$LOCK_DIR" 2>/dev/null || return 1
  fetch_usage
  local rc=$?
  rmdir "$LOCK_DIR" 2>/dev/null
  return $rc
}

in_backoff=false
if [[ -f "$BACKOFF_FILE" ]]; then
  b=$(cat "$BACKOFF_FILE" 2>/dev/null || echo 0)
  (( now - ${b:-0} < BACKOFF_TTL )) && in_backoff=true
fi

if [[ ! -f "$CACHE_FILE" ]]; then
  # Primera vez: no hay nada que enseñar, así que esperamos a la respuesta
  [[ "$in_backoff" == false ]] && fetch_with_lock
elif (( now - $(file_mtime "$CACHE_FILE") >= CACHE_TTL )) && [[ "$in_backoff" == false ]]; then
  # Caché vieja: se pinta la línea ya y se actualiza en segundo plano
  ( fetch_with_lock >/dev/null 2>&1 & ) >/dev/null 2>&1
fi

usage_json='{}'
[[ -f "$CACHE_FILE" ]] && usage_json=$(cat "$CACHE_FILE" 2>/dev/null)
jq -e 'type == "object"' >/dev/null 2>&1 <<<"$usage_json" || usage_json='{}'

config_json='{}'
[[ -f "$CONFIG_FILE" ]] && config_json=$(cat "$CONFIG_FILE" 2>/dev/null)
jq -e 'type == "object"' >/dev/null 2>&1 <<<"$config_json" || config_json='{}'

sys_lang="${LC_ALL:-${LC_MESSAGES:-${LANG:-en}}}"
sys_lang="${sys_lang:0:2}"

input=$(cat)
jq -e 'type == "object"' >/dev/null 2>&1 <<<"$input" || input='{}'

# --- Todo el formato se hace en una sola llamada a jq ---
read -r -d '' JQ_PROG <<'JQ'
def S: {
  es: {PK:"PICO", session:"sesión", weekly:"semanal", extra:"uso adicional", ctx:"contexto", cost:"coste", resets:"se restablece en", peak:"pico", ends:"acaba en", starts:"empieza en", rl:"límite alcanzado", noup:"sin actualizaciones", d:"d", h:"h", m:"m", dec:","},
  en: {PK:"PEAK", session:"session", weekly:"weekly", extra:"extra usage", ctx:"ctx", cost:"cost", resets:"resets in", peak:"peak", ends:"ends in", starts:"starts in", rl:"rate limit", noup:"no updates", d:"d", h:"h", m:"m", dec:"."},
  it: {PK:"PICCO", session:"sessione", weekly:"settimana", extra:"uso extra", ctx:"contesto", cost:"costo", resets:"si azzera tra", peak:"picco", ends:"finisce tra", starts:"inizia tra", rl:"limite raggiunto", noup:"nessun aggiornamento", d:"g", h:"h", m:"m", dec:","},
  pt: {PK:"PICO", session:"sessão", weekly:"semanal", extra:"uso adicional", ctx:"contexto", cost:"custo", resets:"reinicia em", peak:"pico", ends:"acaba em", starts:"começa em", rl:"limite atingido", noup:"sem atualizações", d:"d", h:"h", m:"m", dec:","},
  fr: {PK:"PIC", session:"session", weekly:"semaine", extra:"usage suppl.", ctx:"contexte", cost:"coût", resets:"réinit. dans", peak:"pic", ends:"finit dans", starts:"commence dans", rl:"limite atteinte", noup:"pas de mise à jour", d:"j", h:"h", m:"m", dec:","},
  de: {PK:"SPITZE", session:"Sitzung", weekly:"Woche", extra:"Zusatznutzung", ctx:"Kontext", cost:"Kosten", resets:"Reset in", peak:"Spitze", ends:"endet in", starts:"beginnt in", rl:"Limit erreicht", noup:"keine Updates", d:"T", h:"h", m:"m", dec:","},
  ru: {PK:"ПИК", session:"сессия", weekly:"неделя", extra:"доп. расход", ctx:"контекст", cost:"стоимость", resets:"сброс через", peak:"пик", ends:"конец через", starts:"начало через", rl:"рейт лимит", noup:"нет обновлений", d:"д", h:"ч", m:"м", dec:","}
};

def esc: "\u001b[";
def RST: esc + "0m";
def DIM: esc + "2m";
def BOLD: esc + "1m";
def GREEN: esc + "32m";
def YELLOW: esc + "33m";
def RED: esc + "31m";
def BLUE: esc + "34m";

def opt(path; default): ($cfg | getpath(path)) as $v | if $v == null then default else $v end;

(opt(["locale"]; "auto")) as $loc0
| (if $loc0 == "auto" then $syslang else $loc0 end) as $loc1
| (if S[$loc1] then $loc1 else "en" end) as $loc
| S[$loc] as $t
| (opt(["alert_pct"]; 80) | tonumber? // 80) as $alert
| (opt(["ascii"]; false)) as $ascii
| (opt(["bars"]; true)) as $bars
| (opt(["countdown"]; true)) as $countdown
| (opt(["bar_width"]; 20)) as $W
| def show($k): opt(["show", $k]; true);

  def color($p): if $p >= $alert then RED elif $p >= 50 then YELLOW else GREEN end;
  def pct($x): ($x | tonumber? // 0) | if . < 0 then 0 elif . > 100 then 100 else . end | round;

  def bar($p; $mark):
    if $bars | not then "" else
      (($p * $W / 100) | floor) as $f
      | (if $mark == null then -1 else ([($mark * $W / 100 | floor), $W - 1] | min) end) as $mk
      | [range(0; $W) as $i
          | if $i == $mk then RED + BOLD + (if $ascii then "|" else "┃" end) + RST
            elif $i < $f then color($p) + (if $ascii then "#" else "━" end) + RST
            else DIM + (if $ascii then "-" else "─" end) + RST end] | join("") + " "
    end;

  def dur($mins):
    ($mins | floor) as $mm
    | ($mm / 1440 | floor) as $d | (($mm % 1440) / 60 | floor) as $h | ($mm % 60) as $m
    | if $d > 0 then "\($d)\($t.d) \($h)\($t.h)"
      elif $h > 0 then "\($h)\($t.h) \($m)\($t.m)"
      else "\($m)\($t.m)" end;

  def left($iso):
    if ($iso | type) != "string" then null else
      (($iso | .[0:19] + "Z" | fromdateiso8601?) // null) as $e
      | if $e == null then null else (($e - $now) / 60) as $mins | if $mins > 0 then dur($mins) else null end end
    end;

  def money($x):
    ($x * 100 | round) as $c
    | "\($c / 100 | floor)\($t.dec)\(($c % 100) | tostring | if length < 2 then "0" + . else . end)";

  # Franja pico: lunes a viernes, de start a end en hora del Pacífico (con cambio de hora de EE. UU.)
  def pacific_offset:
    ($now | gmtime | .[0]) as $y
    | ([$y, 2, 1, 0, 0, 0, 0, 0] | mktime | gmtime | .[6]) as $w1
    | ([$y, 2, (1 + ((7 - $w1) % 7) + 7), 10, 0, 0, 0, 0] | mktime) as $dst_start
    | ([$y, 10, 1, 0, 0, 0, 0, 0] | mktime | gmtime | .[6]) as $n1
    | ([$y, 10, (1 + ((7 - $n1) % 7)), 9, 0, 0, 0, 0] | mktime) as $dst_end
    | if $now >= $dst_start and $now < $dst_end then -7 else -8 end;

  def peak_info:
    (opt(["peak_window", "start"]; 5) * 60) as $ps
    | (opt(["peak_window", "end"]; 11) * 60) as $pe
    | (($now + pacific_offset * 3600) | gmtime) as $g
    | ($g[6]) as $wd
    | ($g[3] * 60 + $g[4]) as $mod
    | def workday($w): ($w % 7) >= 1 and ($w % 7) <= 5;
      if workday($wd) and $mod >= $ps and $mod < $pe then {in: true, mins: ($pe - $mod)}
      else
        ([range(0; 8) as $d | select(workday($wd + $d) and ($d > 0 or $mod < $ps)) | $d] | first) as $dd
        | {in: false, mins: ($dd * 1440 + $ps - $mod)}
      end;

  pct($in.context_window.used_percentage // 0) as $ctx
  | ($usage.five_hour.utilization // null) as $s_raw
  | ($usage.seven_day.utilization // null) as $w_raw
  | (if $s_raw == null then null else pct($s_raw) end) as $ses
  | (if $w_raw == null then null else pct($w_raw) end) as $wk
  | (if $ascii then " | " else " │ " end) as $sep0
  | (DIM + $sep0 + RST) as $sep

  | [
      (if $backoff then YELLOW + $t.rl + RST + " " + DIM + "(" + $t.noup + ")" + RST else empty end),

      (if show("model") then ($in.model.display_name // $in.model.id // empty) else empty end),

      (if show("peak") then
         peak_info as $p
         | if $p.in | not then
             GREEN + (if $ascii then "o " else "○ " end) + $t.peak + RST
             + (if $countdown then " " + DIM + $t.starts + " " + dur($p.mins) + RST else "" end)
           elif ($ses // 0) >= $alert then
             RED + BOLD + (if $ascii then "^ " else "▲ " end) + $t.PK + RST
             + (if $countdown then " " + DIM + $t.ends + " " + dur($p.mins) + RST else "" end)
           else
             YELLOW + BOLD + (if $ascii then "* " else "● " end) + $t.peak + RST
             + (if $countdown then " " + DIM + $t.ends + " " + dur($p.mins) + RST else "" end)
           end
       else empty end),

      (if show("session") and $ses != null then
         $t.session + " " + bar($ses; (if show("mark") and $wk != null then $wk else null end))
         + color($ses) + "\($ses)%" + RST
         + (if show("mark") and $wk != null and (show("weekly") | not) then " " + RED + (if $ascii then "|" else "┃" end) + "\($wk)%" + RST else "" end)
         + (if $countdown then (left($usage.five_hour.resets_at) // null) as $r | if $r then " " + DIM + $t.resets + " " + $r + RST else "" end else "" end)
       else empty end),

      (if show("weekly") and $wk != null then
         $t.weekly + " " + bar($wk; null) + color($wk) + "\($wk)%" + RST
         + (if $countdown then (left($usage.seven_day.resets_at) // null) as $r | if $r then " " + DIM + $r + RST else "" end else "" end)
       else empty end),

      (if show("extra") and ($usage.extra_usage.is_enabled // false) and ($usage.extra_usage.utilization != null) then
         pct($usage.extra_usage.utilization) as $x | $t.extra + " " + color($x) + "\($x)%" + RST
       else empty end),

      (if show("context") then $t.ctx + " " + bar($ctx; null) + color($ctx) + "\($ctx)%" + RST else empty end),

      (if show("cost") and ($in.cost.total_cost_usd != null) then
         $t.cost + " " + DIM + money($in.cost.total_cost_usd) + " $" + RST
       else empty end)
    ]
  | join($sep)
JQ

jq -rj -n \
  --argjson in "$input" \
  --argjson usage "$usage_json" \
  --argjson cfg "$config_json" \
  --argjson now "$now" \
  --arg syslang "$sys_lang" \
  --argjson backoff "$in_backoff" \
  "$JQ_PROG"

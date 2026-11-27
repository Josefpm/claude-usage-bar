// claude-usage-bar — núcleo compartido (idiomas, ajustes, franja pico, formato)
"use strict";

const CUB_API = globalThis.browser || globalThis.chrome;

const CUB_DEFAULTS = {
  locale: "auto",
  show: { peak: true, session: true, mark: true, weekly: true, extra: true, context: true },
  alertPct: 80,
  notifyAlert: true,
  notifyPeak: false,
  peakWindow: { start: 5, end: 11 } // horas del Pacífico, lunes a viernes
};

const CUB_STR = {
  es: { PK: "PICO", peak: "pico", session: "Sesión", weekly: "Semanal", extra: "Uso adicional", context: "Contexto", resets: "Se restablece en", ends: "acaba en", starts: "empieza en", d: "d", h: "h", m: "m",
        settings: "Configuración", showIn: "Mostrar en la barra", mark: "Marca semanal en la sesión", lang: "Idioma", auto: "Automático", alerts: "Avisos", alertAt: "Umbral (rojo y PICO)", notifyAlert: "Notificar al llegar al umbral", notifyPeak: "Notificar al empezar el pico", window: "Franja pico (lun–vie)", close: "Cerrar", approx: "estimado",
        nAlertT: "Uso de la sesión al {p} %", nAlertB: "Se restablece en {r}.", nPeakT: "Empieza la franja pico", nPeakB: "Hasta las {h}: la sesión se gasta más rápido.", login: "Inicia sesión en claude.ai para ver tu uso." },
  en: { PK: "PEAK", peak: "peak", session: "Session", weekly: "Weekly", extra: "Extra usage", context: "Context", resets: "Resets in", ends: "ends in", starts: "starts in", d: "d", h: "h", m: "m",
        settings: "Settings", showIn: "Show in the bar", mark: "Weekly mark on session", lang: "Language", auto: "Automatic", alerts: "Alerts", alertAt: "Threshold (red and PEAK)", notifyAlert: "Notify at threshold", notifyPeak: "Notify when peak starts", window: "Peak hours (Mon–Fri)", close: "Close", approx: "estimated",
        nAlertT: "Session usage at {p}%", nAlertB: "Resets in {r}.", nPeakT: "Peak hours started", nPeakB: "Until {h}: your session is used faster.", login: "Sign in to claude.ai to see your usage." },
  it: { PK: "PICCO", peak: "picco", session: "Sessione", weekly: "Settimana", extra: "Uso extra", context: "Contesto", resets: "Si azzera tra", ends: "finisce tra", starts: "inizia tra", d: "g", h: "h", m: "m",
        settings: "Impostazioni", showIn: "Mostra nella barra", mark: "Segno settimanale nella sessione", lang: "Lingua", auto: "Automatica", alerts: "Avvisi", alertAt: "Soglia (rosso e PICCO)", notifyAlert: "Notifica alla soglia", notifyPeak: "Notifica all'inizio del picco", window: "Fascia di picco (lun–ven)", close: "Chiudi", approx: "stimato",
        nAlertT: "Uso della sessione al {p}%", nAlertB: "Si azzera tra {r}.", nPeakT: "Inizia la fascia di picco", nPeakB: "Fino alle {h}: la sessione si consuma più in fretta.", login: "Accedi a claude.ai per vedere il tuo uso." },
  pt: { PK: "PICO", peak: "pico", session: "Sessão", weekly: "Semanal", extra: "Uso adicional", context: "Contexto", resets: "Reinicia em", ends: "acaba em", starts: "começa em", d: "d", h: "h", m: "m",
        settings: "Configurações", showIn: "Mostrar na barra", mark: "Marca semanal na sessão", lang: "Idioma", auto: "Automático", alerts: "Avisos", alertAt: "Limiar (vermelho e PICO)", notifyAlert: "Notificar ao atingir o limiar", notifyPeak: "Notificar no início do pico", window: "Horário de pico (seg–sex)", close: "Fechar", approx: "estimado",
        nAlertT: "Uso da sessão em {p}%", nAlertB: "Reinicia em {r}.", nPeakT: "Começou o horário de pico", nPeakB: "Até às {h}: a sessão gasta-se mais depressa.", login: "Inicie sessão em claude.ai para ver o seu uso." },
  fr: { PK: "PIC", peak: "pic", session: "Session", weekly: "Semaine", extra: "Usage suppl.", context: "Contexte", resets: "Réinit. dans", ends: "finit dans", starts: "commence dans", d: "j", h: "h", m: "m",
        settings: "Paramètres", showIn: "Afficher dans la barre", mark: "Repère hebdo sur la session", lang: "Langue", auto: "Automatique", alerts: "Alertes", alertAt: "Seuil (rouge et PIC)", notifyAlert: "Notifier au seuil", notifyPeak: "Notifier au début du pic", window: "Heures de pointe (lun–ven)", close: "Fermer", approx: "estimé",
        nAlertT: "Session utilisée à {p} %", nAlertB: "Réinitialisation dans {r}.", nPeakT: "Début des heures de pointe", nPeakB: "Jusqu'à {h} : la session s'épuise plus vite.", login: "Connectez-vous à claude.ai pour voir votre usage." },
  de: { PK: "SPITZE", peak: "Spitze", session: "Sitzung", weekly: "Woche", extra: "Zusatznutzung", context: "Kontext", resets: "Reset in", ends: "endet in", starts: "beginnt in", d: "T", h: "h", m: "m",
        settings: "Einstellungen", showIn: "In der Leiste anzeigen", mark: "Wochenmarke in der Sitzung", lang: "Sprache", auto: "Automatisch", alerts: "Hinweise", alertAt: "Schwelle (rot und SPITZE)", notifyAlert: "Bei Schwelle benachrichtigen", notifyPeak: "Bei Beginn der Spitze benachrichtigen", window: "Spitzenzeit (Mo–Fr)", close: "Schließen", approx: "geschätzt",
        nAlertT: "Sitzung zu {p} % genutzt", nAlertB: "Reset in {r}.", nPeakT: "Spitzenzeit beginnt", nPeakB: "Bis {h} Uhr wird die Sitzung schneller verbraucht.", login: "Melde dich bei claude.ai an, um deine Nutzung zu sehen." },
  ru: { PK: "ПИК", peak: "пик", session: "Сессия", weekly: "Неделя", extra: "Доп. расход", context: "Контекст", resets: "Сброс через", ends: "конец через", starts: "начало через", d: "д", h: "ч", m: "м",
        settings: "Настройки", showIn: "Показывать в строке", mark: "Недельная метка в сессии", lang: "Язык", auto: "Автоматически", alerts: "Уведомления", alertAt: "Порог (красный и ПИК)", notifyAlert: "Уведомить при пороге", notifyPeak: "Уведомить о начале пика", window: "Часы пик (пн–пт)", close: "Закрыть", approx: "примерно",
        nAlertT: "Сессия использована на {p}%", nAlertB: "Сброс через {r}.", nPeakT: "Начались часы пик", nPeakB: "До {h} сессия расходуется быстрее.", login: "Войдите в claude.ai, чтобы видеть расход." }
};

const CUB_LANG_NAMES = { es: "Español", en: "English", it: "Italiano", pt: "Português", fr: "Français", de: "Deutsch", ru: "Русский" };

function cubMerge(base, extra) {
  const out = Array.isArray(base) ? base.slice() : { ...base };
  for (const [k, v] of Object.entries(extra || {})) {
    out[k] = v && typeof v === "object" && !Array.isArray(v) && base[k] && typeof base[k] === "object" ? cubMerge(base[k], v) : v;
  }
  return out;
}

async function cubLoadSettings() {
  try {
    const got = await CUB_API.storage.sync.get("cub");
    return cubMerge(CUB_DEFAULTS, got && got.cub);
  } catch (_) {
    return cubMerge(CUB_DEFAULTS, {});
  }
}

async function cubSaveSettings(cfg) {
  try { await CUB_API.storage.sync.set({ cub: cfg }); } catch (_) { /* sin almacenamiento: solo esta pestaña */ }
}

function cubLocale(cfg) {
  const l = cfg.locale === "auto" ? (navigator.language || "en").slice(0, 2).toLowerCase() : cfg.locale;
  return CUB_STR[l] ? l : "en";
}

function cubT(cfg) { return CUB_STR[cubLocale(cfg)]; }

function cubDur(mins, t) {
  mins = Math.max(0, Math.floor(mins));
  const d = Math.floor(mins / 1440), h = Math.floor((mins % 1440) / 60), m = mins % 60;
  if (d > 0) return `${d}${t.d} ${h}${t.h}`;
  if (h > 0) return `${h}${t.h} ${m}${t.m}`;
  return `${m}${t.m}`;
}

function cubMinsUntil(iso, now = Date.now()) {
  const e = Date.parse(iso || "");
  if (!Number.isFinite(e)) return null;
  const mins = (e - now) / 60000;
  return mins > 0 ? mins : null;
}

// Desfase del Pacífico (horario de verano de EE. UU.: 2.º domingo de marzo – 1.er domingo de noviembre)
function cubPacificOffset(now = Date.now()) {
  const y = new Date(now).getUTCFullYear();
  const nthSunday = (month, n) => {
    const first = new Date(Date.UTC(y, month, 1)).getUTCDay();
    return 1 + ((7 - first) % 7) + 7 * (n - 1);
  };
  const start = Date.UTC(y, 2, nthSunday(2, 2), 10);  // 2:00 PST
  const end = Date.UTC(y, 10, nthSunday(10, 1), 9);   // 2:00 PDT
  return now >= start && now < end ? -7 : -8;
}

function cubPeakInfo(cfg, now = Date.now()) {
  const off = cubPacificOffset(now);
  const pt = new Date(now + off * 3600000);
  const wd = pt.getUTCDay();
  const mod = pt.getUTCHours() * 60 + pt.getUTCMinutes();
  const ps = cfg.peakWindow.start * 60, pe = cfg.peakWindow.end * 60;
  const workday = (w) => { const x = w % 7; return x >= 1 && x <= 5; };
  if (workday(wd) && mod >= ps && mod < pe) return { in: true, mins: pe - mod };
  for (let d = 0; d < 8; d++) {
    if (workday(wd + d) && (d > 0 || mod < ps)) return { in: false, mins: d * 1440 + ps - mod };
  }
  return { in: false, mins: 0 };
}

// Franja pico pasada a la hora local del usuario, p. ej. "14:00–20:00"
function cubPeakLocalRange(cfg, now = Date.now()) {
  const off = cubPacificOffset(now);
  const fmt = (h) => {
    const d = new Date(now);
    d.setUTCHours(h - off, 0, 0, 0);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };
  return `${fmt(cfg.peakWindow.start)}–${fmt(cfg.peakWindow.end)}`;
}

function cubClamp(p) {
  const n = Math.round(Number(p) || 0);
  return Math.min(100, Math.max(0, n));
}

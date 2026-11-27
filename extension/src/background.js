// claude-usage-bar — avisos del navegador
"use strict";
const api = globalThis.browser || globalThis.chrome;

api.runtime.onMessage.addListener((msg) => {
  if (!msg || msg.type !== "cub-notify") return;
  api.notifications.create({
    type: "basic",
    iconUrl: api.runtime.getURL("icons/icon-128.png"),
    title: String(msg.title || "").slice(0, 120),
    message: String(msg.message || "").slice(0, 300)
  });
});

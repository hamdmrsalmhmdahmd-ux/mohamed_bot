export function positiveInteger(value, fallback) {
  const number = Number.parseInt(value ?? "", 10);
  return Number.isInteger(number) && number > 0 ? number : fallback;
}

export function telegramUsername(value) {
  const username = value?.trim().replace(/^@/, "") || "";
  return /^[A-Za-z][A-Za-z0-9_]{4,31}$/.test(username) ? username : "";
}

export function loadConfig(env = process.env) {
  return {
    botName: env.BOT_NAME?.trim() || "MOHAMED BOT",
    botUsername: telegramUsername(env.BOT_USERNAME),
    telegramToken: env.TELEGRAM_BOT_TOKEN?.trim() || "",
    maxWhatsappSessions: positiveInteger(env.MAX_WHATSAPP_SESSIONS, 30),
    startingPoints: positiveInteger(env.STARTING_POINTS, 100),
    nodeEnv: env.NODE_ENV?.trim() || "development",
  };
}

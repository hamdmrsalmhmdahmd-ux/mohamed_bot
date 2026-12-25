export function positiveInteger(value, fallback) {
  const number = Number.parseInt(value ?? "", 10);
  return Number.isInteger(number) && number > 0 ? number : fallback;
}

export function loadConfig(env = process.env) {
  return {
    botName: env.BOT_NAME?.trim() || "MOHAMED BOT",
    telegramToken: env.TELEGRAM_BOT_TOKEN?.trim() || "",
    maxWhatsappSessions: positiveInteger(env.MAX_WHATSAPP_SESSIONS, 30),
    startingPoints: positiveInteger(env.STARTING_POINTS, 100),
    nodeEnv: env.NODE_ENV?.trim() || "development",
  };
}

import test from "node:test";
import assert from "node:assert/strict";
import { commandName, handleUpdate } from "./bot.js";
import { loadConfig, positiveInteger, telegramUsername } from "./config.js";

test("recognizes commands with arguments and bot usernames", () => {
  assert.equal(commandName("/HELP"), "/help");
  assert.equal(commandName("/start@MohamedBot"), "/start");
  assert.equal(commandName(null), null);
});

test("loads configuration with safe fallbacks", () => {
  assert.equal(positiveInteger("invalid", 30), 30);
  assert.equal(positiveInteger("12", 30), 12);
  assert.equal(telegramUsername("@MohamedOfficial2026Bot"), "MohamedOfficial2026Bot");
  assert.equal(telegramUsername("bad"), "");
  assert.deepEqual(
    loadConfig({
      BOT_NAME: "My Bot",
      MAX_WHATSAPP_SESSIONS: "5",
      STARTING_POINTS: "250",
      NODE_ENV: "production",
    }),
    {
      botName: "My Bot",
      botUsername: "",
      telegramToken: "",
      maxWhatsappSessions: 5,
      startingPoints: 250,
      nodeEnv: "production",
    },
  );
});

test("does not send a Telegram response for updates without text", async () => {
  const originalFetch = globalThis.fetch;
  let requests = 0;
  globalThis.fetch = async () => {
    requests += 1;
    throw new Error("should not be called");
  };

  try {
    await handleUpdate({ update_id: 1, message: { chat: { id: 123 } } });
    assert.equal(requests, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("echoes text and handles unknown commands", async () => {
  const originalFetch = globalThis.fetch;
  const originalToken = process.env.TELEGRAM_BOT_TOKEN;
  process.env.TELEGRAM_BOT_TOKEN = "test-token";
  const sent = [];
  globalThis.fetch = async (_url, options) => {
    sent.push(JSON.parse(options.body));
    return {
      ok: true,
      json: async () => ({ ok: true, result: {} }),
    };
  };

  try {
    await handleUpdate({
      update_id: 1,
      message: { chat: { id: 123 }, text: "/echo مرحباً" },
    });
    await handleUpdate({
      update_id: 2,
      message: { chat: { id: 123 }, text: "/unknown" },
    });

    assert.equal(sent[0].text, "مرحباً");
    assert.match(sent[1].text, /غير معروف/);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalToken === undefined) delete process.env.TELEGRAM_BOT_TOKEN;
    else process.env.TELEGRAM_BOT_TOKEN = originalToken;
  }
});

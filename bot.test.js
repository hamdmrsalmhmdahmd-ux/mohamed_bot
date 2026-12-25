import test from "node:test";
import assert from "node:assert/strict";
import { commandName, handleUpdate } from "./bot.js";

test("recognizes commands with arguments and bot usernames", () => {
  assert.equal(commandName("/HELP"), "/help");
  assert.equal(commandName("/start@MohamedBot"), "/start");
  assert.equal(commandName(null), null);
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

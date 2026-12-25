const token = process.env.TELEGRAM_BOT_TOKEN;

if (!token) {
  console.error("TELEGRAM_BOT_TOKEN is not set. Copy .env.example to .env and add your token.");
  process.exit(1);
}

const apiUrl = `https://api.telegram.org/bot${token}`;
let updateOffset = 0;
let stopping = false;

async function telegramMethod(method, body) {
  const response = await fetch(`${apiUrl}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`Telegram API returned HTTP ${response.status}`);
  }

  const result = await response.json();
  if (!result.ok) {
    throw new Error(result.description || `Telegram API method ${method} failed`);
  }

  return result.result;
}

async function sendMessage(chatId, text) {
  await telegramMethod("sendMessage", { chat_id: chatId, text });
}

async function handleUpdate(update) {
  const message = update.message;
  if (!message?.chat?.id) return;

  const chatId = message.chat.id;
  const text = message.text?.trim();

  if (text === "/start") {
    await sendMessage(
      chatId,
      "مرحباً! أنا Mohamed Bot.\nاستخدم /help لمعرفة الأوامر المتاحة.",
    );
  } else if (text === "/help") {
    await sendMessage(
      chatId,
      "الأوامر المتاحة:\n/start - بدء المحادثة\n/help - عرض المساعدة",
    );
  } else if (text) {
    await sendMessage(chatId, `استلمت: ${text}`);
  }
}

async function pollUpdates() {
  while (!stopping) {
    try {
      const updates = await telegramMethod("getUpdates", {
        offset: updateOffset,
        timeout: 30,
        allowed_updates: ["message"],
      });

      for (const update of updates) {
        updateOffset = Math.max(updateOffset, update.update_id + 1);
        await handleUpdate(update);
      }
    } catch (error) {
      console.error(`Polling error: ${error.message}`);
      await new Promise((resolve) => setTimeout(resolve, 3000));
    }
  }
}

async function stop() {
  stopping = true;
  console.log("\nMohamed Bot stopped.");
  process.exit(0);
}

process.once("SIGINT", stop);
process.once("SIGTERM", stop);

console.log("Mohamed Bot is starting...");
pollUpdates();

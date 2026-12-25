import { loadEnv } from "./env.js";
import { loadConfig } from "./config.js";

loadEnv();

const config = loadConfig();
const token = config.telegramToken;
const apiUrl = token ? `https://api.telegram.org/bot${token}` : null;
const chatPoints = new Map();
const linkedWhatsappSessions = new Set();
let updateOffset = 0;
let stopping = false;

function getUserPoints(chatId) {
  if (!chatPoints.has(chatId)) chatPoints.set(chatId, config.startingPoints);
  return chatPoints.get(chatId);
}

function connectWhatsappSession(chatId) {
  const sessionKey = String(chatId);
  if (linkedWhatsappSessions.has(sessionKey)) return { connected: true, limited: false };
  if (linkedWhatsappSessions.size >= config.maxWhatsappSessions) {
    return { connected: false, limited: true };
  }
  linkedWhatsappSessions.add(sessionKey);
  return { connected: true, limited: false };
}

async function telegramMethod(method, body) {
  const currentToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!currentToken) throw new Error("TELEGRAM_BOT_TOKEN is not set");
  const currentApiUrl = `https://api.telegram.org/bot${currentToken}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 35_000);
  const response = await fetch(`${currentApiUrl}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: controller.signal,
  });
  clearTimeout(timeout);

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

function commandName(text) {
  if (!text) return null;
  return text.trim().split(/\s+/)[0].split("@")[0].toLowerCase();
}

async function handleUpdate(update) {
  const message = update.message;
  if (!message?.chat?.id) return;

  const chatId = message.chat.id;
  const text = message.text?.trim();
  const command = commandName(text);

  if (command === "/start") {
    const botLink = config.botUsername ? `\nرابط البوت: https://t.me/${config.botUsername}` : "";
    await sendMessage(
      chatId,
      `مرحباً! أنا ${config.botName} 🤖\nرصيدك الحالي: ${getUserPoints(chatId)} نقطة.\nاستخدم /help لمعرفة الأوامر المتاحة.${botLink}`,
    );
  } else if (command === "/help") {
    await sendMessage(
      chatId,
      [
        "الأوامر المتاحة:",
        "/start - بدء المحادثة",
        "/help - عرض الأوامر",
        "/ping - اختبار اتصال البوت",
        "/echo النص - إعادة النص",
        "/id - عرض معرف المحادثة",
        "/about - معلومات عن المشروع",
        "/points - عرض رصيد النقاط",
        "/link - تسجيل جلسة واتساب تجريبية",
      ].join("\n"),
    );
  } else if (command === "/ping") {
    await sendMessage(chatId, "البوت متصل ✅");
  } else if (command === "/echo") {
    const echoed = text.slice(text.indexOf(command) + command.length).trim();
    await sendMessage(chatId, echoed ? echoed : "اكتب نصًا بعد الأمر، مثل:\n/echo مرحباً");
  } else if (command === "/id") {
    await sendMessage(chatId, `معرف المحادثة: ${chatId}`);
  } else if (command === "/about") {
    await sendMessage(
      chatId,
      `${config.botName} هو مشروع بوت تليجرام خفيف مبني بـ Node.js.\nالكود مفتوح وقابل للتوسعة.`,
    );
  } else if (command === "/points") {
    await sendMessage(chatId, `رصيدك الحالي: ${getUserPoints(chatId)} نقطة.`);
  } else if (command === "/link") {
    const result = connectWhatsappSession(chatId);
    if (result.limited) {
      await sendMessage(
        chatId,
        `عذرًا، تم الوصول إلى الحد الأقصى للجلسات (${config.maxWhatsappSessions}).`,
      );
    } else {
      await sendMessage(
        chatId,
        "تم تسجيل جلسة الربط التجريبية ✅\nالربط الرسمي بواتساب يحتاج توثيق حساب Meta وأسرار API الرسمية.",
      );
    }
  } else if (text?.startsWith("/")) {
    await sendMessage(chatId, "الأمر غير معروف. أرسل /help لمعرفة الأوامر المتاحة.");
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
        await handleUpdate(update);
        updateOffset = Math.max(updateOffset, update.update_id + 1);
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

export {
  apiUrl,
  commandName,
  handleUpdate,
  getUserPoints,
  connectWhatsappSession,
  pollUpdates,
  sendMessage,
  telegramMethod,
};

const isMain = process.argv[1] &&
  new URL(import.meta.url).pathname === process.argv[1];

if (isMain) {
  if (!token) {
    console.error("TELEGRAM_BOT_TOKEN is not set. Copy .env.example to .env and add your token.");
    process.exit(1);
  }

  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);

  console.log("Mohamed Bot is starting...");
  pollUpdates();
}

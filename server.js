import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv } from "./env.js";
import { loadConfig } from "./config.js";

loadEnv();

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 3000);
const config = loadConfig();

const server = http.createServer(async (request, response) => {
  const pathname = new URL(request.url || "/", "http://localhost").pathname;
  if (pathname === "/api/config") {
    response.writeHead(200, { "content-type": "application/json; charset=utf-8" });
    response.end(JSON.stringify({
      botName: config.botName,
      botUsername: config.botUsername,
      maxWhatsappSessions: config.maxWhatsappSessions,
      startingPoints: config.startingPoints,
      telegramConfigured: Boolean(config.telegramToken),
      nodeEnv: config.nodeEnv,
    }));
    return;
  }
  if (pathname !== "/") {
    response.writeHead(404).end("Not found");
    return;
  }
  const filePath = path.join(root, "mohamed_bot_site.html");

  try {
    const content = await readFile(filePath);
    const type = filePath.endsWith(".html") ? "text/html; charset=utf-8" : "application/octet-stream";
    response.writeHead(200, { "content-type": type });
    response.end(content);
  } catch {
    response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    response.end("Not found");
  }
});

server.listen(port, "0.0.0.0", () => {
  console.log(`Mohamed Bot website is running at http://localhost:${port}`);
});

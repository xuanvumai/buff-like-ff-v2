import "dotenv/config";
import express from "express";
import { webhookCallback } from "grammy";
import { bot } from "./bot.js";
import { initStore } from "./store.js";

const app = express();
const port = Number(process.env.PORT || 10000);
const appUrl = (process.env.APP_URL || "").replace(/\/+$/, "");
const secret = process.env.WEBHOOK_SECRET || "";

if (!appUrl.startsWith("https://")) {
  throw new Error("APP_URL must be the public HTTPS Render URL");
}
if (!/^[A-Za-z0-9_-]{20,}$/.test(secret)) {
  throw new Error("WEBHOOK_SECRET must be at least 20 characters (letters, numbers, _ or -)");
}

app.get("/", (_req, res) => res.status(200).send("BUFF LIKE FF V2 is running"));
app.get("/health", (_req, res) => res.json({ ok: true }));

app.use(`/telegram/${secret}`, (req, res, next) => {
  if (req.get("X-Telegram-Bot-Api-Secret-Token") !== secret) {
    return res.sendStatus(401);
  }
  next();
}, webhookCallback(bot, "express"));

await initStore();
app.listen(port, async () => {
  try {
    await bot.api.setWebhook(`${appUrl}/telegram/${secret}`, {
      allowed_updates: ["message", "callback_query"],
      secret_token: secret,
      drop_pending_updates: true
    });
    console.log(`Webhook configured: ${appUrl}/telegram/[secret]`);
    console.log(`Server listening on ${port}`);
  } catch (error) {
    console.error("Could not configure Telegram webhook:", error);
    process.exit(1);
  }
});

async function shutdown() {
  try { await bot.api.deleteWebhook(); } catch {}
  process.exit(0);
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

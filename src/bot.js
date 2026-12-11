import { Bot, InlineKeyboard } from "grammy";
import {
  registerUser, createRequest, getUserHistory, getStats, getTopUsers
} from "./store.js";
import { submitLikeRequest } from "./like-service.js";

const token = process.env.BOT_TOKEN;
if (!token) throw new Error("Missing BOT_TOKEN");

export const bot = new Bot(token);
const adminId = String(process.env.ADMIN_ID || "");

const menu = new InlineKeyboard()
  .text("❤️ Buff Like", "help_like").row()
  .text("📊 Thống kê", "my_stats")
  .text("🏆 Top yêu cầu", "top")
  .text("🧾 Lịch sử", "history");

function isAdmin(ctx) {
  return adminId && String(ctx.from?.id) === adminId;
}

bot.command("start", async ctx => {
  await registerUser(ctx.from);
  await ctx.reply(
    "🔥 BUFF LIKE FREE FIRE V2\\n\\n" +
    "Bot nhận và quản lý yêu cầu like theo UID.\\n" +
    "Lưu ý: nếu chưa cấu hình API được cấp phép, bot chỉ ghi nhận yêu cầu, không cộng like thật.\\n\\n" +
    "Lệnh: /like UID, /history, /top, /help",
    { reply_markup: menu }
  );
});

bot.command("help", async ctx => {
  await ctx.reply(
    "📌 HƯỚNG DẪN\\n" +
    "/like UID — gửi yêu cầu\\n" +
    "/history — lịch sử của bạn\\n" +
    "/top — top người gửi yêu cầu\\n" +
    "/stats — thống kê hệ thống (admin)\\n\\n" +
    "Chỉ nhập UID công khai trong game. Không gửi mật khẩu hoặc mã OTP."
  );
});

bot.callbackQuery("help_like", async ctx => {
  await ctx.answerCallbackQuery();
  await ctx.reply("Dùng lệnh: /like 123456789");
});

bot.command("like", async ctx => {
  await registerUser(ctx.from);
  const uid = (ctx.match || "").trim();

  if (!/^[0-9]{6,15}$/.test(uid)) {
    return ctx.reply("❌ UID không hợp lệ. Ví dụ: /like 1890514446");
  }

  const request = await createRequest({
    userId: ctx.from.id,
    username: ctx.from.username,
    uid
  });

  let apiResult;
  try {
    apiResult = await submitLikeRequest(uid);
  } catch (error) {
    console.error("Like API error:", error);
    return ctx.reply(
      `⚠️ Đã ghi nhận yêu cầu #${request.id} cho UID ${uid}, nhưng API gặp lỗi. Chưa xác nhận có like được cộng.`
    );
  }

  await ctx.reply(
    `📥 ĐÃ GHI NHẬN YÊU CẦU\\n` +
    `🆔 Mã yêu cầu: #${request.id}\\n` +
    `👤 UID: ${uid}\\n` +
    `📌 Trạng thái: ${apiResult.accepted ? "API đã chấp nhận" : "Đang chờ tích hợp API"}\\n\\n` +
    `${apiResult.message}`
  );
});

bot.command("history", async ctx => {
  const rows = await getUserHistory(ctx.from.id);
  if (!rows.length) return ctx.reply("Bạn chưa có yêu cầu nào.");
  const lines = rows.map(r =>
    `#${r.id} | UID ${r.uid} | ${r.status} | ${new Date(r.created_at).toLocaleString("vi-VN")}`
  );
  await ctx.reply("🧾 LỊCH SỬ GẦN ĐÂY\\n\\n" + lines.join("\\n"));
});

bot.command("top", async ctx => {
  const rows = await getTopUsers();
  if (!rows.length) return ctx.reply("Chưa có dữ liệu.");
  await ctx.reply("🏆 TOP NGƯỜI GỬI YÊU CẦU\\n\\n" +
    rows.map((r, i) => `${i + 1}. ID ${r.user_id}: ${r.total} yêu cầu`).join("\\n"));
});

bot.command("stats", async ctx => {
  if (!isAdmin(ctx)) return ctx.reply("⛔ Bạn không có quyền admin.");
  const s = await getStats();
  await ctx.reply(
    `🛠 ADMIN STATS\\nNgười dùng: ${s.users}\\nTổng yêu cầu: ${s.requests}\\nĐang chờ: ${s.pending}`
  );
});

bot.command("admin", async ctx => {
  if (!isAdmin(ctx)) return ctx.reply("⛔ Bạn không có quyền admin.");
  await ctx.reply("👑 ADMIN\\n/stats — thống kê hệ thống\\n/top — top người gửi yêu cầu");
});

bot.catch(err => console.error("Telegram bot error:", err));

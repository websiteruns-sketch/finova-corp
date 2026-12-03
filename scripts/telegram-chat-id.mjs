// Finds the chat id(s) your Telegram bot can post to — private chats, groups
// and channels — and sends a test message to each.
//
//   1. Create a bot: message @BotFather → /newbot → copy the token
//   2. Put TELEGRAM_BOT_TOKEN=... in .env.local
//   3. Make the bot aware of the chat:
//        · private  — open the bot and send it any message
//        · group    — add the bot to the group, then send "/start@YourBotName"
//                     (bots have privacy mode on by default and only see
//                      commands addressed to them, so a plain "hi" is invisible)
//        · channel  — add the bot as an administrator
//   4. npm run telegram:chat-id
//
// Group ids are negative (e.g. -1001234567890). That's expected — pass it
// through to TELEGRAM_CHAT_ID exactly as printed, minus sign and all.

import fs from "node:fs";

const env = fs.existsSync(".env.local")
  ? Object.fromEntries(
      fs
        .readFileSync(".env.local", "utf8")
        .split("\n")
        .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
        .map((l) => {
          const i = l.indexOf("=");
          return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
        })
    )
  : {};

const token = process.env.TELEGRAM_BOT_TOKEN || env.TELEGRAM_BOT_TOKEN;
if (!token) {
  console.error("No TELEGRAM_BOT_TOKEN found in .env.local or the environment.");
  console.error("Get one from @BotFather in Telegram, then add it to .env.local.");
  process.exit(1);
}

const res = await fetch(`https://api.telegram.org/bot${token}/getUpdates`);
const data = await res.json();

if (!data.ok) {
  console.error("Telegram rejected the token:", data.description || JSON.stringify(data));
  process.exit(1);
}

// Being added to a group arrives as my_chat_member, not as a message — without
// this the group never shows up and people assume it isn't working.
const chats = new Map();
for (const u of data.result || []) {
  const chat =
    u.message?.chat ||
    u.edited_message?.chat ||
    u.channel_post?.chat ||
    u.my_chat_member?.chat ||
    u.chat_member?.chat;
  if (chat) chats.set(chat.id, chat);
}

if (chats.size === 0) {
  console.log("The token works, but the bot hasn't seen any chats yet.\n");
  console.log("  Private chat: open the bot in Telegram and send it any message.");
  console.log("  Group:        add the bot to the group, then send  /start@YourBotName");
  console.log("                (a plain message won't do — privacy mode hides it)");
  console.log("  Channel:      add the bot as an administrator.\n");
  console.log("Then run this again.");
  process.exit(0);
}

console.log("Chats this bot can reach:\n");
const ids = [];
for (const [id, chat] of chats) {
  const name =
    chat.title || [chat.first_name, chat.last_name].filter(Boolean).join(" ") || "(no name)";
  console.log(`  ${String(id).padEnd(16)} ${chat.type.padEnd(11)} ${name}`);
  ids.push(id);
}

console.log(`\nPut this in TELEGRAM_CHAT_ID (comma-separate to alert several):\n`);
console.log(`  TELEGRAM_CHAT_ID=${ids.join(",")}\n`);

console.log("Sending a test message to each…");
for (const id of ids) {
  const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: id,
      text: "✅ Finova Corp alerts are wired up. New support messages will land here.",
    }),
  });
  if (r.ok) {
    console.log(`  ${id}  sent`);
  } else {
    const body = await r.json().catch(() => ({}));
    console.log(`  ${id}  FAILED — ${body.description || r.status}`);
    if (String(body.description || "").includes("initiate")) {
      console.log("       (send the bot a message first — bots can't start a conversation)");
    }
  }
}

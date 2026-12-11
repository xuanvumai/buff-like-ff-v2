# BUFF LIKE FREE FIRE V2 — Telegram + Render

Node.js 24 Telegram bot using a webhook. It records UID requests, shows history/top lists, and provides Telegram-only admin commands.

**Important:** This project does not create clone accounts, automate unauthorized logins, or manipulate Garena's like system. Without an API you own or are authorized to use, `/like UID` records the request and clearly reports that no likes were added.

## 1. Create the Telegram bot
1. Open Telegram and message `@BotFather`.
2. Send `/newbot`, choose a display name and username.
3. Copy the bot token. Keep it private.
4. Find your numeric Telegram user ID using `@userinfobot`.

## 2. Upload to GitHub from iPhone
1. Open GitHub in Safari and sign in.
2. Create a new repository named `buff-like-ff-v2`.
3. Choose **Add file → Upload files**.
4. Upload all files and folders from this project, preserving the `src` folder.
5. Commit the files to the repository.

## 3. Deploy on Render
1. Open https://render.com and sign in.
2. Choose **New → Web Service** and connect the GitHub repository.
3. Configure:
   - Runtime: Node
   - Build command: `npm install`
   - Start command: `npm start`
   - Instance type: choose an available plan.
4. Add environment variables:
   - `BOT_TOKEN`: token from BotFather
   - `APP_URL`: the exact public URL Render assigns, e.g. `https://your-name.onrender.com`
   - `WEBHOOK_SECRET`: at least 20 characters using letters, numbers, `_` or `-`
   - `ADMIN_ID`: your numeric Telegram user ID
   - `PORT`: `10000`
5. Optional database:
   - Set `DATABASE_URL` to a PostgreSQL connection string if you have a PostgreSQL database.
   - Without it, the app uses `data.json`; on typical ephemeral hosting this data can be lost after restart/redeploy.
6. Optional authorized API:
   - `LIKE_API_URL`: endpoint you own or are authorized to call
   - `LIKE_API_TOKEN`: API bearer token
   - The endpoint must accept `POST` JSON `{"uid":"123456789"}` and return JSON such as `{"accepted":true,"message":"Request accepted"}`.
7. Deploy. Check `https://your-name.onrender.com/health`; it should return `{"ok":true}`.

The server registers the Telegram webhook automatically at startup. Do not share `.env` values or commit secrets to GitHub.

## 4. Test in Telegram
- `/start`
- `/help`
- `/like 1890514446`
- `/history`
- `/top`
- Admin only: `/admin`, `/stats`

Until an authorized like API is configured, the bot will say that the request was recorded but no likes were added.

## 5. Common problems
- **BOT_TOKEN error:** check the token in Render environment variables.
- **APP_URL error:** use the exact HTTPS Render URL, without a trailing slash.
- **WEBHOOK_SECRET error:** use at least 20 allowed characters.
- **Bot does not respond:** inspect Render Logs; confirm the service is running and the webhook URL is public HTTPS.
- **Data disappears:** configure PostgreSQL using `DATABASE_URL`; local JSON storage is not durable on ephemeral instances.
- **Render sleeps or has usage limits:** availability depends on the current Render plan. A sleeping service may delay the first response.

## File layout
```text
buff-like-ff-v2/
├── src/
│   ├── bot.js
│   ├── like-service.js
│   ├── server.js
│   └── store.js
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

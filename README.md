# Crystal Moderation
Premium multi-server Discord moderation bot by **Crystal Designs**.

## Features
- Slash commands: /ban, /kick, /timeout, /untimeout, /warn, /warnings, /clearwarnings, /case, /purge, /slowmode, /lock, /unlock, /modlog, /automod and /ping.
- Per-server settings and persistent SQLite storage.
- Moderation case history and warning records.
- Optional anti-link and anti-spam protection.
- Message edit and delete logs.
- DM notifications for moderation actions (when the member accepts DMs).
- Moderator permission and role hierarchy checks.

## Requirements
- Node.js 20+
- A Discord application and bot token
- A host that supports persistent disk storage (required to retain the SQLite database)

## Installation
1. Download/clone this repository.
2. Run `npm install`.
3. Copy `.env.example` to `.env`.
4. Set `DISCORD_TOKEN` and `CLIENT_ID`. Optionally set `GUILD_ID` for fast testing in one server.
5. In the Discord Developer Portal, enable **Server Members Intent** and **Message Content Intent**.
6. Invite the bot with the `bot` and `applications.commands` scopes and the permissions it needs.
7. Run `npm run deploy` to register slash commands.
8. Run `npm start`.

## Required bot permissions\nInvite with: View Channels, Send Messages, Embed Links, Read Message History, Manage Messages, Manage Channels, Kick Members, Ban Members, Moderate Members, and Manage Roles (only if you add role-management features later). Keep the bot role above the members it needs to moderate.\n\n## First-time server setup
- Run `/modlog channel:#your-log-channel`.
- Run `/automod enabled:true anti_link:true anti_spam:true` to enable both protections.
- Place the bot's role above members it should moderate.

## Hosting
Set the environment variables in your host's dashboard. Use a persistent volume for `./data` (or set `DATABASE_PATH` to a path on that volume). Do not commit your real `.env` file or share your bot token.

## Important
This is an initial release. Test it in a private server before selling or deploying it to customers. Discord permissions, role hierarchy, intents and host storage must be configured correctly. Do not promise that message logs can recover content Discord never delivered to the bot.

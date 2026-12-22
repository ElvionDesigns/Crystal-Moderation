# Crystal Moderation
Premium multi-server Discord moderation bot by **Crystal Designs**.

## Features
- Moderation: ban, kick, timeout, untimeout, warn, warnings, clearwarnings, case history.
- Channel tools: purge, slowmode, lock and unlock.
- Server setup: welcome channel, leave channel and custom welcome/leave messages.
- Automatic join role with role hierarchy validation.
- Per-server configuration and persistent SQLite storage.
- Moderation case history and warning records.
- Optional anti-link and anti-spam protection.
- Message edit and delete logs.
- DM notifications for moderation actions when members accept DMs.
- Moderator permission and role hierarchy checks.

## Requirements
- Node.js 20+
- Discord application and bot token
- Hosting with persistent disk storage for the SQLite database

## Installation
1. Clone or download this repository.
2. Run `npm install`.
3. Copy `.env.example` to `.env`.
4. Set `DISCORD_TOKEN` and `CLIENT_ID`. Optionally set `GUILD_ID` for fast command testing in one server.
5. In the Discord Developer Portal, enable **Server Members Intent** and **Message Content Intent**.
6. Invite the bot with `bot` and `applications.commands` scopes and the permissions listed below.
7. Run `npm run deploy` to register slash commands.
8. Run `npm start`.

## Initial server setup
- Run `/setup` and choose a welcome channel, leave channel, and optional custom messages.
- Message placeholders: `{user}`, `{server}`, and `{memberCount}`.
- Run `/autorole role:@Member` to assign a role to every new joiner. Run `/autorole` with no role to disable it.
- Run `/modlog channel:#mod-logs` to configure moderation logs.
- Run `/automod enabled:true anti_link:true anti_spam:true` to enable AutoMod.

## Required bot permissions
View Channels, Send Messages, Embed Links, Read Message History, Manage Messages, Manage Channels, Kick Members, Ban Members, Moderate Members, and Manage Roles. Keep the bot's highest role above any role it needs to assign or members it needs to moderate.

## Hosting
Set environment variables in your host dashboard. Attach a persistent volume to `./data` (or set `DATABASE_PATH` to a path on that volume). Do not commit your real `.env` file or share your bot token.

## Important
Test in a private server before selling or deploying to customers. Configure permissions, role hierarchy, privileged intents and persistent storage correctly. Message logs cannot recover content Discord never delivered to the bot.

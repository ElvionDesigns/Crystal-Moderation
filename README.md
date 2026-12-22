# Crystal Moderation
Premium multi-server Discord moderation bot by **Crystal Designs**.

## Features
- Moderation: ban, kick, timeout, untimeout, warn, warnings, clearwarnings and case history.
- Channel tools: purge, slowmode, lock and unlock.
- Welcome and leave messages with editable placeholders.
- Automatic join roles.
- One-command starter server layout with rules, announcements, welcome, verified-only general chat, private mod logs, and starter staff/verified roles.
- Button-based member verification.
- Private ticket channels with creator/staff access, close controls and optional ticket logs.
- Suggestion submissions with staff approve/decline controls.
- Self-assignable button role panels (up to five roles per panel).
- Live member, human and bot counter channels.
- Configurable join-spike anti-raid protection with optional text-channel lockdown.
- Per-server configuration and persistent SQLite storage.
- Moderation case history, warning records, message edit/delete logs and moderation DMs.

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
6. Invite the bot with `bot` and `applications.commands` scopes.
7. Run `npm run deploy` to register slash commands.
8. Run `npm start`.

## First-time server setup
1. Run `/server-setup` as an administrator. This creates a starter category, channels, a private mod-log channel, and the `Crystal Staff` and `Verified` roles. The new `#general` channel is hidden from @everyone and visible to the Verified role.
2. Run `/verify-setup channel:#welcome role:@Verified` to post the verification button. Select the channel you want the button in.
3. Run `/ticket-setup` to create a ticket category and post a ticket panel in the channel where you run the command. Optionally select an existing category and a ticket log channel.
4. Run `/suggestion-setup channel:#suggestions` to choose the suggestions channel. Members then use `/suggest`.
5. Run `/stats-setup` to create member, human and bot counters.
6. Optionally run `/role-panel` to post up to five self-assignable roles in a channel.
7. Run `/setup` for custom welcome/leave messages, `/autorole` for a join role, `/modlog` for moderation logs and `/automod` for anti-link/anti-spam.

Welcome and leave placeholders: `{user}`, `{server}`, and `{memberCount}`.

## Anti-raid
Use `/antiraid enabled:true threshold:8 window:10 lockdown:false` to trigger protection when the configured number of members join within the selected time window. If lockdown is enabled, the bot denies Send Messages to @everyone in text and announcement channels. This is an emergency lockdown and must be manually reviewed and reversed by an administrator in channel permissions after the incident; the bot does not automatically restore previous overwrites.

## Required bot permissions
View Channels, Send Messages, Embed Links, Read Message History, Manage Messages, Manage Channels, Manage Roles, Kick Members, Ban Members and Moderate Members. Keep the bot's highest role above every role it assigns. The bot also needs access to the channels where it posts panels and logs.

## Hosting and data
Set environment variables in your host dashboard. Attach a persistent volume to `./data` (or set `DATABASE_PATH` to a path on that volume). SQLite data is migrated by adding missing columns/tables; existing warnings, cases and server settings are retained. Do not commit your real `.env` file or share your bot token.

## Important release notes
- Enable the Server Members and Message Content privileged intents in the Developer Portal and ensure they are enabled in the code.
- Test every workflow in a private test server before selling or deploying to customers.
- Anti-raid lockdown changes @everyone channel overwrites. Review each affected channel and restore its intended permissions manually after a raid.
- Ticket staff access is granted to roles that have Manage Channels or Administrator permissions.
- Discord may not deliver message content when the bot lacks the required privileged intent or channel access.
- This repository has not yet been tested against a live Discord application/server. Validate permissions, command registration, persistent storage and every interaction before production use.

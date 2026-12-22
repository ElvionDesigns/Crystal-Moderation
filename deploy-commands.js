require("dotenv").config();
const {REST,Routes,SlashCommandBuilder,PermissionFlagsBits,ChannelType}=require("discord.js");
if(!process.env.DISCORD_TOKEN||!process.env.CLIENT_ID)throw new Error("Set DISCORD_TOKEN and CLIENT_ID in .env");
const C=PermissionFlagsBits;
const commands=[
new SlashCommandBuilder().setName("ping").setDescription("Check bot latency"),
new SlashCommandBuilder().setName("setup").setDescription("Configure welcome and leave messages for this server")
 .addChannelOption(o=>o.setName("welcome_channel").setDescription("Channel for new member welcomes").addChannelTypes(ChannelType.GuildText))
 .addChannelOption(o=>o.setName("leave_channel").setDescription("Channel for member leave messages").addChannelTypes(ChannelType.GuildText))
 .addStringOption(o=>o.setName("welcome_message").setDescription("Use {user}, {server}, {memberCount}").setMaxLength(1000))
 .addStringOption(o=>o.setName("leave_message").setDescription("Use {user}, {server}, {memberCount}").setMaxLength(1000))
 .setDefaultMemberPermissions(C.Administrator),
new SlashCommandBuilder().setName("autorole").setDescription("Set or disable the automatic join role")
 .addRoleOption(o=>o.setName("role").setDescription("Role to give new members; omit to disable")) 
 .setDefaultMemberPermissions(C.Administrator),
new SlashCommandBuilder().setName("ban").setDescription("Ban a member").addUserOption(o=>o.setName("member").setDescription("Member").setRequired(true)).addStringOption(o=>o.setName("reason").setDescription("Reason").setMaxLength(500)).addIntegerOption(o=>o.setName("delete_days").setDescription("Recent message days to delete (0-7)").setMinValue(0).setMaxValue(7)),
new SlashCommandBuilder().setName("kick").setDescription("Kick a member").addUserOption(o=>o.setName("member").setDescription("Member").setRequired(true)).addStringOption(o=>o.setName("reason").setDescription("Reason").setMaxLength(500)),
new SlashCommandBuilder().setName("timeout").setDescription("Timeout a member").addUserOption(o=>o.setName("member").setDescription("Member").setRequired(true)).addIntegerOption(o=>o.setName("minutes").setDescription("Duration in minutes (1-40320)").setRequired(true).setMinValue(1).setMaxValue(40320)).addStringOption(o=>o.setName("reason").setDescription("Reason").setMaxLength(500)),
new SlashCommandBuilder().setName("untimeout").setDescription("Remove a timeout").addUserOption(o=>o.setName("member").setDescription("Member").setRequired(true)).addStringOption(o=>o.setName("reason").setDescription("Reason").setMaxLength(500)),
new SlashCommandBuilder().setName("warn").setDescription("Warn a member").addUserOption(o=>o.setName("member").setDescription("Member").setRequired(true)).addStringOption(o=>o.setName("reason").setDescription("Reason").setRequired(true).setMaxLength(500)),
new SlashCommandBuilder().setName("warnings").setDescription("View a member's warnings").addUserOption(o=>o.setName("member").setDescription("Member").setRequired(true)),
new SlashCommandBuilder().setName("clearwarnings").setDescription("Clear a member's warnings").addUserOption(o=>o.setName("member").setDescription("Member").setRequired(true)),
new SlashCommandBuilder().setName("case").setDescription("View a member's recent cases").addUserOption(o=>o.setName("member").setDescription("Member").setRequired(true)),
new SlashCommandBuilder().setName("purge").setDescription("Delete up to 100 messages").addIntegerOption(o=>o.setName("amount").setDescription("Amount").setRequired(true).setMinValue(1).setMaxValue(100)).addUserOption(o=>o.setName("member").setDescription("Only this member's messages")),
new SlashCommandBuilder().setName("slowmode").setDescription("Set channel slowmode").addIntegerOption(o=>o.setName("seconds").setDescription("0-21600 seconds").setRequired(true).setMinValue(0).setMaxValue(21600)),
new SlashCommandBuilder().setName("lock").setDescription("Lock this channel").addStringOption(o=>o.setName("reason").setDescription("Reason").setMaxLength(300)),
new SlashCommandBuilder().setName("unlock").setDescription("Unlock this channel").addStringOption(o=>o.setName("reason").setDescription("Reason").setMaxLength(300)),
new SlashCommandBuilder().setName("modlog").setDescription("Set moderation log channel").addChannelOption(o=>o.setName("channel").setDescription("Log channel").addChannelTypes(ChannelType.GuildText).setRequired(true)).setDefaultMemberPermissions(C.Administrator),
new SlashCommandBuilder().setName("automod").setDescription("Configure automatic moderation").addBooleanOption(o=>o.setName("enabled").setDescription("Enable AutoMod").setRequired(true)).addBooleanOption(o=>o.setName("anti_link").setDescription("Block links").setRequired(true)).addBooleanOption(o=>o.setName("anti_spam").setDescription("Detect spam").setRequired(true)).setDefaultMemberPermissions(C.Administrator)
].map(x=>x.toJSON());
(async()=>{const rest=new REST({version:"10"}).setToken(process.env.DISCORD_TOKEN);const route=process.env.GUILD_ID?Routes.applicationGuildCommands(process.env.CLIENT_ID,process.env.GUILD_ID):Routes.applicationCommands(process.env.CLIENT_ID);await rest.put(route,{body:commands});console.log("Registered "+commands.length+" Crystal Moderation commands.");})().catch(e=>{console.error(e);process.exit(1);});

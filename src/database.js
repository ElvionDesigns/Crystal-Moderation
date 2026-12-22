const fs = require("node:fs");
const path = require("node:path");
const Database = require("better-sqlite3");
const file = process.env.DATABASE_PATH || "./data/crystal.sqlite";
fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
const db = new Database(file);
db.pragma("journal_mode = WAL");
db.exec(`
CREATE TABLE IF NOT EXISTS settings(
 guild_id TEXT PRIMARY KEY, log_channel_id TEXT, automod INTEGER NOT NULL DEFAULT 0,
 anti_link INTEGER NOT NULL DEFAULT 0, anti_spam INTEGER NOT NULL DEFAULT 0,
 welcome_channel_id TEXT, leave_channel_id TEXT, autorole_id TEXT,
 welcome_message TEXT, leave_message TEXT,
 verify_channel_id TEXT, verify_role_id TEXT, ticket_category_id TEXT,
 ticket_log_channel_id TEXT, suggestion_channel_id TEXT,
 raid_protection INTEGER NOT NULL DEFAULT 0, raid_threshold INTEGER NOT NULL DEFAULT 8,
 raid_window INTEGER NOT NULL DEFAULT 10, raid_lockdown INTEGER NOT NULL DEFAULT 0,
 stats_category_id TEXT, member_count_channel_id TEXT, bot_count_channel_id TEXT,
 human_count_channel_id TEXT
);
CREATE TABLE IF NOT EXISTS cases(id INTEGER PRIMARY KEY AUTOINCREMENT,guild_id TEXT,target_id TEXT,moderator_id TEXT,action TEXT,reason TEXT,created_at INTEGER);
CREATE TABLE IF NOT EXISTS warnings(id INTEGER PRIMARY KEY AUTOINCREMENT,guild_id TEXT,target_id TEXT,moderator_id TEXT,reason TEXT,created_at INTEGER);
CREATE TABLE IF NOT EXISTS tickets(id INTEGER PRIMARY KEY AUTOINCREMENT,guild_id TEXT,channel_id TEXT,user_id TEXT,status TEXT NOT NULL DEFAULT 'open',created_at INTEGER);
CREATE TABLE IF NOT EXISTS suggestions(id INTEGER PRIMARY KEY AUTOINCREMENT,guild_id TEXT,message_id TEXT,user_id TEXT,status TEXT NOT NULL DEFAULT 'pending',created_at INTEGER);
CREATE TABLE IF NOT EXISTS role_buttons(guild_id TEXT,message_id TEXT,button_id TEXT,role_id TEXT,PRIMARY KEY(guild_id,message_id,button_id));
`);
const existing = new Set(db.prepare("PRAGMA table_info(settings)").all().map(c => c.name));
const columns = {
 log_channel_id:"TEXT", automod:"INTEGER NOT NULL DEFAULT 0", anti_link:"INTEGER NOT NULL DEFAULT 0", anti_spam:"INTEGER NOT NULL DEFAULT 0",
 welcome_channel_id:"TEXT", leave_channel_id:"TEXT", autorole_id:"TEXT", welcome_message:"TEXT", leave_message:"TEXT",
 verify_channel_id:"TEXT", verify_role_id:"TEXT", ticket_category_id:"TEXT", ticket_log_channel_id:"TEXT",
 suggestion_channel_id:"TEXT", raid_protection:"INTEGER NOT NULL DEFAULT 0", raid_threshold:"INTEGER NOT NULL DEFAULT 8",
 raid_window:"INTEGER NOT NULL DEFAULT 10", raid_lockdown:"INTEGER NOT NULL DEFAULT 0", stats_category_id:"TEXT",
 member_count_channel_id:"TEXT", bot_count_channel_id:"TEXT", human_count_channel_id:"TEXT"
};
for (const [name,type] of Object.entries(columns)) if(!existing.has(name)) db.exec("ALTER TABLE settings ADD COLUMN "+name+" "+type);
const q = {
 ensure:db.prepare("INSERT OR IGNORE INTO settings(guild_id) VALUES(?)"),
 settings:db.prepare("SELECT * FROM settings WHERE guild_id=?"),
 log:db.prepare("UPDATE settings SET log_channel_id=? WHERE guild_id=?"),
 setup:db.prepare("UPDATE settings SET welcome_channel_id=COALESCE(?,welcome_channel_id),leave_channel_id=COALESCE(?,leave_channel_id),welcome_message=COALESCE(?,welcome_message),leave_message=COALESCE(?,leave_message) WHERE guild_id=?"),
 autorole:db.prepare("UPDATE settings SET autorole_id=? WHERE guild_id=?"),
 automod:db.prepare("UPDATE settings SET automod=?,anti_link=?,anti_spam=? WHERE guild_id=?"),
 verify:db.prepare("UPDATE settings SET verify_channel_id=?,verify_role_id=? WHERE guild_id=?"),
 tickets:db.prepare("UPDATE settings SET ticket_category_id=?,ticket_log_channel_id=? WHERE guild_id=?"),
 suggestions:db.prepare("UPDATE settings SET suggestion_channel_id=? WHERE guild_id=?"),
 raid:db.prepare("UPDATE settings SET raid_protection=?,raid_threshold=?,raid_window=?,raid_lockdown=? WHERE guild_id=?"),
 stats:db.prepare("UPDATE settings SET stats_category_id=?,member_count_channel_id=?,bot_count_channel_id=?,human_count_channel_id=? WHERE guild_id=?"),
 warn:db.prepare("INSERT INTO warnings(guild_id,target_id,moderator_id,reason,created_at) VALUES(?,?,?,?,?)"),
 warnings:db.prepare("SELECT * FROM warnings WHERE guild_id=? AND target_id=? ORDER BY id DESC LIMIT 10"),
 clear:db.prepare("DELETE FROM warnings WHERE guild_id=? AND target_id=?"),
 case:db.prepare("INSERT INTO cases(guild_id,target_id,moderator_id,action,reason,created_at) VALUES(?,?,?,?,?,?)"),
 cases:db.prepare("SELECT * FROM cases WHERE guild_id=? AND target_id=? ORDER BY id DESC LIMIT 10"),
 ticketCreate:db.prepare("INSERT INTO tickets(guild_id,channel_id,user_id,status,created_at) VALUES(?,?,?,'open',?)"),
 ticketByChannel:db.prepare("SELECT * FROM tickets WHERE channel_id=? AND guild_id=?"),
 ticketClose:db.prepare("UPDATE tickets SET status='closed' WHERE channel_id=? AND guild_id=?"),
 ticketOpen:db.prepare("SELECT * FROM tickets WHERE guild_id=? AND user_id=? AND status='open'"),
 suggestionCreate:db.prepare("INSERT INTO suggestions(guild_id,message_id,user_id,status,created_at) VALUES(?,?,?,'pending',?)"),
 suggestionStatus:db.prepare("UPDATE suggestions SET status=? WHERE message_id=? AND guild_id=?"),
 roleButton:db.prepare("INSERT OR REPLACE INTO role_buttons(guild_id,message_id,button_id,role_id) VALUES(?,?,?,?)"),
 roleButtonGet:db.prepare("SELECT role_id FROM role_buttons WHERE guild_id=? AND message_id=? AND button_id=?"),
 roleButtonsDelete:db.prepare("DELETE FROM role_buttons WHERE guild_id=? AND message_id=?")
};
function settings(id){q.ensure.run(id);return q.settings.get(id);}
function addCase(g,t,m,a,r){return q.case.run(g,t,m,a,r,Date.now()).lastInsertRowid;}
module.exports={q,settings,addCase};

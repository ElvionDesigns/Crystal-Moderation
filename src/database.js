const fs = require("node:fs");
const path = require("node:path");
const Database = require("better-sqlite3");
const file = process.env.DATABASE_PATH || "./data/crystal.sqlite";
fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
const db = new Database(file);
db.pragma("journal_mode = WAL");
db.exec(`
CREATE TABLE IF NOT EXISTS settings(guild_id TEXT PRIMARY KEY, log_channel_id TEXT, automod INTEGER NOT NULL DEFAULT 0, anti_link INTEGER NOT NULL DEFAULT 0, anti_spam INTEGER NOT NULL DEFAULT 0, welcome_channel_id TEXT, leave_channel_id TEXT, autorole_id TEXT, welcome_message TEXT, leave_message TEXT);
CREATE TABLE IF NOT EXISTS cases(id INTEGER PRIMARY KEY AUTOINCREMENT,guild_id TEXT,target_id TEXT,moderator_id TEXT,action TEXT,reason TEXT,created_at INTEGER);
CREATE TABLE IF NOT EXISTS warnings(id INTEGER PRIMARY KEY AUTOINCREMENT,guild_id TEXT,target_id TEXT,moderator_id TEXT,reason TEXT,created_at INTEGER);
`);
// Upgrade existing customer databases without deleting their settings or moderation history.
const existing = new Set(db.prepare("PRAGMA table_info(settings)").all().map(column => column.name));
for (const [name, type] of [
 ["welcome_channel_id","TEXT"], ["leave_channel_id","TEXT"], ["autorole_id","TEXT"],
 ["welcome_message","TEXT"], ["leave_message","TEXT"]
]) {
 if (!existing.has(name)) db.exec("ALTER TABLE settings ADD COLUMN " + name + " " + type);
}
const q = {
 ensure: db.prepare("INSERT OR IGNORE INTO settings(guild_id) VALUES(?)"),
 settings: db.prepare("SELECT * FROM settings WHERE guild_id=?"),
 log: db.prepare("UPDATE settings SET log_channel_id=? WHERE guild_id=?"),
 setup: db.prepare("UPDATE settings SET welcome_channel_id=COALESCE(?,welcome_channel_id), leave_channel_id=COALESCE(?,leave_channel_id), welcome_message=COALESCE(?,welcome_message), leave_message=COALESCE(?,leave_message) WHERE guild_id=?"),
 autorole: db.prepare("UPDATE settings SET autorole_id=? WHERE guild_id=?"),
 automod: db.prepare("UPDATE settings SET automod=?,anti_link=?,anti_spam=? WHERE guild_id=?"),
 warn: db.prepare("INSERT INTO warnings(guild_id,target_id,moderator_id,reason,created_at) VALUES(?,?,?,?,?)"),
 warnings: db.prepare("SELECT * FROM warnings WHERE guild_id=? AND target_id=? ORDER BY id DESC LIMIT 10"),
 clear: db.prepare("DELETE FROM warnings WHERE guild_id=? AND target_id=?"),
 case: db.prepare("INSERT INTO cases(guild_id,target_id,moderator_id,action,reason,created_at) VALUES(?,?,?,?,?,?)"),
 cases: db.prepare("SELECT * FROM cases WHERE guild_id=? AND target_id=? ORDER BY id DESC LIMIT 10")
};
function settings(id){q.ensure.run(id);return q.settings.get(id);}
function addCase(g,t,m,a,r){return q.case.run(g,t,m,a,r,Date.now()).lastInsertRowid;}
module.exports={q,settings,addCase};

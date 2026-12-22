require("dotenv").config();
const {Client,GatewayIntentBits,PermissionFlagsBits,EmbedBuilder,Events}=require("discord.js");
const {q,settings,addCase}=require("./database");
if(!process.env.DISCORD_TOKEN) throw new Error("DISCORD_TOKEN missing");
const client=new Client({intents:[GatewayIntentBits.Guilds,GatewayIntentBits.GuildMembers,GatewayIntentBits.GuildMessages,GatewayIntentBits.MessageContent]});
const spam=new Map();
const E=(title,description,color=0x5865F2)=>new EmbedBuilder().setColor(color).setTitle(title).setDescription(description).setTimestamp().setFooter({text:"Crystal Moderation • Crystal Designs"});
require("./features").install(client);
const allowed=(i,p)=>i.memberPermissions?.has(p);
async function send(i,content){return i.reply({content,ephemeral:true}).catch(()=>null);}
async function log(g,action,target,moderator,reason,id){
 const s=settings(g.id); if(!s.log_channel_id)return;
 const ch=await g.channels.fetch(s.log_channel_id).catch(()=>null); if(!ch?.isTextBased())return;
 await ch.send({embeds:[E("Case #"+id+" • "+action,"**Member:** "+target.tag+" ("+target.id+")\n**Moderator:** <@"+moderator.id+">\n**Reason:** "+reason)]}).catch(()=>null);
}
async function hierarchy(i,m,p){
 const bot=i.guild.members.me;
 const actor=await i.guild.members.fetch(i.user.id).catch(()=>null);
 if(!actor)return "I could not verify your server membership.";
 if(m.id===i.guild.ownerId)return "The server owner cannot be moderated.";
 if(m.id===i.user.id)return "You cannot moderate yourself.";
 if(i.user.id!==i.guild.ownerId&&m.roles.highest.position>=actor.roles.highest.position)return "Your highest role must be above the target's highest role.";
 if(m.roles.highest.position>=bot.roles.highest.position)return "My highest role must be above the target's highest role.";
 if(!bot.permissions.has(p))return "I am missing the required bot permission.";
 return null;
}
async function record(i,a,u,r){const id=addCase(i.guildId,u.id,i.user.id,a,r);await log(i.guild,a,u,i.user,r,id);return id;}
client.once(Events.ClientReady,c=>console.log("Crystal Moderation online as "+c.user.tag));
client.on(Events.GuildCreate,async g=>{settings(g.id);const owner=await g.fetchOwner().catch(()=>null);if(owner)owner.send({embeds:[E("Thanks for adding Crystal Moderation","Run /modlog to configure your log channel and /automod to enable protection.")] }).catch(()=>null);});
client.on(Events.GuildMemberAdd,async member=>{
 const cfg=settings(member.guild.id);
 if(cfg.autorole_id){
  const role=await member.guild.roles.fetch(cfg.autorole_id).catch(()=>null);
  const me=member.guild.members.me;
  if(role&&me?.permissions.has(PermissionFlagsBits.ManageRoles)&&role.position<me.roles.highest.position)
   await member.roles.add(role,"Crystal Moderation automatic join role").catch(err=>console.error("Autorole failed:",err.message));
 }
 if(cfg.welcome_channel_id){
  const channel=await member.guild.channels.fetch(cfg.welcome_channel_id).catch(()=>null);
  if(channel?.isTextBased()){
   const template=cfg.welcome_message||"Welcome {user} to **{server}**! You are member #{memberCount}.";
   const message=template.replaceAll("{user}",member.toString()).replaceAll("{server}",member.guild.name).replaceAll("{memberCount}",String(member.guild.memberCount));
   await channel.send({embeds:[E("Welcome!",message,0x57F287)],allowedMentions:{users:[member.id]}}).catch(()=>null);
  }
 }
});
client.on(Events.GuildMemberRemove,async member=>{
 const cfg=settings(member.guild.id);
 if(!cfg.leave_channel_id)return;
 const channel=await member.guild.channels.fetch(cfg.leave_channel_id).catch(()=>null);
 if(!channel?.isTextBased())return;
 const template=cfg.leave_message||"**{user}** has left **{server}**. We now have {memberCount} members.";
 const message=template.replaceAll("{user}",member.user.tag).replaceAll("{server}",member.guild.name).replaceAll("{memberCount}",String(member.guild.memberCount));
 await channel.send({embeds:[E("Member left",message,0xED4245)],allowedMentions:{parse:[]}}).catch(()=>null);
});
client.on(Events.InteractionCreate,async i=>{
 if(!i.isChatInputCommand()||!i.guild)return;
 const n=i.commandName,reason=i.options.getString("reason")||"No reason provided";
 try{
  if(n==="ping")return send(i,"Pong! "+client.ws.ping+"ms");
  if(n==="setup"){
   if(!allowed(i,PermissionFlagsBits.Administrator))return send(i,"Administrator permission required.");
   settings(i.guildId);
   const welcome=i.options.getChannel("welcome_channel");
   const leave=i.options.getChannel("leave_channel");
   const welcomeText=i.options.getString("welcome_message");
   const leaveText=i.options.getString("leave_message");
   q.setup.run(welcome?.id??null,leave?.id??null,welcomeText,leaveText,i.guildId);
   const current=settings(i.guildId);
   return send(i,"**Crystal Moderation setup saved.**\nWelcome channel: "+(current.welcome_channel_id?"<#"+current.welcome_channel_id+">":"Not configured")+"\nLeave channel: "+(current.leave_channel_id?"<#"+current.leave_channel_id+">":"Not configured")+"\nAuto role: "+(current.autorole_id?"<@&"+current.autorole_id+">":"Not configured")+"\nLog channel: "+(current.log_channel_id?"<#"+current.log_channel_id+">":"Not configured")+"\n\nUse /autorole role to configure automatic roles. Use /modlog to set moderation logs.");
  }
  if(n==="autorole"){
   if(!allowed(i,PermissionFlagsBits.Administrator))return send(i,"Administrator permission required.");
   const role=i.options.getRole("role");
   const me=i.guild.members.me;
   if(role){
    if(role.id===i.guild.id||role.managed)return send(i,"That role cannot be assigned automatically.");
    if(role.position>=me.roles.highest.position)return send(i,"Move my bot role above the autorole before configuring it.");
    if(!me.permissions.has(PermissionFlagsBits.ManageRoles))return send(i,"I need the Manage Roles permission.");
    q.autorole.run(role.id,i.guildId);
    return send(i,"Automatic role saved: <@&"+role.id+">. New members will receive it when they join.");
   }
   q.autorole.run(null,i.guildId);
   return send(i,"Automatic role has been disabled.");
  }
  if(n==="modlog"){if(!allowed(i,PermissionFlagsBits.Administrator))return send(i,"Administrator permission required.");const c=i.options.getChannel("channel");q.log.run(c.id,i.guildId);return send(i,"Moderation logs will be sent to "+c+".");}
  if(n==="automod"){if(!allowed(i,PermissionFlagsBits.Administrator))return send(i,"Administrator permission required.");const a=i.options.getBoolean("enabled"),l=i.options.getBoolean("anti_link"),s=i.options.getBoolean("anti_spam");q.automod.run(+a,+l,+s,i.guildId);return send(i,"AutoMod settings saved. Overall: **"+(a?"On":"Off")+"** • Anti-link: **"+(l?"On":"Off")+"** • Anti-spam: **"+(s?"On":"Off")+"**");}
  if(["ban","kick","timeout","untimeout","warn","warnings","clearwarnings","case"].includes(n)){
   const u=i.options.getUser("member",true),m=await i.guild.members.fetch(u.id).catch(()=>null);
   const permission=n==="ban"?PermissionFlagsBits.BanMembers:n==="kick"?PermissionFlagsBits.KickMembers:PermissionFlagsBits.ModerateMembers;
   if(!allowed(i,permission))return send(i,"You do not have permission to use this command.");
   if(n==="warnings"){const rows=q.warnings.all(i.guildId,u.id);return send(i,rows.length?rows.map(w=>"**#"+w.id+"** <t:"+Math.floor(w.created_at/1000)+":R> — "+w.reason+" (by <@"+w.moderator_id+">)").join("\n"):"No warnings found.");}
   if(n==="case"){const rows=q.cases.all(i.guildId,u.id);return send(i,rows.length?rows.map(w=>"**#"+w.id+" • "+w.action+"** <t:"+Math.floor(w.created_at/1000)+":R> — "+w.reason).join("\n"):"No cases found.");}
   if(n==="clearwarnings"){q.clear.run(i.guildId,u.id);const id=await record(i,"CLEAR WARNINGS",u,"Warnings cleared");return send(i,"Warnings cleared. Case #"+id+".");}
   if(n==="warn"){const why=i.options.getString("reason",true);q.warn.run(i.guildId,u.id,i.user.id,why,Date.now());const id=await record(i,"WARN",u,why);u.send({embeds:[E("You received a warning","Server: **"+i.guild.name+"**\nReason: "+why+"\nCase #"+id,0xF1C40F)]}).catch(()=>null);return send(i,"⚠️ "+u.tag+" has been warned. Case #"+id+".");}
   if(!m)return send(i,"That member is not in this server.");
   const p=n==="ban"?PermissionFlagsBits.BanMembers:n==="kick"?PermissionFlagsBits.KickMembers:PermissionFlagsBits.ModerateMembers;
   const problem=await hierarchy(i,m,p);if(problem)return send(i,problem);
   if(n==="ban"){const days=i.options.getInteger("delete_days")||0;await m.ban({reason:"Moderator: "+i.user.tag+" | "+reason,deleteMessageSeconds:days*86400});}
   if(n==="kick")await m.kick("Moderator: "+i.user.tag+" | "+reason);
   if(n==="timeout")await m.timeout(i.options.getInteger("minutes",true)*60000,"Moderator: "+i.user.tag+" | "+reason);
   if(n==="untimeout")await m.timeout(null,"Moderator: "+i.user.tag+" | "+reason);
   const id=await record(i,n.toUpperCase(),u,reason);
   u.send({embeds:[E("Moderation action: "+n,"Server: **"+i.guild.name+"**\nReason: "+reason+"\nCase #"+id)]}).catch(()=>null);
   return send(i,"Successfully completed **"+n.toUpperCase()+"** for "+u.tag+". Case #"+id+".");
  }
  if(n==="purge"){if(!allowed(i,PermissionFlagsBits.ManageMessages))return send(i,"Manage Messages permission required.");const amount=i.options.getInteger("amount"),u=i.options.getUser("member"),msgs=await i.channel.messages.fetch({limit:100}),picked=msgs.filter(x=>!x.pinned&&(!u||x.author.id===u.id)).first(amount),deleted=await i.channel.bulkDelete(picked,true);return send(i,"Deleted **"+deleted.size+"** message(s). Messages older than 14 days are skipped.");}
  if(n==="slowmode"){if(!allowed(i,PermissionFlagsBits.ManageChannels))return send(i,"Manage Channels permission required.");const s=i.options.getInteger("seconds");await i.channel.setRateLimitPerUser(s);return send(i,"Slowmode set to **"+s+" seconds**.");}
  if(n==="lock"||n==="unlock"){if(!allowed(i,PermissionFlagsBits.ManageChannels))return send(i,"Manage Channels permission required.");await i.channel.permissionOverwrites.edit(i.guild.roles.everyone,{SendMessages:n==="unlock"?null:false},{reason:reason});const id=await record(i,n.toUpperCase(),i.user,reason);return send(i,"Channel "+(n==="lock"?"locked":"unlocked")+". Case #"+id+".");}
 }catch(e){console.error("Command error",e);return send(i,"Command failed. Check the bot's permissions, role position and console logs.");}
});
client.on(Events.MessageCreate,async m=>{
 if(!m.guild||m.author.bot)return;const s=settings(m.guild.id);if(!s.automod||m.member?.permissions.has(PermissionFlagsBits.ManageMessages))return;
 const now=Date.now(),key=m.guild.id+":"+m.author.id,arr=(spam.get(key)||[]).filter(t=>now-t<5000);arr.push(now);spam.set(key,arr);
 if(s.anti_link&&/(https?:\/\/|discord\.gg\/)/i.test(m.content)){await m.delete().catch(()=>null);const id=addCase(m.guild.id,m.author.id,client.user.id,"AUTO-MOD LINK","Blocked link");await log(m.guild,"AUTO-MOD LINK",m.author,client.user,"Blocked link",id);return;}
 if(s.anti_spam&&arr.length>=5){spam.set(key,[]);await m.member.timeout(60000,"Crystal AutoMod: spam").catch(()=>null);const id=addCase(m.guild.id,m.author.id,client.user.id,"AUTO-MOD SPAM","Message spam");await log(m.guild,"AUTO-MOD SPAM",m.author,client.user,"Message spam",id);}
});
client.on(Events.MessageDelete,async m=>{if(!m.guild||!m.author||m.author.bot)return;const s=settings(m.guild.id);if(!s.log_channel_id)return;const c=await m.guild.channels.fetch(s.log_channel_id).catch(()=>null);if(c?.isTextBased())c.send({embeds:[E("Message deleted","**User:** "+m.author.tag+"\n**Channel:** <#"+m.channelId+">\n**Content:** "+(m.content||"Unavailable").slice(0,1200),0xE74C3C)]}).catch(()=>null);});
client.on(Events.MessageUpdate,async(a,b)=>{if(!b.guild||!b.author||b.author.bot||a.content===b.content)return;const s=settings(b.guild.id);if(!s.log_channel_id)return;const c=await b.guild.channels.fetch(s.log_channel_id).catch(()=>null);if(c?.isTextBased())c.send({embeds:[E("Message edited","**User:** "+b.author.tag+"\n**Channel:** <#"+b.channelId+">\n**Before:** "+(a.content||"Unavailable").slice(0,500)+"\n**After:** "+(b.content||"Unavailable").slice(0,500)+"\n"+b.url,0xF1C40F)]}).catch(()=>null);});
client.login(process.env.DISCORD_TOKEN);

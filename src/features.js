const {Events,PermissionFlagsBits,ChannelType,EmbedBuilder,ActionRowBuilder,ButtonBuilder,ButtonStyle}=require("discord.js");
const {q,settings}=require("./database");
const brand="Crystal Moderation • Crystal Designs";
const E=(t,d,c=0x5865F2)=>new EmbedBuilder().setColor(c).setTitle(t).setDescription(d).setTimestamp().setFooter({text:brand});
const admin=i=>i.memberPermissions?.has(PermissionFlagsBits.Administrator);
const reply=(i,s)=>i.reply({content:s,ephemeral:true}).catch(()=>null);
const isText=c=>c&&c.type===ChannelType.GuildText;
const joins=new Map();
async function stats(g){
 const s=settings(g.id), members=await g.members.fetch().catch(()=>g.members.cache);
 const bots=members.filter(m=>m.user.bot).size, humans=g.memberCount-bots;
 for(const [id,name] of [[s.member_count_channel_id,"Members: "+g.memberCount],[s.bot_count_channel_id,"Bots: "+bots],[s.human_count_channel_id,"Humans: "+humans]]){
  if(!id)continue;const c=await g.channels.fetch(id).catch(()=>null);if(c&&c.name!==name)await c.setName(name).catch(()=>null);
 }
}
async function lockServer(g){
 const channels=await g.channels.fetch();
 for(const c of channels.values())if(c&&[ChannelType.GuildText,ChannelType.GuildAnnouncement].includes(c.type))await c.permissionOverwrites.edit(g.roles.everyone,{SendMessages:false},{reason:"Crystal anti-raid lockdown"}).catch(()=>null);
}
function install(client){
 client.once(Events.ClientReady,async c=>{for(const g of c.guilds.cache.values())await stats(g);});
 client.on(Events.GuildMemberAdd,async m=>{
  const s=settings(m.guild.id),now=Date.now(),a=(joins.get(m.guild.id)||[]).filter(t=>now-t<s.raid_window*1000);a.push(now);joins.set(m.guild.id,a);
  if(s.raid_protection&&a.length>=s.raid_threshold){joins.set(m.guild.id,[]);if(s.raid_lockdown)await lockServer(m.guild);const l=s.log_channel_id&&await m.guild.channels.fetch(s.log_channel_id).catch(()=>null);if(isText(l))await l.send({embeds:[E("Anti-raid triggered",a.length+" joins detected within "+s.raid_window+" seconds. "+(s.raid_lockdown?"Text channels have been locked for @everyone.":"Please review recent joins."),0xED4245)]}).catch(()=>null);}
  const cfg=settings(m.guild.id);
  if(cfg.verify_role_id){/* verification is button-based; no automatic role assignment */}
  await stats(m.guild);
 });
 client.on(Events.GuildMemberRemove,m=>stats(m.guild));
 client.on(Events.GuildCreate,g=>{settings(g.id);stats(g);});
 client.on(Events.InteractionCreate,async i=>{
  try{
   if(i.isButton()){
    const id=i.customId;
    if(id==="crystal_verify"){
     const s=settings(i.guildId),r=s.verify_role_id&&await i.guild.roles.fetch(s.verify_role_id).catch(()=>null);
     if(!r)return reply(i,"Verification is not configured. Contact an administrator.");
     if(i.member.roles.cache.has(r.id))return reply(i,"You are already verified.");
     await i.member.roles.add(r,"Crystal Moderation verification");return reply(i,"Verified successfully. Welcome!");
    }
    if(id==="crystal_ticket_open"){
     const s=settings(i.guildId);if(!s.ticket_category_id)return reply(i,"Tickets are not configured.");
     const old=q.ticketOpen.get(i.guildId,i.user.id);if(old)return reply(i,"You already have an open ticket: <#"+old.channel_id+">");
     const cat=await i.guild.channels.fetch(s.ticket_category_id).catch(()=>null);if(!cat)return reply(i,"Ticket category missing. Ask an administrator to rerun /ticket-setup.");
     await i.deferReply({ephemeral:true});
     const staffOverwrites=i.guild.roles.cache.filter(r=>r.permissions.has(PermissionFlagsBits.ManageChannels)||r.permissions.has(PermissionFlagsBits.Administrator)).map(r=>({id:r.id,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory]}));
     const ch=await i.guild.channels.create({name:"ticket-"+i.user.username.toLowerCase().replace(/[^a-z0-9-]/g,"").slice(0,16),type:ChannelType.GuildText,parent:cat.id,permissionOverwrites:[{id:i.guild.roles.everyone.id,deny:[PermissionFlagsBits.ViewChannel]},{id:i.user.id,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory,PermissionFlagsBits.AttachFiles]},{id:i.client.user.id,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory,PermissionFlagsBits.ManageChannels]},...staffOverwrites]});
     q.ticketCreate.run(i.guildId,ch.id,i.user.id,Date.now());
     const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("crystal_ticket_close").setLabel("Close ticket").setStyle(ButtonStyle.Danger));
     await ch.send({content:"Hello <@"+i.user.id+">. Describe your issue and a staff member will help.",components:[row]});return i.editReply({content:"Ticket created: "+ch});
    }
    if(id==="crystal_ticket_close"){
     const t=q.ticketByChannel.get(i.channelId,i.guildId);if(!t)return reply(i,"This is not an active ticket.");
     const staff=i.memberPermissions?.has(PermissionFlagsBits.ManageChannels)||admin(i);if(t.user_id!==i.user.id&&!staff)return reply(i,"Only the ticket creator or staff can close this ticket.");
     q.ticketClose.run(i.channelId,i.guildId);const s=settings(i.guildId),l=s.ticket_log_channel_id&&await i.guild.channels.fetch(s.ticket_log_channel_id).catch(()=>null);
     if(isText(l))await l.send({embeds:[E("Ticket closed","Channel: #"+i.channel.name+"\nCreated by: <@"+t.user_id+">\nClosed by: <@"+i.user.id+">")]}).catch(()=>null);
     await reply(i,"Ticket closed. Channel will be deleted shortly.");setTimeout(()=>i.channel.delete("Ticket closed").catch(()=>null),5000);return;
    }
    if(id.startsWith("cr_role_")){
     const roleId=q.roleButtonGet.get(i.guildId,i.message.id,id)?.role_id;if(!roleId)return reply(i,"Role panel not found.");
     const r=await i.guild.roles.fetch(roleId).catch(()=>null);if(!r||r.managed||r.position>=i.guild.members.me.roles.highest.position)return reply(i,"That role cannot currently be assigned.");
     if(i.member.roles.cache.has(r.id)){await i.member.roles.remove(r);return reply(i,"Removed "+r.name+".");}
     await i.member.roles.add(r);return reply(i,"Added "+r.name+".");
    }
    if(id.startsWith("cr_suggestion_")){
     if(!admin(i)&&!i.memberPermissions?.has(PermissionFlagsBits.ManageMessages))return reply(i,"Manage Messages permission required.");
     const parts=id.split("_"),action=parts[2],mid=parts.slice(3).join("_"),status=action==="approve"?"approved":"declined";
     q.suggestionStatus.run(status,mid,i.guildId);const msg=await i.channel.messages.fetch(mid).catch(()=>null);
     if(msg&&msg.embeds[0])await msg.edit({embeds:[EmbedBuilder.from(msg.embeds[0]).setColor(status==="approved"?0x57F287:0xED4245).addFields({name:"Status",value:status.toUpperCase()})],components:[]}).catch(()=>null);
     return reply(i,"Suggestion "+status+".");
    }
    return;
   }
   if(!i.isChatInputCommand()||!i.guild)return;
   const n=i.commandName;
   if(n==="server-setup"){
    if(!admin(i))return reply(i,"Administrator permission required.");await i.deferReply({ephemeral:true});
    if(i.guild.channels.cache.some(c=>c.type===ChannelType.GuildCategory&&c.name==="CRYSTAL • SERVER"))return i.editReply("Crystal starter layout already exists. Remove or rename it before running setup again.");
    const cat=await i.guild.channels.create({name:"CRYSTAL • SERVER",type:ChannelType.GuildCategory});
    const rules=await i.guild.channels.create({name:"rules",type:ChannelType.GuildText,parent:cat.id});
    const announcements=await i.guild.channels.create({name:"announcements",type:ChannelType.GuildText,parent:cat.id});
    const welcome=await i.guild.channels.create({name:"welcome",type:ChannelType.GuildText,parent:cat.id});
    const general=await i.guild.channels.create({name:"general",type:ChannelType.GuildText,parent:cat.id});
    const logs=await i.guild.channels.create({name:"mod-logs",type:ChannelType.GuildText,parent:cat.id,permissionOverwrites:[{id:i.guild.roles.everyone.id,deny:[PermissionFlagsBits.ViewChannel]}]});
    const staff=await i.guild.roles.create({name:"Crystal Staff",color:0x5865F2,reason:"Crystal Moderation starter setup"});
    const verified=await i.guild.roles.create({name:"Verified",color:0x57F287,reason:"Crystal Moderation starter setup"});
    await general.permissionOverwrites.edit(i.guild.roles.everyone,{ViewChannel:false});
    await general.permissionOverwrites.edit(verified,{ViewChannel:true,SendMessages:true,ReadMessageHistory:true});
    q.log.run(logs.id,i.guildId);q.setup.run(welcome.id,null,null,null,i.guildId);
    await rules.send({embeds:[E("Server rules","1. Be respectful.\n2. No spam or malicious links.\n3. Follow Discord Terms of Service.\n4. Respect staff instructions.")]});
    await welcome.send({embeds:[E("Welcome","Welcome! Read #rules and complete verification to access the server.")]});
    return i.editReply("Created "+cat+" with "+rules+", "+announcements+", "+welcome+", "+general+" and private "+logs+". Created roles "+staff+" and "+verified+". Next run /verify-setup, /ticket-setup and /stats-setup.");
   }
   if(n==="verify-setup"){
    if(!admin(i))return reply(i,"Administrator permission required.");const c=i.options.getChannel("channel"),r=i.options.getRole("role"),me=i.guild.members.me;
    if(r.managed||r.id===i.guild.id||r.position>=me.roles.highest.position)return reply(i,"Choose a normal role below the bot's highest role.");
    q.verify.run(c.id,r.id,i.guildId);const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("crystal_verify").setLabel("Verify").setStyle(ButtonStyle.Success).setEmoji("✅"));
    await c.send({embeds:[E("Server verification","Press the button below to receive the verified role and access the server.")],components:[row]});return reply(i,"Verification panel posted in "+c+".");
   }
   if(n==="ticket-setup"){
    if(!admin(i))return reply(i,"Administrator permission required.");await i.deferReply({ephemeral:true});
    let cat=i.options.getChannel("category");if(!cat)cat=await i.guild.channels.create({name:"TICKETS",type:ChannelType.GuildCategory});if(cat.type!==ChannelType.GuildCategory)return i.editReply("Select a category channel.");
    const log=i.options.getChannel("log_channel");q.tickets.run(cat.id,log?.id||null,i.guildId);
    const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("crystal_ticket_open").setLabel("Open a ticket").setStyle(ButtonStyle.Primary).setEmoji("🎫"));
    await i.channel.send({embeds:[E("Need help?","Press **Open a ticket** to create a private support channel.")],components:[row]});return i.editReply("Ticket system configured and panel posted here.");
   }
   if(n==="suggestion-setup"){if(!admin(i))return reply(i,"Administrator permission required.");const c=i.options.getChannel("channel");q.suggestions.run(c.id,i.guildId);return reply(i,"Suggestions channel set to "+c+". Members can use /suggest.");}
   if(n==="suggest"){
    const s=settings(i.guildId),c=s.suggestion_channel_id&&await i.guild.channels.fetch(s.suggestion_channel_id).catch(()=>null);if(!isText(c))return reply(i,"Suggestions are not configured.");
    await i.deferReply({ephemeral:true});const title=i.options.getString("title"),details=i.options.getString("details");
    const msg=await c.send({embeds:[E("Suggestion: "+title,details).addFields({name:"Submitted by",value:"<@"+i.user.id+">"},{name:"Status",value:"PENDING"})]});
    const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("crystal_suggestion_approve_"+msg.id).setLabel("Approve").setStyle(ButtonStyle.Success),new ButtonBuilder().setCustomId("crystal_suggestion_decline_"+msg.id).setLabel("Decline").setStyle(ButtonStyle.Danger));
    await msg.edit({components:[row]});q.suggestionCreate.run(i.guildId,msg.id,i.user.id,Date.now());return i.editReply("Suggestion submitted to "+c+".");
   }
   if(n==="role-panel"){
    if(!admin(i))return reply(i,"Administrator permission required.");const c=i.options.getChannel("channel"),roles=[1,2,3,4,5].map(k=>i.options.getRole("role"+k)).filter(Boolean),me=i.guild.members.me;
    if(!roles.length)return reply(i,"Choose at least one role.");if(roles.some(r=>r.managed||r.id===i.guild.id||r.position>=me.roles.highest.position))return reply(i,"All roles must be assignable and below the bot's highest role.");
    const row=new ActionRowBuilder();roles.forEach((r,k)=>row.addComponents(new ButtonBuilder().setCustomId("cr_role_"+k).setLabel(r.name.slice(0,80)).setStyle(ButtonStyle.Secondary)));
    const msg=await c.send({embeds:[E("Choose your roles","Press a button to add or remove the matching role.")],components:[row]});roles.forEach((r,k)=>q.roleButton.run(i.guildId,msg.id,"cr_role_"+k,r.id));return reply(i,"Role panel created in "+c+".");
   }
   if(n==="stats-setup"){
    if(!admin(i))return reply(i,"Administrator permission required.");await i.deferReply({ephemeral:true});
    const cat=await i.guild.channels.create({name:"SERVER STATS",type:ChannelType.GuildCategory}),members=await i.guild.members.fetch();
    const make=name=>i.guild.channels.create({name,type:ChannelType.GuildVoice,parent:cat.id,permissionOverwrites:[{id:i.guild.roles.everyone.id,deny:[PermissionFlagsBits.Connect]}]});
    const a=await make("Members: "+i.guild.memberCount),b=await make("Bots: "+members.filter(m=>m.user.bot).size),c=await make("Humans: "+(i.guild.memberCount-members.filter(m=>m.user.bot).size));
    q.stats.run(cat.id,a.id,b.id,c.id,i.guildId);return i.editReply("Live member counters created in "+cat+".");
   }
   if(n==="antiraid"){
    if(!admin(i))return reply(i,"Administrator permission required.");const enabled=i.options.getBoolean("enabled"),threshold=i.options.getInteger("threshold"),window=i.options.getInteger("window"),lock=i.options.getBoolean("lockdown");
    q.raid.run(+enabled,threshold,window,+lock,i.guildId);return reply(i,"Anti-raid "+(enabled?"enabled":"disabled")+". Trigger: "+threshold+" joins in "+window+" seconds. Automatic lockdown: "+(lock?"on":"off")+".");
   }
  }catch(e){console.error("Crystal feature error",e);if(i.deferred||i.replied)return i.editReply("Command failed. Check bot permissions and role hierarchy.").catch(()=>null);return reply(i,"Command failed. Check bot permissions and role hierarchy.");}
 });
}
module.exports={install};
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const command = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('close')
        .setDescription('Closes the current ticket and generates a transcript.')
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ManageChannels),
    execute: async (interaction, client) => {
        const channel = interaction.channel;
        if (!channel)
            return;
        if (channel.type !== discord_js_1.ChannelType.PrivateThread && channel.type !== discord_js_1.ChannelType.PublicThread && channel.type !== discord_js_1.ChannelType.GuildText) {
            await interaction.reply({
                embeds: [
                    new discord_js_1.EmbedBuilder()
                        .setColor('#ff3333')
                        .setDescription('❌ **Error:** This command can only be used in ticket threads or text channels.')
                ],
                ephemeral: true
            });
            return;
        }
        const closeEmbed = new discord_js_1.EmbedBuilder()
            .setColor('#2b2d31')
            .setDescription(`## 🔒 TICKET CLOSED\n\n> This ticket will be safely deleted in **5 seconds**.\n> A transcript is being automatically generated.\n\n*Thank you for reaching out.*`)
            .setTimestamp();
        await interaction.reply({ embeds: [closeEmbed] });
        // Generate Transcript (Highly Organized HTML format)
        try {
            const messages = await channel.messages.fetch({ limit: 100 });
            let content = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Transcript - ${'name' in channel ? channel.name : 'Unknown'}</title>
    <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #313338; color: #dbdee1; margin: 0; padding: 20px; }
        .transcript-container { max-width: 800px; margin: auto; background-color: #2b2d31; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 10px rgba(0,0,0,0.2); }
        .header { background-color: #1e1f22; padding: 25px; border-bottom: 1px solid #3f4147; text-align: center; }
        .header h1 { margin: 0; color: #fff; font-size: 24px; padding-bottom: 15px; }
        .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; color: #b5bac1; font-size: 14px; text-align: left; background: #232428; padding: 15px; border-radius: 6px; }
        .info-grid strong { color: #fff; }
        .messages { padding: 25px; }
        .message { display: flex; margin-bottom: 20px; }
        .avatar { width: 40px; height: 40px; border-radius: 50%; background-color: #5865F2; margin-right: 15px; display: flex; align-items: center; justify-content: center; font-weight: bold; color: white; font-size: 18px; flex-shrink: 0; }
        .msg-body { flex: 1; }
        .msg-header { margin-bottom: 4px; display: flex; align-items:Baseline; gap: 8px; }
        .author { font-weight: 600; color: #f2f3f5; font-size: 16px; }
        .timestamp { font-size: 12px; color: #949ba4; }
        .content { font-size: 14px; line-height: 1.5; white-space: pre-wrap; color: #dbdee1; }
        .attachment { display: inline-block; margin-top: 5px; color: #00A8FC; text-decoration: none; font-size: 13px; background: #1e1f22; padding: 6px 12px; border-radius: 4px; border: 1px solid #3f4147; }
        .attachment:hover { text-decoration: underline; background: #3f4147; }
    </style>
</head>
<body>
    <div class="transcript-container">
        <div class="header">
            <h1>📄 Transcript: ${'name' in channel ? channel.name : channel.id}</h1>
            <div class="info-grid">
                <div><strong>Server:</strong> ${interaction.guild?.name || 'Unknown'}</div>
                <div><strong>Closed By:</strong> ${interaction.user.tag}</div>
                <div><strong>Date (UTC):</strong> ${new Date().toUTCString()}</div>
                <div><strong>Total Messages:</strong> ${messages.size}</div>
            </div>
        </div>
        <div class="messages">
`;
            messages.reverse().forEach((m) => {
                const time = new Date(m.createdTimestamp).toLocaleString();
                let attachmentsHtml = '';
                if (m.attachments && m.attachments.size > 0) {
                    attachmentsHtml = '<br>' + m.attachments.map((a) => `<a class="attachment" href="${a.url}" target="_blank">📎 Attachment: ${a.name}</a>`).join(' ');
                }
                const initials = m.author.username.substring(0, 2).toUpperCase();
                content += `
            <div class="message">
                <div class="avatar">${initials}</div>
                <div class="msg-body">
                    <div class="msg-header">
                        <span class="author">${m.author.tag}</span>
                        <span class="timestamp">${time}</span>
                    </div>
                    <div class="content">${m.content.replace(/</g, '&lt;').replace(/>/g, '&gt;')}${attachmentsHtml}</div>
                </div>
            </div>`;
            });
            content += `
        </div>
    </div>
</body>
</html>`;
            const transcriptPath = path_1.default.join(__dirname, `../../transcripts/ticket-${channel.id}.html`);
            // Ensure directory exists
            const transcriptDir = path_1.default.dirname(transcriptPath);
            if (!fs_1.default.existsSync(transcriptDir))
                fs_1.default.mkdirSync(transcriptDir, { recursive: true });
            fs_1.default.writeFileSync(transcriptPath, content);
            const attachment = new discord_js_1.AttachmentBuilder(transcriptPath);
            // Log to log channel
            const logChannelId = process.env.TICKET_LOG_CHANNEL_ID;
            if (logChannelId) {
                const logChannel = interaction.guild?.channels.cache.get(logChannelId);
                if (logChannel) {
                    const logEmbed = new discord_js_1.EmbedBuilder()
                        .setColor('#2b2d31')
                        .setDescription(`## 📁 Transcript Logged\n\n**Ticket:** ${'name' in channel ? channel.name : 'Unknown'}\n**Closed By:** <@${interaction.user.id}>\n**Ticket ID:** \`${channel.id}\``)
                        .setTimestamp();
                    await logChannel.send({ embeds: [logEmbed], files: [attachment] });
                }
            }
            // Optionally, try to send a copy to the user who ran the command via DM
            try {
                const dmEmbed = new discord_js_1.EmbedBuilder()
                    .setColor('#2b2d31')
                    .setDescription(`## 🎫 Ticket Transcript\n\nYour ticket **${'name' in channel ? channel.name : channel.id}** from **${interaction.guild?.name}** has been securely closed.\n\n> Attached is the HTML transcript for your records.`)
                    .setTimestamp();
                await interaction.user.send({ embeds: [dmEmbed], files: [attachment] });
            }
            catch (dmErr) {
                // Ignore if DMs are closed
            }
        }
        catch (err) {
            console.error('Error generating transcript:', err);
        }
        setTimeout(() => {
            channel.delete().catch((err) => console.error('Error deleting channel:', err));
        }, 5000);
    },
};
exports.default = command;

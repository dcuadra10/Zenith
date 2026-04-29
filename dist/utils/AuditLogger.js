"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuditLogger = void 0;
const discord_js_1 = require("discord.js");
class AuditLogger {
    static async log(guild, title, description, color = '#2F3136', fields = [], thumbnail) {
        const logChannelId = process.env.LOG_CHANNEL_ID;
        if (!logChannelId)
            return;
        const channel = guild.channels.cache.get(logChannelId);
        if (!channel)
            return;
        const embed = new discord_js_1.EmbedBuilder()
            .setTitle(title)
            .setDescription(description)
            .setColor(color)
            .addFields(fields)
            .setTimestamp()
            .setFooter({ text: 'Security Log' });
        if (thumbnail)
            embed.setThumbnail(thumbnail);
        try {
            await channel.send({ embeds: [embed] });
        }
        catch (error) {
            console.error('Failed to send audit log:', error);
        }
    }
    static async getExecutor(guild, type) {
        try {
            await new Promise(r => setTimeout(r, 1000)); // Wait a bit for Discord to register the log
            const logs = await guild.fetchAuditLogs({ limit: 1, type });
            const entry = logs.entries.first();
            if (!entry)
                return null;
            // Check if recent (within 5 seconds)
            if (Date.now() - entry.createdTimestamp > 5000)
                return null;
            return entry.executor;
        }
        catch (e) {
            return null;
        }
    }
}
exports.AuditLogger = AuditLogger;

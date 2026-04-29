import { EmbedBuilder, Guild, TextChannel, ColorResolvable, AuditLogEvent, GuildAuditLogsEntry } from 'discord.js';

export class AuditLogger {
    static async log(guild: Guild, title: string, description: string, color: ColorResolvable = '#2F3136', fields: { name: string, value: string, inline?: boolean }[] = [], thumbnail?: string) {
        const logChannelId = process.env.LOG_CHANNEL_ID;
        if (!logChannelId) return;

        const channel = guild.channels.cache.get(logChannelId) as TextChannel;
        if (!channel) return;

        const embed = new EmbedBuilder()
            .setTitle(title)
            .setDescription(description)
            .setColor(color)
            .addFields(fields)
            .setTimestamp()
            .setFooter({ text: 'Security Log' });

        if (thumbnail) embed.setThumbnail(thumbnail);

        try {
            await channel.send({ embeds: [embed] });
        } catch (error) {
            console.error('Failed to send audit log:', error);
        }
    }

    static async getExecutor(guild: Guild, type: AuditLogEvent): Promise<any> {
        try {
            await new Promise(r => setTimeout(r, 1000)); // Wait a bit for Discord to register the log
            const logs = await guild.fetchAuditLogs({ limit: 1, type });
            const entry = logs.entries.first();
            if (!entry) return null;

            // Check if recent (within 5 seconds)
            if (Date.now() - entry.createdTimestamp > 5000) return null;

            return entry.executor;
        } catch (e) {
            return null;
        }
    }
}

import { Events, Message, PartialMessage, AuditLogEvent } from 'discord.js';
import { AuditLogger } from '../utils/AuditLogger';

export default {
    name: Events.MessageDelete,
    execute: async (message: Message | PartialMessage) => {
        if (!message.guild || message.author?.bot) return;

        const executor = await AuditLogger.getExecutor(message.guild, AuditLogEvent.MessageDelete);

        if (message.attachments.size > 0) {
            await AuditLogger.log(
                message.guild,
                'Image/Attachment Deleted',
                `Message sent by ${message.author} had attachments deleted in ${message.channel}${executor ? ` by ${executor}` : ''}`,
                '#FF0000',
                [{ name: 'Content', value: message.content || '[Image Only]' }]
            );
        } else {
            await AuditLogger.log(
                message.guild,
                'Message Deleted',
                `Message sent by ${message.author} deleted in ${message.channel}${executor ? ` by ${executor}` : ''}`,
                '#FF0000',
                [{ name: 'Content', value: message.content || '[Unknown/Cached]' }]
            );
        }
    },
};

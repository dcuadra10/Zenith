import { Events, Message, PartialMessage } from 'discord.js';
import { AutoMod } from '../utils/AutoMod';
import { AuditLogger } from '../utils/AuditLogger';

export default {
    name: Events.MessageUpdate,
    execute: async (oldMessage: Message | PartialMessage, newMessage: Message | PartialMessage) => {
        if (newMessage.author?.bot) return;

        // AutoMod check on new content
        await AutoMod.check(newMessage);

        // Audit Log
        if (oldMessage.content !== newMessage.content) {
            await AuditLogger.log(
                newMessage.guild!,
                'Message Edited',
                `Message edited by ${newMessage.author} in ${newMessage.channel}`,
                '#FFFF00',
                [
                    { name: 'Before', value: oldMessage.content || '[Unknown]', inline: false },
                    { name: 'After', value: newMessage.content || '[Unknown]', inline: false }
                ]
            );
        }
    },
};

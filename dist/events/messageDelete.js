"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const AuditLogger_1 = require("../utils/AuditLogger");
exports.default = {
    name: discord_js_1.Events.MessageDelete,
    execute: async (message) => {
        if (!message.guild || message.author?.bot)
            return;
        const executor = await AuditLogger_1.AuditLogger.getExecutor(message.guild, discord_js_1.AuditLogEvent.MessageDelete);
        if (message.attachments.size > 0) {
            await AuditLogger_1.AuditLogger.log(message.guild, 'Image/Attachment Deleted', `Message sent by ${message.author} had attachments deleted in ${message.channel}${executor ? ` by ${executor}` : ''}`, '#FF0000', [{ name: 'Content', value: message.content || '[Image Only]' }]);
        }
        else {
            await AuditLogger_1.AuditLogger.log(message.guild, 'Message Deleted', `Message sent by ${message.author} deleted in ${message.channel}${executor ? ` by ${executor}` : ''}`, '#FF0000', [{ name: 'Content', value: message.content || '[Unknown/Cached]' }]);
        }
    },
};

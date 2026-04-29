"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const AutoMod_1 = require("../utils/AutoMod");
const AuditLogger_1 = require("../utils/AuditLogger");
exports.default = {
    name: discord_js_1.Events.MessageUpdate,
    execute: async (oldMessage, newMessage) => {
        if (newMessage.author?.bot)
            return;
        // AutoMod check on new content
        await AutoMod_1.AutoMod.check(newMessage);
        // Audit Log
        if (oldMessage.content !== newMessage.content) {
            await AuditLogger_1.AuditLogger.log(newMessage.guild, 'Message Edited', `Message edited by ${newMessage.author} in ${newMessage.channel}`, '#FFFF00', [
                { name: 'Before', value: oldMessage.content || '[Unknown]', inline: false },
                { name: 'After', value: newMessage.content || '[Unknown]', inline: false }
            ]);
        }
    },
};

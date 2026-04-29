"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const GiveawayManager_1 = require("../../utils/GiveawayManager");
const command = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('giveaway-cancel')
        .setDescription('Cancel a giveaway.')
        .addStringOption(opt => opt.setName('message_id').setDescription('The message ID of the giveaway').setRequired(true).setAutocomplete(true))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ManageEvents),
    execute: async (interaction, client) => {
        await interaction.deferReply({ ephemeral: true });
        const messageId = interaction.options.getString('message_id');
        const result = await GiveawayManager_1.GiveawayManager.cancel(messageId);
        await interaction.editReply(result);
    },
    async autocomplete(interaction, client) {
        const focusedValue = interaction.options.getFocused();
        const activeGiveaways = GiveawayManager_1.GiveawayManager.giveaways.filter(g => !g.ended && g.guildId === interaction.guildId);
        const filtered = activeGiveaways.filter(g => g.prize.toLowerCase().includes(focusedValue.toLowerCase()) || g.messageId.includes(focusedValue)).slice(0, 25);
        await interaction.respond(filtered.map(g => ({ name: `${g.prize} (${g.messageId})`, value: g.messageId })));
    },
};
exports.default = command;

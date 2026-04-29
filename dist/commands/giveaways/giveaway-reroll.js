"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const GiveawayManager_1 = require("../../utils/GiveawayManager");
const command = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('giveaway-reroll')
        .setDescription('Reroll a giveaway winner.')
        .addStringOption(opt => opt.setName('message_id').setDescription('ID of the giveaway message').setRequired(true))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ManageEvents),
    execute: async (interaction, client) => {
        const messageId = interaction.options.getString('message_id');
        await interaction.deferReply({ ephemeral: true });
        const result = await GiveawayManager_1.GiveawayManager.reroll(messageId);
        await interaction.editReply({ content: result });
    },
    async autocomplete(interaction, client) {
        const focusedValue = interaction.options.getFocused();
        // Reroll is for ENDED giveaways usually, or maybe recently ended? 
        // Let's show all ended giveaways.
        const endedGiveaways = GiveawayManager_1.GiveawayManager.giveaways.filter(g => g.ended && g.guildId === interaction.guildId);
        const filtered = endedGiveaways.filter(g => g.prize.toLowerCase().includes(focusedValue.toLowerCase()) || g.messageId.includes(focusedValue)).sort((a, b) => b.endAt - a.endAt).slice(0, 25);
        await interaction.respond(filtered.map(g => ({ name: `${g.prize} (Ended)`, value: g.messageId })));
    },
};
exports.default = command;

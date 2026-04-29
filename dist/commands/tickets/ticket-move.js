"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const command = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('ticket-move')
        .setDescription('Moves the ticket to a different category.')
        .addChannelOption(option => option.setName('category')
        .setDescription('The category to move to')
        .addChannelTypes(discord_js_1.ChannelType.GuildCategory)
        .setRequired(true))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ManageChannels),
    execute: async (interaction, client) => {
        const channel = interaction.channel;
        const category = interaction.options.getChannel('category');
        if (!category || category.type !== discord_js_1.ChannelType.GuildCategory) {
            await interaction.reply({ content: 'Please select a valid category.', ephemeral: true });
            return;
        }
        try {
            await channel.setParent(category.id);
            await interaction.reply({ content: `Moved ticket to ${category.name}.` });
        }
        catch (error) {
            console.error(error);
            await interaction.reply({ content: 'Failed to move ticket.', ephemeral: true });
        }
    },
};
exports.default = command;

import { SlashCommandBuilder, ChatInputCommandInteraction, TextChannel, PermissionFlagsBits, ChannelType } from 'discord.js';
import { Command } from '../../structures/Command';

const command: Command = {
    data: new SlashCommandBuilder()
        .setName('ticket-move')
        .setDescription('Moves the ticket to a different category.')
        .addChannelOption(option =>
            option.setName('category')
                .setDescription('The category to move to')
                .addChannelTypes(ChannelType.GuildCategory)
                .setRequired(true))
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
    execute: async (interaction: ChatInputCommandInteraction, client) => {
        const channel = interaction.channel as TextChannel;
        const category = interaction.options.getChannel('category');

        if (!category || category.type !== ChannelType.GuildCategory) {
            await interaction.reply({ content: 'Please select a valid category.', ephemeral: true });
            return;
        }

        try {
            await channel.setParent(category.id);
            await interaction.reply({ content: `Moved ticket to ${category.name}.` });
        } catch (error) {
            console.error(error);
            await interaction.reply({ content: 'Failed to move ticket.', ephemeral: true });
        }
    },
};

export default command;

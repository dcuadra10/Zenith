import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits } from 'discord.js';
import { Command } from '../../structures/Command';
import { GiveawayManager } from '../../utils/GiveawayManager';

const command: Command = {
    data: new SlashCommandBuilder()
        .setName('giveaway-cancel')
        .setDescription('Cancel a giveaway.')
        .addStringOption(opt => opt.setName('message_id').setDescription('The message ID of the giveaway').setRequired(true).setAutocomplete(true))
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents),
    execute: async (interaction: ChatInputCommandInteraction, client) => {
        await interaction.deferReply({ ephemeral: true });
        const messageId = interaction.options.getString('message_id')!;

        const result = await GiveawayManager.cancel(messageId);
        await interaction.editReply(result);
    },
    async autocomplete(interaction, client) {
        const focusedValue = interaction.options.getFocused();
        const activeGiveaways = GiveawayManager.giveaways.filter(g => !g.ended && g.guildId === interaction.guildId);

        const filtered = activeGiveaways.filter(g => g.prize.toLowerCase().includes(focusedValue.toLowerCase()) || g.messageId.includes(focusedValue)).slice(0, 25);

        await interaction.respond(
            filtered.map(g => ({ name: `${g.prize} (${g.messageId})`, value: g.messageId }))
        );
    },
};

export default command;

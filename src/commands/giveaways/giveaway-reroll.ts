import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits } from 'discord.js';
import { Command } from '../../structures/Command';
import { GiveawayManager } from '../../utils/GiveawayManager';

const command: Command = {
    data: new SlashCommandBuilder()
        .setName('giveaway-reroll')
        .setDescription('Reroll a giveaway winner.')
        .addStringOption(opt => opt.setName('message_id').setDescription('ID of the giveaway message').setRequired(true))
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents),
    execute: async (interaction: ChatInputCommandInteraction, client) => {
        const messageId = interaction.options.getString('message_id')!;
        await interaction.deferReply({ ephemeral: true });

        const result = await GiveawayManager.reroll(messageId);
        await interaction.editReply({ content: result });
    },
    async autocomplete(interaction, client) {
        const focusedValue = interaction.options.getFocused();
        // Reroll is for ENDED giveaways usually, or maybe recently ended? 
        // Let's show all ended giveaways.
        const endedGiveaways = GiveawayManager.giveaways.filter(g => g.ended && g.guildId === interaction.guildId);

        const filtered = endedGiveaways.filter(g => g.prize.toLowerCase().includes(focusedValue.toLowerCase()) || g.messageId.includes(focusedValue)).sort((a, b) => b.endAt - a.endAt).slice(0, 25);

        await interaction.respond(
            filtered.map(g => ({ name: `${g.prize} (Ended)`, value: g.messageId }))
        );
    },
};

export default command;

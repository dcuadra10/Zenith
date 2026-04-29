import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import { Command } from '../../structures/Command';
import { AutoMod } from '../../utils/AutoMod';

const command: Command = {
    data: new SlashCommandBuilder()
        .setName('blacklist')
        .setDescription('Manage the AutoMod blacklist.')
        .addSubcommand(sub =>
            sub.setName('add')
                .setDescription('Add a word to the blacklist')
                .addStringOption(opt => opt.setName('word').setDescription('The word to blacklist').setRequired(true)))
        .addSubcommand(sub =>
            sub.setName('remove')
                .setDescription('Remove a word from the blacklist')
                .addStringOption(opt => opt.setName('word').setDescription('The word to remove').setRequired(true)))
        .addSubcommand(sub =>
            sub.setName('list')
                .setDescription('List all blacklisted words'))
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    execute: async (interaction: ChatInputCommandInteraction, client) => {
        await interaction.deferReply({ ephemeral: true });
        const sub = interaction.options.getSubcommand();

        if (sub === 'add') {
            const word = interaction.options.getString('word', true);
            if (AutoMod.addWord(word)) {
                await interaction.editReply({ content: `✅ Added **${word}** to the blacklist.` });
            } else {
                await interaction.editReply({ content: `❌ **${word}** is already in the blacklist.` });
            }
        } else if (sub === 'remove') {
            const word = interaction.options.getString('word', true);
            if (AutoMod.removeWord(word)) {
                await interaction.editReply({ content: `✅ Removed **${word}** from the blacklist.` });
            } else {
                await interaction.editReply({ content: `❌ **${word}** is not in the blacklist.` });
            }
        } else if (sub === 'list') {
            const words = AutoMod.getWords();
            const embed = new EmbedBuilder()
                .setTitle('🛡️ AutoMod Blacklist')
                .setDescription(words.length > 0 ? words.map(w => `• ${w}`).join('\n') : '*No words blacklisted.*')
                .setColor('#FF0000')
                .setFooter({ text: `Total: ${words.length} words` });

            await interaction.editReply({ embeds: [embed] });
        }
    },
};

export default command;

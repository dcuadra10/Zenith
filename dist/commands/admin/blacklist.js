"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const AutoMod_1 = require("../../utils/AutoMod");
const command = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('blacklist')
        .setDescription('Manage the AutoMod blacklist.')
        .addSubcommand(sub => sub.setName('add')
        .setDescription('Add a word to the blacklist')
        .addStringOption(opt => opt.setName('word').setDescription('The word to blacklist').setRequired(true)))
        .addSubcommand(sub => sub.setName('remove')
        .setDescription('Remove a word from the blacklist')
        .addStringOption(opt => opt.setName('word').setDescription('The word to remove').setRequired(true)))
        .addSubcommand(sub => sub.setName('list')
        .setDescription('List all blacklisted words'))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.Administrator),
    execute: async (interaction, client) => {
        await interaction.deferReply({ ephemeral: true });
        const sub = interaction.options.getSubcommand();
        if (sub === 'add') {
            const word = interaction.options.getString('word', true);
            if (AutoMod_1.AutoMod.addWord(word)) {
                await interaction.editReply({ content: `✅ Added **${word}** to the blacklist.` });
            }
            else {
                await interaction.editReply({ content: `❌ **${word}** is already in the blacklist.` });
            }
        }
        else if (sub === 'remove') {
            const word = interaction.options.getString('word', true);
            if (AutoMod_1.AutoMod.removeWord(word)) {
                await interaction.editReply({ content: `✅ Removed **${word}** from the blacklist.` });
            }
            else {
                await interaction.editReply({ content: `❌ **${word}** is not in the blacklist.` });
            }
        }
        else if (sub === 'list') {
            const words = AutoMod_1.AutoMod.getWords();
            const embed = new discord_js_1.EmbedBuilder()
                .setTitle('🛡️ AutoMod Blacklist')
                .setDescription(words.length > 0 ? words.map(w => `• ${w}`).join('\n') : '*No words blacklisted.*')
                .setColor('#FF0000')
                .setFooter({ text: `Total: ${words.length} words` });
            await interaction.editReply({ embeds: [embed] });
        }
    },
};
exports.default = command;

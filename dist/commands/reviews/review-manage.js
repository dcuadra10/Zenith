"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const dataPath = path_1.default.join(__dirname, '../../../data/reviews.json');
const command = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('review-system')
        .setDescription('Manage the review system.')
        .addSubcommand(sub => sub.setName('backup')
        .setDescription('Get a backup of the reviews file.'))
        .addSubcommand(sub => sub.setName('restore')
        .setDescription('Restore reviews from a file.')
        .addAttachmentOption(option => option.setName('file')
        .setDescription('The JSON file to restore')
        .setRequired(true)))
        .addSubcommand(sub => sub.setName('clear')
        .setDescription('Clear all reviews from the database.'))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.Administrator),
    execute: async (interaction, client) => {
        const subcommand = interaction.options.getSubcommand(); // Needs updating interface for CommandInteraction to ChatInputCommandInteraction for better typing, but casting works.
        // Actually CommandInteraction doesn't have getSubcommand directly unless casted.
        // I will use `(interaction as ChatInputCommandInteraction).options.getSubcommand()` in real implementation.
        // For now, let's fix the type in the execute signature or cast inside.
        // Since I defined Command interface with confirm CommandInteraction, I need to cast.
        const sub = interaction.options.getSubcommand();
        if (sub === 'backup') {
            if (!fs_1.default.existsSync(dataPath)) {
                await interaction.reply({ content: 'No reviews found to backup.', ephemeral: true });
                return;
            }
            const attachment = new discord_js_1.AttachmentBuilder(dataPath, { name: 'reviews-backup.json' });
            await interaction.reply({ content: 'Here is your backup:', files: [attachment], ephemeral: true });
        }
        else if (sub === 'restore') {
            const file = interaction.options.get('file')?.attachment;
            if (!file || !file.name.endsWith('.json')) {
                await interaction.reply({ content: 'Please upload a valid JSON file.', ephemeral: true });
                return;
            }
            try {
                const response = await fetch(file.url);
                const data = await response.json();
                if (!Array.isArray(data)) {
                    await interaction.reply({ content: 'Invalid data format. Expected an array of reviews.', ephemeral: true });
                    return;
                }
                // Ensure dir exists
                if (!fs_1.default.existsSync(path_1.default.dirname(dataPath)))
                    fs_1.default.mkdirSync(path_1.default.dirname(dataPath), { recursive: true });
                fs_1.default.writeFileSync(dataPath, JSON.stringify(data, null, 2));
                await interaction.reply({ content: 'Reviews restored successfully!', ephemeral: true });
            }
            catch (error) {
                console.error(error);
                await interaction.reply({ content: 'Failed to restore reviews.', ephemeral: true });
            }
        }
        else if (sub === 'clear') {
            try {
                if (!fs_1.default.existsSync(path_1.default.dirname(dataPath)))
                    fs_1.default.mkdirSync(path_1.default.dirname(dataPath), { recursive: true });
                fs_1.default.writeFileSync(dataPath, JSON.stringify([], null, 2));
                await interaction.reply({ content: 'All reviews have been cleared.', ephemeral: true });
            }
            catch (error) {
                console.error(error);
                await interaction.reply({ content: 'Failed to clear reviews.', ephemeral: true });
            }
        }
    },
};
exports.default = command;

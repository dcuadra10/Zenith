import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, AttachmentBuilder } from 'discord.js';
import { Command } from '../../structures/Command';
import fs from 'fs';
import path from 'path';

const dataPath = path.join(__dirname, '../../../data/reviews.json');

const command: Command = {
    data: new SlashCommandBuilder()
        .setName('review-system')
        .setDescription('Manage the review system.')
        .addSubcommand(sub =>
            sub.setName('backup')
                .setDescription('Get a backup of the reviews file.'))
        .addSubcommand(sub =>
            sub.setName('restore')
                .setDescription('Restore reviews from a file.')
                .addAttachmentOption(option =>
                    option.setName('file')
                        .setDescription('The JSON file to restore')
                        .setRequired(true)))
        .addSubcommand(sub =>
            sub.setName('clear')
                .setDescription('Clear all reviews from the database.'))
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    execute: async (interaction: ChatInputCommandInteraction, client) => {
        const subcommand = interaction.options.getSubcommand(); // Needs updating interface for CommandInteraction to ChatInputCommandInteraction for better typing, but casting works.
        // Actually CommandInteraction doesn't have getSubcommand directly unless casted.
        // I will use `(interaction as ChatInputCommandInteraction).options.getSubcommand()` in real implementation.
        // For now, let's fix the type in the execute signature or cast inside.

        // Since I defined Command interface with confirm CommandInteraction, I need to cast.
        const sub = interaction.options.getSubcommand();

        if (sub === 'backup') {
            if (!fs.existsSync(dataPath)) {
                await interaction.reply({ content: 'No reviews found to backup.', ephemeral: true });
                return;
            }

            const attachment = new AttachmentBuilder(dataPath, { name: 'reviews-backup.json' });
            await interaction.reply({ content: 'Here is your backup:', files: [attachment], ephemeral: true });
        } else if (sub === 'restore') {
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
                if (!fs.existsSync(path.dirname(dataPath))) fs.mkdirSync(path.dirname(dataPath), { recursive: true });
                fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));

                await interaction.reply({ content: 'Reviews restored successfully!', ephemeral: true });
            } catch (error) {
                console.error(error);
                await interaction.reply({ content: 'Failed to restore reviews.', ephemeral: true });
            }
        } else if (sub === 'clear') {
            try {
                if (!fs.existsSync(path.dirname(dataPath))) fs.mkdirSync(path.dirname(dataPath), { recursive: true });
                fs.writeFileSync(dataPath, JSON.stringify([], null, 2));
                await interaction.reply({ content: 'All reviews have been cleared.', ephemeral: true });
            } catch (error) {
                console.error(error);
                await interaction.reply({ content: 'Failed to clear reviews.', ephemeral: true });
            }
        }
    },
};

export default command;

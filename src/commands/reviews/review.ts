import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, Routes } from 'discord.js';
import { Command } from '../../structures/Command';
import { AuditLogger } from '../../utils/AuditLogger';
import { ComponentTypesV2 } from '../../utils/v2Helpers';
import fs from 'fs';
import path from 'path';

interface Review {
    userId: string;
    username: string;
    product: string;
    stars: number;
    comment: string;
    vouchedBy?: string;
    timestamp: string;
    id: number;
}

const dataPath = path.join(__dirname, '../../../data/reviews.json');

const command: Command = {
    data: new SlashCommandBuilder()
        .setName('review')
        .setDescription('Leave a review for the server.')
        .addStringOption(option =>
            option.setName('product')
                .setDescription('The product you purchased')
                .setRequired(true))
        .addIntegerOption(option =>
            option.setName('stars')
                .setDescription('Rating from 1 to 5')
                .setMinValue(1)
                .setMaxValue(5)
                .setRequired(true))
        .addStringOption(option =>
            option.setName('comment')
                .setDescription('Your feedback')
                .setRequired(true))
        .addUserOption(option =>
            option.setName('vouched_by')
                .setDescription('Who vouched for this transaction?')
                .setRequired(false)),
    execute: async (interaction: ChatInputCommandInteraction, client) => {
        console.log('[ReviewCMD] Starting execution');
        await interaction.deferReply({ ephemeral: true });
        console.log('[ReviewCMD] Deferred');

        try {
            const product = interaction.options.getString('product', true);
            const stars = interaction.options.getInteger('stars', true);
            const comment = interaction.options.getString('comment', true);
            const vouchedUser = interaction.options.getUser('vouched_by');

            // Load existing reviews to determine ID
            let reviews: Review[] = [];
            if (fs.existsSync(dataPath)) {
                try {
                    reviews = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
                } catch (e) {
                    console.error('Error reading reviews', e);
                    reviews = []; // Fallback to empty
                }
            }

            const reviewId = reviews.length + 1;

            const review: Review = {
                userId: interaction.user.id,
                username: interaction.user.tag,
                product,
                stars,
                comment,
                vouchedBy: vouchedUser?.id,
                timestamp: new Date().toISOString(),
                id: reviewId
            };

            reviews.push(review);

            // Ensure dir exists
            if (!fs.existsSync(path.dirname(dataPath))) fs.mkdirSync(path.dirname(dataPath), { recursive: true });

            fs.writeFileSync(dataPath, JSON.stringify(reviews, null, 2));
            console.log('[ReviewCMD] File saved');

            // Send Embed
            const starsEmoji = '<:star:1460751317881458833>'.repeat(stars);
            const vouchedText = vouchedUser ? `<@${vouchedUser.id}>` : 'N/A';
            const userMention = `<@${interaction.user.id}>`;

            const payload = {
                flags: 32768,
                components: [
                    {
                        type: ComponentTypesV2.Container,
                        components: [
                            { type: 10, content: "## <:star:1460751317881458833> Review" },
                            { type: 14, spacing: 2 },
                            {
                                type: 10,
                                content: `<:bulletpoint:1460750736408445080> **Product**\n<:bulletpointsmall:1460750668158468338> ${product}\n\n<:bulletpoint:1460750736408445080> **Rating**\n<:bulletpointsmall:1460750668158468338> ${starsEmoji}\n\n<:bulletpoint:1460750736408445080> **Comment**\n<:bulletpointsmall:1460750668158468338> ${comment}\n\n<:bulletpoint:1460750736408445080> **Vouched by**\n<:bulletpointsmall:1460750668158468338> ${vouchedText}`
                            }
                        ]
                    }
                ]
            };

            // Review Channel
            const reviewChannelId = process.env.REVIEW_CHANNEL_ID;
            if (reviewChannelId) {
                const channel = interaction.guild?.channels.cache.get(reviewChannelId);
                if (channel && channel.isTextBased()) {
                    try {
                        console.log('[ReviewCMD] Sending to review channel');
                        await client.rest.post(Routes.channelMessages(channel.id), {
                            body: payload
                        });
                        console.log('[ReviewCMD] Sent to review channel');
                    } catch (error) {
                        console.error('Failed to send review message:', error);
                    }
                } else {
                    console.warn('[ReviewCMD] Review channel not found or not text based');
                }
            } else {
                console.warn('[ReviewCMD] No Review Channel ID configured');
            }

            // Audit Log
            if (interaction.guild) {
                await AuditLogger.log(
                    interaction.guild,
                    'New Review',
                    `${interaction.user} submitted a review for ${product}.`,
                    '#FFD700',
                    [{ name: 'Comment', value: comment }]
                );
            }

            console.log('[ReviewCMD] Editing reply...');
            await interaction.editReply({ content: 'Thank you for your review!' });
            console.log('[ReviewCMD] Reply edited. Done.');
        } catch (error) {
            console.error('[ReviewCMD] Fatal error:', error);
            await interaction.editReply({ content: 'Sorry, failed to save review.' }).catch(e => console.error('Failed to edit failure reply', e));
        }
    },
};

export default command;

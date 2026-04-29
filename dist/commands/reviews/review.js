"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const AuditLogger_1 = require("../../utils/AuditLogger");
const v2Helpers_1 = require("../../utils/v2Helpers");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const dataPath = path_1.default.join(__dirname, '../../../data/reviews.json');
const command = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('review')
        .setDescription('Leave a review for the server.')
        .addStringOption(option => option.setName('product')
        .setDescription('The product you purchased')
        .setRequired(true))
        .addIntegerOption(option => option.setName('stars')
        .setDescription('Rating from 1 to 5')
        .setMinValue(1)
        .setMaxValue(5)
        .setRequired(true))
        .addStringOption(option => option.setName('comment')
        .setDescription('Your feedback')
        .setRequired(true))
        .addUserOption(option => option.setName('vouched_by')
        .setDescription('Who vouched for this transaction?')
        .setRequired(false)),
    execute: async (interaction, client) => {
        console.log('[ReviewCMD] Starting execution');
        await interaction.deferReply({ ephemeral: true });
        console.log('[ReviewCMD] Deferred');
        try {
            const product = interaction.options.getString('product', true);
            const stars = interaction.options.getInteger('stars', true);
            const comment = interaction.options.getString('comment', true);
            const vouchedUser = interaction.options.getUser('vouched_by');
            // Load existing reviews to determine ID
            let reviews = [];
            if (fs_1.default.existsSync(dataPath)) {
                try {
                    reviews = JSON.parse(fs_1.default.readFileSync(dataPath, 'utf-8'));
                }
                catch (e) {
                    console.error('Error reading reviews', e);
                    reviews = []; // Fallback to empty
                }
            }
            const reviewId = reviews.length + 1;
            const review = {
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
            if (!fs_1.default.existsSync(path_1.default.dirname(dataPath)))
                fs_1.default.mkdirSync(path_1.default.dirname(dataPath), { recursive: true });
            fs_1.default.writeFileSync(dataPath, JSON.stringify(reviews, null, 2));
            console.log('[ReviewCMD] File saved');
            // Send Embed
            const starsEmoji = '<:star:1460751317881458833>'.repeat(stars);
            const vouchedText = vouchedUser ? `<@${vouchedUser.id}>` : 'N/A';
            const userMention = `<@${interaction.user.id}>`;
            const payload = {
                flags: 32768,
                components: [
                    {
                        type: v2Helpers_1.ComponentTypesV2.Container,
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
                        await client.rest.post(discord_js_1.Routes.channelMessages(channel.id), {
                            body: payload
                        });
                        console.log('[ReviewCMD] Sent to review channel');
                    }
                    catch (error) {
                        console.error('Failed to send review message:', error);
                    }
                }
                else {
                    console.warn('[ReviewCMD] Review channel not found or not text based');
                }
            }
            else {
                console.warn('[ReviewCMD] No Review Channel ID configured');
            }
            // Audit Log
            if (interaction.guild) {
                await AuditLogger_1.AuditLogger.log(interaction.guild, 'New Review', `${interaction.user} submitted a review for ${product}.`, '#FFD700', [{ name: 'Comment', value: comment }]);
            }
            console.log('[ReviewCMD] Editing reply...');
            await interaction.editReply({ content: 'Thank you for your review!' });
            console.log('[ReviewCMD] Reply edited. Done.');
        }
        catch (error) {
            console.error('[ReviewCMD] Fatal error:', error);
            await interaction.editReply({ content: 'Sorry, failed to save review.' }).catch(e => console.error('Failed to edit failure reply', e));
        }
    },
};
exports.default = command;

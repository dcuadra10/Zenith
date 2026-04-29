"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const GiveawayManager_1 = require("../../utils/GiveawayManager");
// Simple parser if ms not installed:
const parseDuration = (str) => {
    // Basic standard: 10s, 1m, 1h, 1d
    const match = str.match(/^(\d+)([smhd])$/);
    if (!match)
        return null;
    const val = parseInt(match[1]);
    const unit = match[2];
    if (unit === 's')
        return val * 1000;
    if (unit === 'm')
        return val * 60000;
    if (unit === 'h')
        return val * 3600000;
    if (unit === 'd')
        return val * 86400000;
    return null;
};
const command = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('giveaway-create')
        .setDescription('Create a new giveaway.')
        .addStringOption(opt => opt.setName('duration').setDescription('Duration (e.g. 1m, 1h, 1d)').setRequired(true))
        .addIntegerOption(opt => opt.setName('winners').setDescription('Number of winners').setRequired(true))
        .addStringOption(opt => opt.setName('prize').setDescription('Prize').setRequired(true))
        .addStringOption(opt => opt.setName('title').setDescription('Title').setRequired(false))
        .addStringOption(opt => opt.setName('description').setDescription('Description').setRequired(false))
        .addRoleOption(opt => opt.setName('requirement').setDescription('Role requirement').setRequired(false))
        .addRoleOption(opt => opt.setName('bonus_role').setDescription('Role for bonus entries').setRequired(false))
        .addIntegerOption(opt => opt.setName('bonus_amount').setDescription('Amount of bonus entries').setRequired(false))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ManageEvents),
    execute: async (interaction, client) => {
        // Defer immediately to avoid "unknown interaction" or "already acknowledged" race conditions
        await interaction.deferReply({ ephemeral: true });
        const durationStr = interaction.options.getString('duration');
        const winnerCount = interaction.options.getInteger('winners');
        const prize = interaction.options.getString('prize');
        const title = interaction.options.getString('title') || 'Giveaway!';
        const description = interaction.options.getString('description') || `Click the button below to enter!\nPrize: **${prize}**`;
        const requirement = interaction.options.getRole('requirement');
        const bonusRole = interaction.options.getRole('bonus_role');
        const bonusAmount = interaction.options.getInteger('bonus_amount');
        const duration = parseDuration(durationStr);
        if (!duration) {
            await interaction.editReply({ content: 'Invalid duration format. Use 10s, 1m, 1h, 1d.' });
            return;
        }
        const endAt = Date.now() + duration;
        const embed = new discord_js_1.EmbedBuilder()
            .setTitle(title)
            .setDescription(description)
            .addFields({ name: 'Ends', value: `<t:${Math.floor(endAt / 1000)}:R>`, inline: true }, { name: 'Winners', value: `${winnerCount}`, inline: true }, { name: 'Hosted By', value: `${interaction.user}`, inline: true }, { name: 'Entries', value: '0', inline: true })
            .setColor('#FF0000')
            .setTimestamp(endAt);
        if (requirement) {
            embed.addFields({ name: 'Requirement', value: `${requirement}`, inline: true });
        }
        if (bonusRole && bonusAmount) {
            embed.addFields({ name: 'Bonus', value: `${bonusRole} grants +${bonusAmount} entries`, inline: true });
        }
        const message = await interaction.channel.send({ embeds: [embed] });
        // No reaction
        const giveaway = {
            messageId: message.id,
            channelId: message.channel.id,
            guildId: message.guild.id,
            startAt: Date.now(),
            endAt,
            ended: false,
            prize,
            description,
            hostedBy: interaction.user.id,
            winnerCount,
            winners: [],
            entrants: [],
            requirementId: requirement?.id,
            bonusRoleId: bonusRole?.id,
            bonusAmount: bonusAmount || undefined
        };
        await GiveawayManager_1.GiveawayManager.start(giveaway);
        await interaction.editReply({ content: 'Giveaway started!' });
    },
};
exports.default = command;

import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits } from 'discord.js';
import { Command } from '../../structures/Command';
import { GiveawayManager } from '../../utils/GiveawayManager';

// Parser helper (duplicated for now, could move to utils)
const parseDuration = (str: string) => {
    const match = str.match(/^(\d+)([smhd])$/);
    if (!match) return null;
    const val = parseInt(match[1]);
    const unit = match[2];
    if (unit === 's') return val * 1000;
    if (unit === 'm') return val * 60000;
    if (unit === 'h') return val * 3600000;
    if (unit === 'd') return val * 86400000;
    return null;
};

const command: Command = {
    data: new SlashCommandBuilder()
        .setName('giveaway-edit')
        .setDescription('Edit an active giveaway.')
        .addStringOption(opt => opt.setName('message_id').setDescription('The message ID of the giveaway').setRequired(true).setAutocomplete(true))
        .addStringOption(opt => opt.setName('duration').setDescription('New duration (e.g. +10m, -1h)').setRequired(false))
        .addIntegerOption(opt => opt.setName('winners').setDescription('New winner count').setRequired(false))
        .addStringOption(opt => opt.setName('prize').setDescription('New prize').setRequired(false))
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents),
    execute: async (interaction: ChatInputCommandInteraction, client) => {
        await interaction.deferReply({ ephemeral: true });

        const messageId = interaction.options.getString('message_id')!;
        const durationStr = interaction.options.getString('duration');
        const winners = interaction.options.getInteger('winners');
        const prize = interaction.options.getString('prize');

        const updates: any = {};
        if (winners) updates.winnerCount = winners;
        if (prize) updates.prize = prize;

        if (durationStr) {
            // Need to fetch current endAt effectively, but Manager.edit handles absolute time usually.
            // Let's grab current state first or just ask user for NEW duration from NOW? 
            // Better: User inputs "1h" -> EndAt becomes Now + 1h.
            // OR relative: "+10m"
            // For simplicity: "Set new duration from now" or "Set absolute time"?
            // Let's assume input "1h" means "Extends to 1h from NOW" or "Adds 1h"?
            // Standard bot behavior (like StartIt): "1h" = New remaining time is 1h.
            const p = parseDuration(durationStr);
            if (p) {
                updates.endAt = Date.now() + p;
            } else {
                await interaction.editReply('Invalid duration format (use 10m, 1h).');
                return;
            }
        }

        const result = await GiveawayManager.edit(messageId, updates);
        await interaction.editReply(result);
    },
    async autocomplete(interaction, client) {
        const focusedValue = interaction.options.getFocused();
        const activeGiveaways = GiveawayManager.giveaways.filter(g => !g.ended && g.guildId === interaction.guildId);

        // Simple search: match prize or message ID
        // Best: Use fuse.js if available, but for now simple filter
        const filtered = activeGiveaways.filter(g => g.prize.toLowerCase().includes(focusedValue.toLowerCase()) || g.messageId.includes(focusedValue)).slice(0, 25);

        await interaction.respond(
            filtered.map(g => ({ name: `${g.prize} (${g.messageId})`, value: g.messageId }))
        );
    },
};

export default command;

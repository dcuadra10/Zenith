import { Client, TextChannel, EmbedBuilder, Collection, GuildMember, Colors, ButtonInteraction, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import fs from 'fs';
import path from 'path';
import { AuditLogger } from './AuditLogger';

export interface Giveaway {
    messageId: string;
    channelId: string;
    guildId: string;
    startAt: number;
    endAt: number;
    ended: boolean;
    prize: string;
    description: string;
    hostedBy: string;
    winnerCount: number;
    winners: string[]; // User IDs
    entrants: string[]; // User IDs who joined


    requirementId?: string; // Role required
    bonusRoleId?: string;
    bonusAmount?: number;
}

const dataPath = path.join(__dirname, '../../../data/giveaways.json');

export class GiveawayManager {
    static giveaways: Giveaway[] = [];
    static client: Client;

    static async init(client: Client) {
        this.client = client;
        this.load();
        setInterval(() => this.check(), 10000); // Check every 10s
    }

    static load() {
        if (fs.existsSync(dataPath)) {
            try {
                this.giveaways = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
            } catch (e) { console.error('Error reading giveaways', e); }
        }
    }

    static save() {
        if (!fs.existsSync(path.dirname(dataPath))) fs.mkdirSync(path.dirname(dataPath), { recursive: true });
        fs.writeFileSync(dataPath, JSON.stringify(this.giveaways, null, 2));
    }

    static async create(giveaway: Omit<Giveaway, 'messageId' | 'ended' | 'winners'>) {
        // This is a placeholder since we need the message ID after sending. 
        // Logic flow: Command sends embed -> gets ID -> calls Manager.start
    }

    static async start(giveaway: Giveaway) {
        this.giveaways.push(giveaway);
        this.save();

        const channel = this.client.channels.cache.get(giveaway.channelId) as TextChannel;
        if (channel && channel.guild) {
            const message = await channel.messages.fetch(giveaway.messageId);
            if (message) {
                const row = new ActionRowBuilder<ButtonBuilder>()
                    .addComponents(
                        new ButtonBuilder()
                            .setCustomId(`giveaway_join_${giveaway.messageId}`)
                            .setLabel('Join Giveaway')
                            .setStyle(ButtonStyle.Primary)
                            .setEmoji('🎉')
                    );
                await message.edit({ components: [row] });
            }

            await AuditLogger.log(channel.guild, 'Giveaway Started', `Prize: ${giveaway.prize}\nHosted By: <@${giveaway.hostedBy}>`, Colors.Gold);
        }
    }

    static async handleInteraction(interaction: ButtonInteraction) {
        if (!interaction.customId.startsWith('giveaway_join_') && !interaction.customId.startsWith('giveaway_leave_')) return;

        const messageId = interaction.customId.replace('giveaway_join_', '').replace('giveaway_leave_', '');
        const giveaway = this.giveaways.find(g => g.messageId === messageId);

        if (!giveaway) {
            await interaction.reply({ content: 'Giveaway not found or ended.', ephemeral: true });
            return;
        }

        if (giveaway.ended) {
            await interaction.reply({ content: 'This giveaway has already ended.', ephemeral: true });
            return;
        }

        if (interaction.customId.startsWith('giveaway_join_')) {
            if (giveaway.entrants.includes(interaction.user.id)) {
                // Ask to leave
                const row = new ActionRowBuilder<ButtonBuilder>()
                    .addComponents(
                        new ButtonBuilder()
                            .setCustomId(`giveaway_leave_${messageId}`)
                            .setLabel('Confirm Leave')
                            .setStyle(ButtonStyle.Danger)
                    );
                await interaction.reply({ content: 'You have already joined this giveaway. Do you want to leave?', components: [row], ephemeral: true });
                return;
            }

            // Check Requirement
            const member = interaction.member as GuildMember;
            if (giveaway.requirementId && !member.roles.cache.has(giveaway.requirementId)) {
                await interaction.reply({ content: `You need the <@&${giveaway.requirementId}> role to join.`, ephemeral: true });
                return;
            }

            // Check Bonus
            let entries = 1;
            if (giveaway.bonusRoleId && giveaway.bonusAmount && member.roles.cache.has(giveaway.bonusRoleId)) {
                entries += giveaway.bonusAmount;
            }

            for (let i = 0; i < entries; i++) {
                giveaway.entrants.push(interaction.user.id);
            }
            this.save();
            await interaction.reply({ content: `You have joined the giveaway! (${entries} entries)`, ephemeral: true });
            await this.updateEmbed(giveaway);
        } else if (interaction.customId.startsWith('giveaway_leave_')) {
            if (giveaway.entrants.includes(interaction.user.id)) {
                giveaway.entrants = giveaway.entrants.filter(id => id !== interaction.user.id);
                this.save();
                await interaction.update({ content: 'You have left the giveaway.', components: [] });
                await this.updateEmbed(giveaway);
            } else {
                await interaction.update({ content: 'You are not in this giveaway.', components: [] });
            }
        }
    }

    static async updateEmbed(giveaway: Giveaway) {
        const channel = this.client.channels.cache.get(giveaway.channelId) as TextChannel;
        if (!channel) return;
        try {
            const message = await channel.messages.fetch(giveaway.messageId);
            if (!message) return;

            const embed = EmbedBuilder.from(message.embeds[0]);

            // Reconstruct fields to update "Entries" or Add it
            // Assumption: Entries is not yet in fields or is somewhere.
            // Let's replace description or footer with count? User asked for count.
            // Best: Footer or a new field.

            // Check if "Entries" field exists
            const fields = embed.data.fields || [];
            const entriesFieldIdx = fields.findIndex(f => f.name === 'Entries');

            if (entriesFieldIdx !== -1) {
                fields[entriesFieldIdx].value = `${giveaway.entrants.length}`;
            } else {
                fields.push({ name: 'Entries', value: `${giveaway.entrants.length}`, inline: true });
            }

            // Update other fields if edited
            const winnersIdx = fields.findIndex(f => f.name === 'Winners');
            if (winnersIdx !== -1) fields[winnersIdx].value = `${giveaway.winnerCount}`;

            const endsIdx = fields.findIndex(f => f.name === 'Ends');
            if (endsIdx !== -1) fields[endsIdx].value = `<t:${Math.floor(giveaway.endAt / 1000)}:R>`;

            // Update Description/Prize in Description
            // Since description was constructed with "Prize: **...**", we might need to be careful.
            // Simplified: Rebuild description if prize changed.
            if (!embed.data.description?.includes(giveaway.prize)) {
                // Try to replace old prize line or just append.
                // Ideally we stored generic description separate from formatted one, but for now:
                // Regex replace "Prize: **.***"
                let newDesc = embed.data.description || '';
                newDesc = newDesc.replace(/Prize: \*\*.*\*\*/, `Prize: **${giveaway.prize}**`);
                embed.setDescription(newDesc);
            }

            embed.setFields(fields);
            embed.setTimestamp(giveaway.endAt);
            await message.edit({ embeds: [embed] });
        } catch (e) { console.error(e); }
    }

    static async check() {
        const now = Date.now();
        const active = this.giveaways.filter(g => !g.ended && g.endAt <= now);

        for (const g of active) {
            await this.end(g.messageId);
        }
    }

    static async end(messageId: string) {
        const giveaway = this.giveaways.find(g => g.messageId === messageId);
        if (!giveaway || giveaway.ended) return;

        giveaway.ended = true;
        this.save();

        const channel = this.client.channels.cache.get(giveaway.channelId) as TextChannel;
        if (!channel) return;

        try {
            const message = await channel.messages.fetch(messageId);
            if (!message) return;

            // Pick winner from entrants
            const eligibleUsers = giveaway.entrants;

            if (eligibleUsers.length === 0) {
                await message.reply('No entrants for the giveaway.');
                await message.edit({ components: [] });
                return;
            }

            // Select multiple winners based on winnerCount
            const winners: string[] = [];
            const pool = [...eligibleUsers];
            const count = Math.min(giveaway.winnerCount, pool.length);
            for (let i = 0; i < count; i++) {
                const idx = Math.floor(Math.random() * pool.length);
                winners.push(pool[idx]);
                pool.splice(idx, 1);
            }
            giveaway.winners = winners;
            const winnerId = winners[0];
            this.save();

            await message.reply(`Congratulations <@${winnerId}>! You won **${giveaway.prize}**!`);

            const embed = EmbedBuilder.from(message.embeds[0]);
            embed.setColor('#2F3136'); // Ended color
            embed.setDescription(`**Ended:** <t:${Math.floor(giveaway.endAt / 1000)}:R>\n**Prize:** ${giveaway.prize}\n**Winner:** <@${winnerId}>`);
            await message.edit({ embeds: [embed], components: [] });

            await AuditLogger.log(message.guild!, 'Giveaway Ended', `Prize: ${giveaway.prize}\nWinner: <@${winnerId}>`, Colors.Gold);

        } catch (error) {
            console.error('Error ending giveaway:', error);
        }
    }

    static async reroll(messageId: string) {
        const giveaway = this.giveaways.find(g => g.messageId === messageId);
        if (!giveaway || !giveaway.ended) return 'Giveaway not found or not ended.';

        const channel = this.client.channels.cache.get(giveaway.channelId) as TextChannel;
        if (!channel) return 'Channel not found.';

        try {
            const message = await channel.messages.fetch(messageId);
            const eligibleUsers = giveaway.entrants;

            if (eligibleUsers.length === 0) return 'No eligible users.';

            const winnerId = eligibleUsers[Math.floor(Math.random() * eligibleUsers.length)];
            await message.reply(`Reroll: New winner is <@${winnerId}>!`);

            await AuditLogger.log(message.guild!, 'Giveaway Rerolled', `Message ID: ${messageId}\nNew Winner: <@${winnerId}>`, Colors.Orange);

            return `Rerolled. Winner: <@${winnerId}>`;

        } catch (error) {
            console.error(error);
            return 'Error rerolling.';
        }
    }

    static async edit(messageId: string, updates: Partial<Pick<Giveaway, 'prize' | 'winnerCount' | 'endAt'>>) {
        const giveaway = this.giveaways.find(g => g.messageId === messageId);
        if (!giveaway || giveaway.ended) return 'Giveaway not found or ended.';

        if (updates.prize) giveaway.prize = updates.prize;
        if (updates.winnerCount) giveaway.winnerCount = updates.winnerCount;
        if (updates.endAt) giveaway.endAt = updates.endAt;

        this.save();
        await this.updateEmbed(giveaway);
        return 'Giveaway updated.';
    }

    static async cancel(messageId: string) {
        const giveaway = this.giveaways.find(g => g.messageId === messageId);
        if (!giveaway || giveaway.ended) return 'Giveaway not found or ended.';

        giveaway.ended = true;
        this.save();

        const channel = this.client.channels.cache.get(giveaway.channelId) as TextChannel;
        if (!channel) return 'Channel not found.';

        try {
            const message = await channel.messages.fetch(messageId);
            if (message) {
                const embed = EmbedBuilder.from(message.embeds[0]);
                embed.setColor(Colors.Grey);
                embed.setDescription(`❌ **Giveaway Cancelled**\nPrize: ${giveaway.prize}`);
                await message.edit({ embeds: [embed], components: [] });
            }
            await AuditLogger.log(channel.guild, 'Giveaway Cancelled', `Prize: ${giveaway.prize}\nCancelled manually.`, Colors.Red);
        } catch (e) { console.error(e); }

        return 'Giveaway cancelled.';
    }
}

"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GiveawayManager = void 0;
const discord_js_1 = require("discord.js");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const AuditLogger_1 = require("./AuditLogger");
const dataPath = path_1.default.join(__dirname, '../../../data/giveaways.json');
class GiveawayManager {
    static async init(client) {
        this.client = client;
        this.load();
        setInterval(() => this.check(), 10000); // Check every 10s
    }
    static load() {
        if (fs_1.default.existsSync(dataPath)) {
            try {
                this.giveaways = JSON.parse(fs_1.default.readFileSync(dataPath, 'utf-8'));
            }
            catch (e) {
                console.error('Error reading giveaways', e);
            }
        }
    }
    static save() {
        if (!fs_1.default.existsSync(path_1.default.dirname(dataPath)))
            fs_1.default.mkdirSync(path_1.default.dirname(dataPath), { recursive: true });
        fs_1.default.writeFileSync(dataPath, JSON.stringify(this.giveaways, null, 2));
    }
    static async create(giveaway) {
        // This is a placeholder since we need the message ID after sending. 
        // Logic flow: Command sends embed -> gets ID -> calls Manager.start
    }
    static async start(giveaway) {
        this.giveaways.push(giveaway);
        this.save();
        const channel = this.client.channels.cache.get(giveaway.channelId);
        if (channel && channel.guild) {
            const message = await channel.messages.fetch(giveaway.messageId);
            if (message) {
                const row = new discord_js_1.ActionRowBuilder()
                    .addComponents(new discord_js_1.ButtonBuilder()
                    .setCustomId(`giveaway_join_${giveaway.messageId}`)
                    .setLabel('Join Giveaway')
                    .setStyle(discord_js_1.ButtonStyle.Primary)
                    .setEmoji('🎉'));
                await message.edit({ components: [row] });
            }
            await AuditLogger_1.AuditLogger.log(channel.guild, 'Giveaway Started', `Prize: ${giveaway.prize}\nHosted By: <@${giveaway.hostedBy}>`, discord_js_1.Colors.Gold);
        }
    }
    static async handleInteraction(interaction) {
        if (!interaction.customId.startsWith('giveaway_join_') && !interaction.customId.startsWith('giveaway_leave_'))
            return;
        const messageId = interaction.customId.replace('giveaway_join_', '').replace('giveaway_leave_', '');
        const giveaway = this.giveaways.find(g => g.messageId === messageId);
        if (!giveaway) {
            await interaction.reply({ content: 'Giveaway not found or ended.', ephemeral: true });
            return;
        }
        if (giveaway.ended) {
            await interaction.reply({ content: 'This giveaway differs ends.', ephemeral: true });
            return;
        }
        if (interaction.customId.startsWith('giveaway_join_')) {
            if (giveaway.entrants.includes(interaction.user.id)) {
                // Ask to leave
                const row = new discord_js_1.ActionRowBuilder()
                    .addComponents(new discord_js_1.ButtonBuilder()
                    .setCustomId(`giveaway_leave_${messageId}`)
                    .setLabel('Confirm Leave')
                    .setStyle(discord_js_1.ButtonStyle.Danger));
                await interaction.reply({ content: 'You have already joined this giveaway. Do you want to leave?', components: [row], ephemeral: true });
                return;
            }
            // Check Requirement
            const member = interaction.member;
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
        }
        else if (interaction.customId.startsWith('giveaway_leave_')) {
            if (giveaway.entrants.includes(interaction.user.id)) {
                giveaway.entrants = giveaway.entrants.filter(id => id !== interaction.user.id);
                this.save();
                await interaction.update({ content: 'You have left the giveaway.', components: [] });
                await this.updateEmbed(giveaway);
            }
            else {
                await interaction.update({ content: 'You are not in this giveaway.', components: [] });
            }
        }
    }
    static async updateEmbed(giveaway) {
        const channel = this.client.channels.cache.get(giveaway.channelId);
        if (!channel)
            return;
        try {
            const message = await channel.messages.fetch(giveaway.messageId);
            if (!message)
                return;
            const embed = discord_js_1.EmbedBuilder.from(message.embeds[0]);
            // Reconstruct fields to update "Entries" or Add it
            // Assumption: Entries is not yet in fields or is somewhere.
            // Let's replace description or footer with count? User asked for count.
            // Best: Footer or a new field.
            // Check if "Entries" field exists
            const fields = embed.data.fields || [];
            const entriesFieldIdx = fields.findIndex(f => f.name === 'Entries');
            if (entriesFieldIdx !== -1) {
                fields[entriesFieldIdx].value = `${giveaway.entrants.length}`;
            }
            else {
                fields.push({ name: 'Entries', value: `${giveaway.entrants.length}`, inline: true });
            }
            // Update other fields if edited
            const winnersIdx = fields.findIndex(f => f.name === 'Winners');
            if (winnersIdx !== -1)
                fields[winnersIdx].value = `${giveaway.winnerCount}`;
            const endsIdx = fields.findIndex(f => f.name === 'Ends');
            if (endsIdx !== -1)
                fields[endsIdx].value = `<t:${Math.floor(giveaway.endAt / 1000)}:R>`;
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
        }
        catch (e) {
            console.error(e);
        }
    }
    static async check() {
        const now = Date.now();
        const active = this.giveaways.filter(g => !g.ended && g.endAt <= now);
        for (const g of active) {
            await this.end(g.messageId);
        }
    }
    static async end(messageId) {
        const giveaway = this.giveaways.find(g => g.messageId === messageId);
        if (!giveaway || giveaway.ended)
            return;
        giveaway.ended = true;
        this.save();
        const channel = this.client.channels.cache.get(giveaway.channelId);
        if (!channel)
            return;
        try {
            const message = await channel.messages.fetch(messageId);
            if (!message)
                return;
            // Pick winner from entrants
            const eligibleUsers = giveaway.entrants;
            if (eligibleUsers.length === 0) {
                await message.reply('No entrants for the giveaway.');
                await message.edit({ components: [] });
                return;
            }
            const winnerId = eligibleUsers[Math.floor(Math.random() * eligibleUsers.length)];
            giveaway.winners = [winnerId];
            this.save();
            await message.reply(`Congratulations <@${winnerId}>! You won **${giveaway.prize}**!`);
            const embed = discord_js_1.EmbedBuilder.from(message.embeds[0]);
            embed.setColor('#2F3136'); // Ended color
            embed.setDescription(`**Ended:** <t:${Math.floor(giveaway.endAt / 1000)}:R>\n**Prize:** ${giveaway.prize}\n**Winner:** <@${winnerId}>`);
            await message.edit({ embeds: [embed], components: [] });
            await AuditLogger_1.AuditLogger.log(message.guild, 'Giveaway Ended', `Prize: ${giveaway.prize}\nWinner: <@${winnerId}>`, discord_js_1.Colors.Gold);
        }
        catch (error) {
            console.error('Error ending giveaway:', error);
        }
    }
    static async reroll(messageId) {
        const giveaway = this.giveaways.find(g => g.messageId === messageId);
        if (!giveaway || !giveaway.ended)
            return 'Giveaway not found or not ended.';
        const channel = this.client.channels.cache.get(giveaway.channelId);
        if (!channel)
            return 'Channel not found.';
        try {
            const message = await channel.messages.fetch(messageId);
            const eligibleUsers = giveaway.entrants;
            if (eligibleUsers.length === 0)
                return 'No eligible users.';
            const winnerId = eligibleUsers[Math.floor(Math.random() * eligibleUsers.length)];
            await message.reply(`Reroll: New winner is <@${winnerId}>!`);
            await AuditLogger_1.AuditLogger.log(message.guild, 'Giveaway Rerolled', `Message ID: ${messageId}\nNew Winner: <@${winnerId}>`, discord_js_1.Colors.Orange);
            return `Rerolled. Winner: <@${winnerId}>`;
        }
        catch (error) {
            console.error(error);
            return 'Error rerolling.';
        }
    }
    static async edit(messageId, updates) {
        const giveaway = this.giveaways.find(g => g.messageId === messageId);
        if (!giveaway || giveaway.ended)
            return 'Giveaway not found or ended.';
        if (updates.prize)
            giveaway.prize = updates.prize;
        if (updates.winnerCount)
            giveaway.winnerCount = updates.winnerCount;
        if (updates.endAt)
            giveaway.endAt = updates.endAt;
        this.save();
        await this.updateEmbed(giveaway);
        return 'Giveaway updated.';
    }
    static async cancel(messageId) {
        const giveaway = this.giveaways.find(g => g.messageId === messageId);
        if (!giveaway || giveaway.ended)
            return 'Giveaway not found or ended.';
        giveaway.ended = true;
        this.save();
        const channel = this.client.channels.cache.get(giveaway.channelId);
        if (!channel)
            return 'Channel not found.';
        try {
            const message = await channel.messages.fetch(messageId);
            if (message) {
                const embed = discord_js_1.EmbedBuilder.from(message.embeds[0]);
                embed.setColor(discord_js_1.Colors.Grey);
                embed.setDescription(`❌ **Giveaway Cancelled**\nPrize: ${giveaway.prize}`);
                await message.edit({ embeds: [embed], components: [] });
            }
            await AuditLogger_1.AuditLogger.log(channel.guild, 'Giveaway Cancelled', `Prize: ${giveaway.prize}\nCancelled manually.`, discord_js_1.Colors.Red);
        }
        catch (e) {
            console.error(e);
        }
        return 'Giveaway cancelled.';
    }
}
exports.GiveawayManager = GiveawayManager;
GiveawayManager.giveaways = [];

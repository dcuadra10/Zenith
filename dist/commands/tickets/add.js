"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const AuditLogger_1 = require("../../utils/AuditLogger");
const command = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('add')
        .setDescription('Adds a user to the ticket.')
        .addUserOption(option => option.setName('user')
        .setDescription('The user to add')
        .setRequired(true))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ManageThreads),
    execute: async (interaction, client) => {
        const channel = interaction.channel;
        if (!channel || (!channel.isThread() && channel.type !== discord_js_1.ChannelType.GuildText)) {
            await interaction.reply({ content: 'This command can only be used in ticket threads or channels.', ephemeral: true });
            return;
        }
        const user = interaction.options.getUser('user');
        if (!user) {
            await interaction.reply({ content: 'Please specify a user.', ephemeral: true });
            return;
        }
        try {
            if (channel.isThread()) {
                await channel.members.add(user.id);
            }
            else if (channel.type === discord_js_1.ChannelType.GuildText) {
                await channel.permissionOverwrites.create(user.id, {
                    ViewChannel: true,
                    SendMessages: true
                });
            }
            await interaction.reply({ content: `Added ${user} to the ticket.` });
            if (interaction.guild) {
                await AuditLogger_1.AuditLogger.log(interaction.guild, 'Ticket Member Added', `User: ${user}\nAdded By: ${interaction.user}\nTicket: ${channel.name}`, discord_js_1.Colors.Green);
            }
        }
        catch (error) {
            console.error(error);
            await interaction.reply({ content: 'Failed to add user.', ephemeral: true });
        }
    },
};
exports.default = command;

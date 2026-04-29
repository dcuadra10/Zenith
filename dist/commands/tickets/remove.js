"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const command = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('remove')
        .setDescription('Removes a user from the ticket.')
        .addUserOption(option => option.setName('user')
        .setDescription('The user to remove')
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
                await channel.members.remove(user.id);
            }
            else if (channel.type === discord_js_1.ChannelType.GuildText) {
                await channel.permissionOverwrites.delete(user.id);
            }
            await interaction.reply({ content: `Removed ${user} from the ticket.` });
        }
        catch (error) {
            console.error(error);
            await interaction.reply({ content: 'Failed to remove user.', ephemeral: true });
        }
    },
};
exports.default = command;

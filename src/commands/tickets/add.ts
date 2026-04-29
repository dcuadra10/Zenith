import { SlashCommandBuilder, ChatInputCommandInteraction, ThreadChannel, PermissionFlagsBits, Colors, ChannelType, TextChannel } from 'discord.js';
import { Command } from '../../structures/Command';
import { AuditLogger } from '../../utils/AuditLogger';

const command: Command = {
    data: new SlashCommandBuilder()
        .setName('add')
        .setDescription('Adds a user to the ticket.')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to add')
                .setRequired(true))
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageThreads),
    execute: async (interaction: ChatInputCommandInteraction, client) => {
        const channel = interaction.channel;
        if (!channel || (!channel.isThread() && channel.type !== ChannelType.GuildText)) {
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
            } else if (channel.type === ChannelType.GuildText) {
                await (channel as TextChannel).permissionOverwrites.create(user.id, {
                    ViewChannel: true,
                    SendMessages: true
                });
            }
            await interaction.reply({ content: `Added ${user} to the ticket.` });
            if (interaction.guild) {
                await AuditLogger.log(interaction.guild, 'Ticket Member Added', `User: ${user}\nAdded By: ${interaction.user}\nTicket: ${channel.name}`, Colors.Green);
            }
        } catch (error) {
            console.error(error);
            await interaction.reply({ content: 'Failed to add user.', ephemeral: true });
        }
    },
};

export default command;

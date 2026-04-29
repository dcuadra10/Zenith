import { SlashCommandBuilder, ChatInputCommandInteraction, ThreadChannel, PermissionFlagsBits, ChannelType, TextChannel } from 'discord.js';
import { Command } from '../../structures/Command';

const command: Command = {
    data: new SlashCommandBuilder()
        .setName('remove')
        .setDescription('Removes a user from the ticket.')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to remove')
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
                await channel.members.remove(user.id);
            } else if (channel.type === ChannelType.GuildText) {
                await (channel as TextChannel).permissionOverwrites.delete(user.id);
            }
            await interaction.reply({ content: `Removed ${user} from the ticket.` });
        } catch (error) {
            console.error(error);
            await interaction.reply({ content: 'Failed to remove user.', ephemeral: true });
        }
    },
};

export default command;

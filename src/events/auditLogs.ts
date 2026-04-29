import { Events, GuildBan, GuildMember, Channel, Role, Colors, GuildChannel, AuditLogEvent, VoiceState, Guild, User, Invite, GuildEmoji, ThreadChannel } from 'discord.js';
import { AuditLogger } from '../utils/AuditLogger';

export default [
    // Member Joined (Moved here)
    {
        name: Events.GuildMemberAdd,
        execute: async (member: GuildMember) => {
            const accountAge = Math.floor((Date.now() - member.user.createdTimestamp) / (1000 * 60 * 60 * 24));
            await AuditLogger.log(
                member.guild,
                'Member Joined',
                `${member} (${member.id})`,
                Colors.Green,
                [{ name: 'Account Age', value: `${accountAge} days`, inline: true }],
                member.user.displayAvatarURL()
            );
        }
    },
    // Member Left
    {
        name: Events.GuildMemberRemove,
        execute: async (member: GuildMember) => {
            // Check if kicked
            const executor = await AuditLogger.getExecutor(member.guild, AuditLogEvent.MemberKick);
            let description = `${member} (${member.id}) left the server.`;
            if (executor) description = `${member} was **kicked** by ${executor}.`;

            await AuditLogger.log(member.guild, 'Member Left', description, Colors.Red, [], member.user.displayAvatarURL());
        }
    },
    // Member Update (Roles, Nickname)
    {
        name: Events.GuildMemberUpdate,
        execute: async (oldMember: GuildMember, newMember: GuildMember) => {
            // Nickname
            if (oldMember.nickname !== newMember.nickname) {
                await AuditLogger.log(
                    newMember.guild,
                    'Nickname Changed',
                    `${newMember}'s nickname changed.`,
                    Colors.Blue,
                    [
                        { name: 'Before', value: oldMember.nickname || 'None', inline: true },
                        { name: 'After', value: newMember.nickname || 'None', inline: true }
                    ],
                    newMember.user.displayAvatarURL()
                );
            }

            // Roles
            const addedRoles = newMember.roles.cache.filter(r => !oldMember.roles.cache.has(r.id));
            const removedRoles = oldMember.roles.cache.filter(r => !newMember.roles.cache.has(r.id));

            if (addedRoles.size > 0) {
                const executor = await AuditLogger.getExecutor(newMember.guild, AuditLogEvent.MemberRoleUpdate);
                await AuditLogger.log(
                    newMember.guild,
                    'Roles Added',
                    `${newMember} was given roles${executor ? ` by ${executor}` : ''}.`,
                    Colors.Green,
                    [{ name: 'Roles', value: addedRoles.map(r => r.name).join(', ') }]
                );
            }

            if (removedRoles.size > 0) {
                const executor = await AuditLogger.getExecutor(newMember.guild, AuditLogEvent.MemberRoleUpdate);
                await AuditLogger.log(
                    newMember.guild,
                    'Roles Removed',
                    `${newMember} had roles removed${executor ? ` by ${executor}` : ''}.`,
                    Colors.Red,
                    [{ name: 'Roles', value: removedRoles.map(r => r.name).join(', ') }]
                );
            }

            // Timeout
            if (oldMember.communicationDisabledUntilTimestamp !== newMember.communicationDisabledUntilTimestamp) {
                if (newMember.communicationDisabledUntilTimestamp && newMember.communicationDisabledUntilTimestamp > Date.now()) {
                    const executor = await AuditLogger.getExecutor(newMember.guild, AuditLogEvent.MemberUpdate);
                    await AuditLogger.log(
                        newMember.guild,
                        'Member Timed Out',
                        `${newMember} has been timed out until <t:${Math.floor(newMember.communicationDisabledUntilTimestamp / 1000)}:f>.`,
                        Colors.DarkRed,
                        [],
                        newMember.user.displayAvatarURL()
                    );
                } else if (!newMember.communicationDisabledUntilTimestamp) {
                    const executor = await AuditLogger.getExecutor(newMember.guild, AuditLogEvent.MemberUpdate);
                    await AuditLogger.log(
                        newMember.guild,
                        'Timeout Removed',
                        `${newMember}'s timeout was removed.`,
                        Colors.Green,
                        [],
                        newMember.user.displayAvatarURL()
                    );
                }
            }
        }
    },
    // Ban Add
    {
        name: Events.GuildBanAdd,
        execute: async (ban: GuildBan) => {
            const executor = await AuditLogger.getExecutor(ban.guild, AuditLogEvent.MemberBanAdd);
            await AuditLogger.log(
                ban.guild,
                'Member Banned',
                `User: ${ban.user.tag} (${ban.user.id})\nExecutor: ${executor || 'Unknown'}`,
                Colors.DarkRed
            );
        }
    },
    // Ban Remove
    {
        name: Events.GuildBanRemove,
        execute: async (ban: GuildBan) => {
            const executor = await AuditLogger.getExecutor(ban.guild, AuditLogEvent.MemberBanRemove);
            await AuditLogger.log(ban.guild, 'Member Unbanned', `User: ${ban.user.tag}\nExecutor: ${executor || 'Unknown'}`, Colors.Green);
        }
    },
    // Voice State Update
    {
        name: Events.VoiceStateUpdate,
        execute: async (oldState: VoiceState, newState: VoiceState) => {
            const member = newState.member || oldState.member;
            if (!member) return;

            // Join
            if (!oldState.channelId && newState.channelId) {
                await AuditLogger.log(member.guild, 'Voice Joined', `${member} joined channel ${newState.channel}`, Colors.Green);
            }
            // Leave
            else if (oldState.channelId && !newState.channelId) {
                await AuditLogger.log(member.guild, 'Voice Left', `${member} left channel ${oldState.channel}`, Colors.Red);
            }
            // Move
            else if (oldState.channelId !== newState.channelId) {
                await AuditLogger.log(member.guild, 'Voice Moved', `${member} moved from ${oldState.channel} to ${newState.channel}`, Colors.Blue);
            }
        }
    },
    // Channel Create
    {
        name: Events.ChannelCreate,
        execute: async (channel: GuildChannel) => {
            const executor = await AuditLogger.getExecutor(channel.guild, AuditLogEvent.ChannelCreate);
            await AuditLogger.log(channel.guild, 'Channel Created', `Name: ${channel.name} (${channel.type})\nCreated By: ${executor || 'Unknown'}`, Colors.Green);
        }
    },
    // Channel Delete
    {
        name: Events.ChannelDelete,
        execute: async (channel: GuildChannel) => {
            const executor = await AuditLogger.getExecutor(channel.guild, AuditLogEvent.ChannelDelete);
            await AuditLogger.log(channel.guild, 'Channel Deleted', `Name: ${channel.name}\nDeleted By: ${executor || 'Unknown'}`, Colors.Red);
        }
    },
    // Role Create
    {
        name: Events.GuildRoleCreate,
        execute: async (role: Role) => {
            const executor = await AuditLogger.getExecutor(role.guild, AuditLogEvent.RoleCreate);
            await AuditLogger.log(role.guild, 'Role Created', `Name: ${role.name}\nCreated By: ${executor || 'Unknown'}`, Colors.Green);
        }
    },
    // Role Delete
    {
        name: Events.GuildRoleDelete,
        execute: async (role: Role) => {
            const executor = await AuditLogger.getExecutor(role.guild, AuditLogEvent.RoleDelete);
            await AuditLogger.log(role.guild, 'Role Deleted', `Name: ${role.name}\nDeleted By: ${executor || 'Unknown'}`, Colors.Red);
        }
    },

    // Guild Update
    {
        name: Events.GuildUpdate,
        execute: async (oldGuild: Guild, newGuild: Guild) => {
            if (oldGuild.name !== newGuild.name) {
                const executor = await AuditLogger.getExecutor(newGuild, AuditLogEvent.GuildUpdate);
                await AuditLogger.log(newGuild, 'Server Update', `Server name changed${executor ? ` by ${executor}` : ''}.`, Colors.Orange, [
                    { name: 'Before', value: oldGuild.name },
                    { name: 'After', value: newGuild.name }
                ]);
            }
            // Owner Changed
            if (oldGuild.ownerId !== newGuild.ownerId) {
                await AuditLogger.log(newGuild, 'Server Owner Changed', `Ownership transferred from <@${oldGuild.ownerId}> to <@${newGuild.ownerId}>.`, Colors.Orange);
            }
        }
    },
    // Invite Create
    {
        name: Events.InviteCreate,
        execute: async (invite: Invite) => {
            await AuditLogger.log(invite.guild as Guild, 'Invite Created', `Code: ${invite.code}\nCreated By: ${invite.inviter}`, Colors.Green);
        }
    },
    // Invite Delete
    {
        name: Events.InviteDelete,
        execute: async (invite: Invite) => {
            await AuditLogger.log(invite.guild as Guild, 'Invite Deleted', `Code: ${invite.code}`, Colors.Red);
        }
    },
    // Emoji Create
    {
        name: Events.GuildEmojiCreate,
        execute: async (emoji: GuildEmoji) => {
            const executor = await AuditLogger.getExecutor(emoji.guild, AuditLogEvent.EmojiCreate);
            await AuditLogger.log(emoji.guild, 'Emoji Created', `Emoji: ${emoji}\nCreated By: ${executor || 'Unknown'}`, Colors.Green, [], emoji.url);
        }
    },
    // Emoji Delete
    {
        name: Events.GuildEmojiDelete,
        execute: async (emoji: GuildEmoji) => {
            const executor = await AuditLogger.getExecutor(emoji.guild, AuditLogEvent.EmojiDelete);
            await AuditLogger.log(emoji.guild, 'Emoji Deleted', `Name: ${emoji.name}\nDeleted By: ${executor || 'Unknown'}`, Colors.Red, [], emoji.url);
        }
    },
    // Thread Create
    {
        name: Events.ThreadCreate,
        execute: async (thread: ThreadChannel) => {
            const executor = await AuditLogger.getExecutor(thread.guild, AuditLogEvent.ThreadCreate);
            await AuditLogger.log(thread.guild, 'Thread Created', `Name: ${thread.name}\nParent: ${thread.parent}\nCreated By: ${executor || 'Unknown'}`, Colors.Green);
        }
    },
    // Thread Delete
    {
        name: Events.ThreadDelete,
        execute: async (thread: ThreadChannel) => {
            const executor = await AuditLogger.getExecutor(thread.guild, AuditLogEvent.ThreadDelete);
            await AuditLogger.log(thread.guild, 'Thread Deleted', `Name: ${thread.name}\nDeleted By: ${executor || 'Unknown'}`, Colors.Red);
        }
    }
];

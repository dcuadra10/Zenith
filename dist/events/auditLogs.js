"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const AuditLogger_1 = require("../utils/AuditLogger");
exports.default = [
    // Member Joined (Moved here)
    {
        name: discord_js_1.Events.GuildMemberAdd,
        execute: async (member) => {
            const accountAge = Math.floor((Date.now() - member.user.createdTimestamp) / (1000 * 60 * 60 * 24));
            await AuditLogger_1.AuditLogger.log(member.guild, 'Member Joined', `${member} (${member.id})`, discord_js_1.Colors.Green, [{ name: 'Account Age', value: `${accountAge} days`, inline: true }], member.user.displayAvatarURL());
        }
    },
    // Member Left
    {
        name: discord_js_1.Events.GuildMemberRemove,
        execute: async (member) => {
            // Check if kicked
            const executor = await AuditLogger_1.AuditLogger.getExecutor(member.guild, discord_js_1.AuditLogEvent.MemberKick);
            let description = `${member} (${member.id}) left the server.`;
            if (executor)
                description = `${member} was **kicked** by ${executor}.`;
            await AuditLogger_1.AuditLogger.log(member.guild, 'Member Left', description, discord_js_1.Colors.Red, [], member.user.displayAvatarURL());
        }
    },
    // Member Update (Roles, Nickname)
    {
        name: discord_js_1.Events.GuildMemberUpdate,
        execute: async (oldMember, newMember) => {
            // Nickname
            if (oldMember.nickname !== newMember.nickname) {
                await AuditLogger_1.AuditLogger.log(newMember.guild, 'Nickname Changed', `${newMember}'s nickname changed.`, discord_js_1.Colors.Blue, [
                    { name: 'Before', value: oldMember.nickname || 'None', inline: true },
                    { name: 'After', value: newMember.nickname || 'None', inline: true }
                ], newMember.user.displayAvatarURL());
            }
            // Roles
            const addedRoles = newMember.roles.cache.filter(r => !oldMember.roles.cache.has(r.id));
            const removedRoles = oldMember.roles.cache.filter(r => !newMember.roles.cache.has(r.id));
            if (addedRoles.size > 0) {
                const executor = await AuditLogger_1.AuditLogger.getExecutor(newMember.guild, discord_js_1.AuditLogEvent.MemberRoleUpdate);
                await AuditLogger_1.AuditLogger.log(newMember.guild, 'Roles Added', `${newMember} was given roles${executor ? ` by ${executor}` : ''}.`, discord_js_1.Colors.Green, [{ name: 'Roles', value: addedRoles.map(r => r.name).join(', ') }]);
            }
            if (removedRoles.size > 0) {
                const executor = await AuditLogger_1.AuditLogger.getExecutor(newMember.guild, discord_js_1.AuditLogEvent.MemberRoleUpdate);
                await AuditLogger_1.AuditLogger.log(newMember.guild, 'Roles Removed', `${newMember} had roles removed${executor ? ` by ${executor}` : ''}.`, discord_js_1.Colors.Red, [{ name: 'Roles', value: removedRoles.map(r => r.name).join(', ') }]);
            }
            // Timeout
            if (oldMember.communicationDisabledUntilTimestamp !== newMember.communicationDisabledUntilTimestamp) {
                if (newMember.communicationDisabledUntilTimestamp && newMember.communicationDisabledUntilTimestamp > Date.now()) {
                    const executor = await AuditLogger_1.AuditLogger.getExecutor(newMember.guild, discord_js_1.AuditLogEvent.MemberUpdate);
                    await AuditLogger_1.AuditLogger.log(newMember.guild, 'Member Timed Out', `${newMember} has been timed out until <t:${Math.floor(newMember.communicationDisabledUntilTimestamp / 1000)}:f>.`, discord_js_1.Colors.DarkRed, [], newMember.user.displayAvatarURL());
                }
                else if (!newMember.communicationDisabledUntilTimestamp) {
                    const executor = await AuditLogger_1.AuditLogger.getExecutor(newMember.guild, discord_js_1.AuditLogEvent.MemberUpdate);
                    await AuditLogger_1.AuditLogger.log(newMember.guild, 'Timeout Removed', `${newMember}'s timeout was removed.`, discord_js_1.Colors.Green, [], newMember.user.displayAvatarURL());
                }
            }
        }
    },
    // Ban Add
    {
        name: discord_js_1.Events.GuildBanAdd,
        execute: async (ban) => {
            const executor = await AuditLogger_1.AuditLogger.getExecutor(ban.guild, discord_js_1.AuditLogEvent.MemberBanAdd);
            await AuditLogger_1.AuditLogger.log(ban.guild, 'Member Banned', `User: ${ban.user.tag} (${ban.user.id})\nExecutor: ${executor || 'Unknown'}`, discord_js_1.Colors.DarkRed);
        }
    },
    // Ban Remove
    {
        name: discord_js_1.Events.GuildBanRemove,
        execute: async (ban) => {
            const executor = await AuditLogger_1.AuditLogger.getExecutor(ban.guild, discord_js_1.AuditLogEvent.MemberBanRemove);
            await AuditLogger_1.AuditLogger.log(ban.guild, 'Member Unbanned', `User: ${ban.user.tag}\nExecutor: ${executor || 'Unknown'}`, discord_js_1.Colors.Green);
        }
    },
    // Voice State Update
    {
        name: discord_js_1.Events.VoiceStateUpdate,
        execute: async (oldState, newState) => {
            const member = newState.member || oldState.member;
            if (!member)
                return;
            // Join
            if (!oldState.channelId && newState.channelId) {
                await AuditLogger_1.AuditLogger.log(member.guild, 'Voice Joined', `${member} joined channel ${newState.channel}`, discord_js_1.Colors.Green);
            }
            // Leave
            else if (oldState.channelId && !newState.channelId) {
                await AuditLogger_1.AuditLogger.log(member.guild, 'Voice Left', `${member} left channel ${oldState.channel}`, discord_js_1.Colors.Red);
            }
            // Move
            else if (oldState.channelId !== newState.channelId) {
                await AuditLogger_1.AuditLogger.log(member.guild, 'Voice Moved', `${member} moved from ${oldState.channel} to ${newState.channel}`, discord_js_1.Colors.Blue);
            }
        }
    },
    // Channel Create
    {
        name: discord_js_1.Events.ChannelCreate,
        execute: async (channel) => {
            const executor = await AuditLogger_1.AuditLogger.getExecutor(channel.guild, discord_js_1.AuditLogEvent.ChannelCreate);
            await AuditLogger_1.AuditLogger.log(channel.guild, 'Channel Created', `Name: ${channel.name} (${channel.type})\nCreated By: ${executor || 'Unknown'}`, discord_js_1.Colors.Green);
        }
    },
    // Channel Delete
    {
        name: discord_js_1.Events.ChannelDelete,
        execute: async (channel) => {
            const executor = await AuditLogger_1.AuditLogger.getExecutor(channel.guild, discord_js_1.AuditLogEvent.ChannelDelete);
            await AuditLogger_1.AuditLogger.log(channel.guild, 'Channel Deleted', `Name: ${channel.name}\nDeleted By: ${executor || 'Unknown'}`, discord_js_1.Colors.Red);
        }
    },
    // Role Create
    {
        name: discord_js_1.Events.GuildRoleCreate,
        execute: async (role) => {
            const executor = await AuditLogger_1.AuditLogger.getExecutor(role.guild, discord_js_1.AuditLogEvent.RoleCreate);
            await AuditLogger_1.AuditLogger.log(role.guild, 'Role Created', `Name: ${role.name}\nCreated By: ${executor || 'Unknown'}`, discord_js_1.Colors.Green);
        }
    },
    // Role Delete
    {
        name: discord_js_1.Events.GuildRoleDelete,
        execute: async (role) => {
            const executor = await AuditLogger_1.AuditLogger.getExecutor(role.guild, discord_js_1.AuditLogEvent.RoleDelete);
            await AuditLogger_1.AuditLogger.log(role.guild, 'Role Deleted', `Name: ${role.name}\nDeleted By: ${executor || 'Unknown'}`, discord_js_1.Colors.Red);
        }
    },
    // Guild Update
    {
        name: discord_js_1.Events.GuildUpdate,
        execute: async (oldGuild, newGuild) => {
            if (oldGuild.name !== newGuild.name) {
                const executor = await AuditLogger_1.AuditLogger.getExecutor(newGuild, discord_js_1.AuditLogEvent.GuildUpdate);
                await AuditLogger_1.AuditLogger.log(newGuild, 'Server Update', `Server name changed${executor ? ` by ${executor}` : ''}.`, discord_js_1.Colors.Orange, [
                    { name: 'Before', value: oldGuild.name },
                    { name: 'After', value: newGuild.name }
                ]);
            }
            // Owner Changed
            if (oldGuild.ownerId !== newGuild.ownerId) {
                await AuditLogger_1.AuditLogger.log(newGuild, 'Server Owner Changed', `Ownership transferred from <@${oldGuild.ownerId}> to <@${newGuild.ownerId}>.`, discord_js_1.Colors.Orange);
            }
        }
    },
    // Invite Create
    {
        name: discord_js_1.Events.InviteCreate,
        execute: async (invite) => {
            await AuditLogger_1.AuditLogger.log(invite.guild, 'Invite Created', `Code: ${invite.code}\nCreated By: ${invite.inviter}`, discord_js_1.Colors.Green);
        }
    },
    // Invite Delete
    {
        name: discord_js_1.Events.InviteDelete,
        execute: async (invite) => {
            await AuditLogger_1.AuditLogger.log(invite.guild, 'Invite Deleted', `Code: ${invite.code}`, discord_js_1.Colors.Red);
        }
    },
    // Emoji Create
    {
        name: discord_js_1.Events.GuildEmojiCreate,
        execute: async (emoji) => {
            const executor = await AuditLogger_1.AuditLogger.getExecutor(emoji.guild, discord_js_1.AuditLogEvent.EmojiCreate);
            await AuditLogger_1.AuditLogger.log(emoji.guild, 'Emoji Created', `Emoji: ${emoji}\nCreated By: ${executor || 'Unknown'}`, discord_js_1.Colors.Green, [], emoji.url);
        }
    },
    // Emoji Delete
    {
        name: discord_js_1.Events.GuildEmojiDelete,
        execute: async (emoji) => {
            const executor = await AuditLogger_1.AuditLogger.getExecutor(emoji.guild, discord_js_1.AuditLogEvent.EmojiDelete);
            await AuditLogger_1.AuditLogger.log(emoji.guild, 'Emoji Deleted', `Name: ${emoji.name}\nDeleted By: ${executor || 'Unknown'}`, discord_js_1.Colors.Red, [], emoji.url);
        }
    },
    // Thread Create
    {
        name: discord_js_1.Events.ThreadCreate,
        execute: async (thread) => {
            const executor = await AuditLogger_1.AuditLogger.getExecutor(thread.guild, discord_js_1.AuditLogEvent.ThreadCreate);
            await AuditLogger_1.AuditLogger.log(thread.guild, 'Thread Created', `Name: ${thread.name}\nParent: ${thread.parent}\nCreated By: ${executor || 'Unknown'}`, discord_js_1.Colors.Green);
        }
    },
    // Thread Delete
    {
        name: discord_js_1.Events.ThreadDelete,
        execute: async (thread) => {
            const executor = await AuditLogger_1.AuditLogger.getExecutor(thread.guild, discord_js_1.AuditLogEvent.ThreadDelete);
            await AuditLogger_1.AuditLogger.log(thread.guild, 'Thread Deleted', `Name: ${thread.name}\nDeleted By: ${executor || 'Unknown'}`, discord_js_1.Colors.Red);
        }
    }
];

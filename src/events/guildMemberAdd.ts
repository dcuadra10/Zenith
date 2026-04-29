import { Events, GuildMember, TextChannel, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, RESTJSONErrorCodes, Routes } from 'discord.js';
import { createV2Message, createText, createSpacer, ComponentTypesV2 } from '../utils/v2Helpers';

export default {
    name: Events.GuildMemberAdd,
    once: false,
    execute: async (member: GuildMember) => {
        try {
            const welcomeChannelId = process.env.WELCOME_CHANNEL_ID;
            if (!welcomeChannelId) {
                console.warn('Welcome channel ID not set in environment variables.');
                return;
            }

            const channel = member.guild.channels.cache.get(welcomeChannelId) as TextChannel;
            if (!channel) {
                console.warn(`Welcome channel with ID ${welcomeChannelId} not found.`);
                return;
            }

            // Components v2 Payload
            const avatarUrl = member.user.displayAvatarURL({ forceStatic: false, extension: 'png' });

            const payload = {
                flags: 32768, // IS_COMPONENTS_V2
                components: [
                    {
                        type: 10,
                        content: `<@${member.user.id}>`
                    },
                    {
                        type: 17, // Container
                        components: [
                            {
                                type: 18, // Section
                                components: [
                                    {
                                        type: 10,
                                        content: `### Welcome to AimMental ${member.user.username}!\nWe're glad you're here. Be sure to check out our [rules](https://discord.com/channels/1436361145828118712/1436439667758202940).`
                                    }
                                ],
                                accessory: {
                                    type: 11,
                                    media: {
                                        url: avatarUrl
                                    }
                                }
                            }
                        ]
                    }
                ]
            };
            try {
                // Use raw REST API to send V2 components
                await member.client.rest.post(Routes.channelMessages(channel.id), {
                    body: payload
                });
            } catch (err) {
                console.error("Failed to send v2 welcome message, falling back to v1:", err);
                const welcomeEmbed = new EmbedBuilder()
                    .setColor('#2F3136')
                    .setTitle(`Welcome to AimMental ${member.user.username}!`)
                    .setDescription(`We're glad you're here. Be sure to check out our [rules](https://discord.com/channels/1436361145828118712/1436439667758202940).`)
                    .setThumbnail(avatarUrl);

                await channel.send({ content: `${member}`, embeds: [welcomeEmbed] });
            }


        } catch (error) {
            console.error('Error sending welcome message:', error);
        }
    },
};

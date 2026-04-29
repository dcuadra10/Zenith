import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, TextChannel, Routes } from 'discord.js';
import { Command } from '../../structures/Command';
import { ComponentTypesV2 } from '../../utils/v2Helpers';
import fs from 'fs';
import path from 'path';

const configPath = path.join(__dirname, '../../../data/ticket-panels.json');

const loadConfig = () => {
    if (fs.existsSync(configPath)) {
        return JSON.parse(fs.readFileSync(configPath, 'utf-8'));
    }
    return { purchase: null, support: null };
};

const saveConfig = (config: any) => {
    if (!fs.existsSync(path.dirname(configPath))) fs.mkdirSync(path.dirname(configPath), { recursive: true });
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
};

const command: Command = {
    data: new SlashCommandBuilder()
        .setName('setup-tickets')
        .setDescription('Sends the ticket panels to the current channel.')
        .addStringOption(option =>
            option.setName('type')
                .setDescription('Which panel to send')
                .setRequired(true)
                .addChoices(
                    { name: 'Purchase', value: 'purchase' },
                    { name: 'Support', value: 'support' },
                    { name: 'Both', value: 'both' }
                ))
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    execute: async (interaction: ChatInputCommandInteraction, client) => {
        const channel = interaction.channel as TextChannel; // Assuming text channel
        await interaction.deferReply({ ephemeral: true });

        const payloadPurchase = {
            flags: 32768,
            components: [
                {
                    type: ComponentTypesV2.Container,
                    components: [
                        { type: 10, content: "## <:cart:1460751532734677033> Purchase" },
                        { type: 14, spacing: 2 },
                        {
                            type: 10,
                            content: "<:bulletpointsmall:1460750668158468338> Want to place an order? Open a ticket and tell us what you’re looking for.\n<:bulletpointsmall:1460750668158468338> We’ll confirm availability, the total, and the expected delivery time.\n\n-# <:warning:1460751248784490537> Note: Please don’t make deals in DMs. We handle tickets in the order they come in."
                        },
                        { type: 14, spacing: 2 },
                        {
                            type: 1,
                            components: [
                                {
                                    type: 2,
                                    custom_id: "create_ticket_purchase",
                                    label: "Purchase",
                                    style: 2, // Secondary
                                    emoji: { id: "1460750736408445080", name: "bulletpoint" }
                                }
                            ]
                        }
                    ]
                }
            ]
        };

        const payloadSupport = {
            flags: 32768,
            components: [
                {
                    type: ComponentTypesV2.Container,
                    components: [
                        { type: 10, content: "## <:support:1460752003062825173> Support" },
                        { type: 14, spacing: 2 },
                        {
                            type: 10,
                            content: "<:bulletpointsmall:1460750668158468338> Need help or have a question? Open a ticket and explain what you need.\n<:bulletpointsmall:1460750668158468338> The more details you include, the faster we can help.\n\n-# <:warning:1460751248784490537> Note: Please keep the conversation inside the ticket so we can track everything properly."
                        },
                        { type: 14, spacing: 2 },
                        {
                            type: 1,
                            components: [
                                {
                                    type: 2,
                                    custom_id: "create_ticket_support",
                                    label: "Request Help",
                                    style: 2,
                                    emoji: { id: "1460750736408445080", name: "bulletpoint" } // Update emoji for Support button if extraction showed different
                                }
                            ]
                        }
                    ]
                }
            ]
        };

        await interaction.editReply({ content: 'Setting up ticket panels...' });

        const type = interaction.options.getString('type');
        const config = loadConfig();

        const deleteOldPanel = async (panelInfo: any) => {
            if (panelInfo && panelInfo.channelId && panelInfo.messageId) {
                try {
                    const oldChannel = await interaction.guild?.channels.fetch(panelInfo.channelId) as TextChannel;
                    if (oldChannel) {
                        const oldMsg = await oldChannel.messages.fetch(panelInfo.messageId);
                        if (oldMsg) await oldMsg.delete();
                    }
                } catch (e) {
                    console.log('Could not delete old panel, likely already deleted or channel missing.');
                }
            }
        };

        if (type === 'purchase' || type === 'both') {
            await deleteOldPanel(config.purchase);
            try {
                // Use raw REST for V2
                const msg: any = await client.rest.post(Routes.channelMessages(channel.id), {
                    body: payloadPurchase
                });
                config.purchase = { channelId: channel.id, messageId: msg.id };
            } catch (error) {
                console.error('Failed to send purchase panel:', error);
            }
        }

        if (type === 'support' || type === 'both') {
            await deleteOldPanel(config.support);
            try {
                // Use raw REST for V2
                const msg: any = await client.rest.post(Routes.channelMessages(channel.id), {
                    body: payloadSupport
                });
                config.support = { channelId: channel.id, messageId: msg.id };
            } catch (error) {
                console.error('Failed to send support panel:', error);
            }
        }

        saveConfig(config);

        await interaction.editReply({ content: 'Ticket panels sent! previous panels (if any) have been removed.' });
    },
};

export default command;

"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const GiveawayManager_1 = require("../utils/GiveawayManager");
const v2Helpers_1 = require("../utils/v2Helpers");
exports.default = {
    name: discord_js_1.Events.InteractionCreate,
    execute: async (interaction, client) => {
        if (interaction.isChatInputCommand()) {
            const command = client.commands.get(interaction.commandName);
            if (!command) {
                console.error(`No command matching ${interaction.commandName} was found.`);
                return;
            }
            try {
                await command.execute(interaction, client);
            }
            catch (error) {
                console.error(`Error executing ${interaction.commandName}`);
                console.error(error);
                if (interaction.replied || interaction.deferred) {
                    await interaction.followUp({ content: 'There was an error while executing this command!', ephemeral: true });
                }
                else {
                    await interaction.reply({ content: 'There was an error while executing this command!', ephemeral: true });
                }
            }
        }
        else if (interaction.isButton()) {
            const { customId } = interaction;
            console.log(`[DEBUG] Button interaction received: ${customId}`);
            if (customId === 'create_ticket_purchase') {
                console.log('[DEBUG] Purchase ticket button clicked. Preparing modal.');
                const modal = new discord_js_1.ModalBuilder()
                    .setCustomId('modal_ticket_purchase')
                    .setTitle('Purchase'); // Or "Place an Order"
                const productInput = new discord_js_1.TextInputBuilder()
                    .setCustomId('product')
                    .setLabel('Product')
                    .setStyle(discord_js_1.TextInputStyle.Short)
                    .setRequired(true);
                const quantityInput = new discord_js_1.TextInputBuilder()
                    .setCustomId('quantity')
                    .setLabel('Quantity')
                    .setStyle(discord_js_1.TextInputStyle.Short)
                    .setRequired(true);
                const paymentInput = new discord_js_1.TextInputBuilder()
                    .setCustomId('payment')
                    .setLabel('Payment Method')
                    .setStyle(discord_js_1.TextInputStyle.Short)
                    .setRequired(true);
                const notesInput = new discord_js_1.TextInputBuilder()
                    .setCustomId('notes')
                    .setLabel('Notes')
                    .setStyle(discord_js_1.TextInputStyle.Paragraph)
                    .setRequired(false);
                modal.addComponents(new discord_js_1.ActionRowBuilder().addComponents(productInput), new discord_js_1.ActionRowBuilder().addComponents(quantityInput), new discord_js_1.ActionRowBuilder().addComponents(paymentInput), new discord_js_1.ActionRowBuilder().addComponents(notesInput));
                try {
                    await interaction.showModal(modal);
                    console.log('[DEBUG] Modal shown successfully.');
                }
                catch (error) {
                    console.error('[DEBUG] Error showing modal:', error);
                }
            }
            else if (customId === 'create_ticket_support') {
                const modal = new discord_js_1.ModalBuilder()
                    .setCustomId('modal_ticket_support')
                    .setTitle('Support');
                const topicInput = new discord_js_1.TextInputBuilder()
                    .setCustomId('topic')
                    .setLabel('Topic')
                    .setStyle(discord_js_1.TextInputStyle.Short)
                    .setRequired(true);
                const detailsInput = new discord_js_1.TextInputBuilder()
                    .setCustomId('details')
                    .setLabel('Details')
                    .setPlaceholder('Tell us what you need help with. Include as much detail as possible.')
                    .setStyle(discord_js_1.TextInputStyle.Paragraph)
                    .setRequired(true);
                modal.addComponents(new discord_js_1.ActionRowBuilder().addComponents(topicInput), new discord_js_1.ActionRowBuilder().addComponents(detailsInput));
                try {
                    await interaction.showModal(modal);
                }
                catch (error) {
                    console.error('Error showing support modal:', error);
                }
            }
            else if (customId.startsWith('giveaway_join_') || customId.startsWith('giveaway_leave_')) {
                await GiveawayManager_1.GiveawayManager.handleInteraction(interaction);
            }
        }
        else if (interaction.isModalSubmit()) {
            const { customId } = interaction;
            if (customId === 'modal_ticket_purchase' || customId === 'modal_ticket_support') {
                await interaction.deferReply({ ephemeral: true });
                const ticketType = customId === 'modal_ticket_purchase' ? 'purchase' : 'support';
                const ticketName = `${ticketType}-${interaction.user.username}`;
                // Not using global supportRoleId for everything anymore, will use specific roles based on ticket type
                const purchaseRoleId = '1438326799888027778';
                const supportRoleId = '1437251781481726032';
                const roleIdToUse = ticketType === 'purchase' ? purchaseRoleId : supportRoleId;
                let ticketChannel = null;
                const guild = interaction.guild;
                // Determine Category ID
                let categoryId = process.env.TICKET_CATEGORY_ID;
                if (ticketType === 'purchase' && process.env.PURCHASE_CATEGORY_ID && process.env.PURCHASE_CATEGORY_ID !== 'ChangeMe') {
                    categoryId = process.env.PURCHASE_CATEGORY_ID;
                }
                else if (ticketType === 'support' && process.env.TICKET_CATEGORY_ID) {
                    categoryId = process.env.TICKET_CATEGORY_ID;
                }
                // Function to create permissions
                const getPermissions = (roleId) => {
                    const permissions = [
                        {
                            id: guild.id,
                            deny: [discord_js_1.PermissionFlagsBits.ViewChannel],
                        },
                        {
                            id: interaction.user.id,
                            allow: [discord_js_1.PermissionFlagsBits.ViewChannel, discord_js_1.PermissionFlagsBits.SendMessages, discord_js_1.PermissionFlagsBits.AttachFiles, discord_js_1.PermissionFlagsBits.ReadMessageHistory],
                        },
                        {
                            id: client.user.id,
                            allow: [discord_js_1.PermissionFlagsBits.ViewChannel, discord_js_1.PermissionFlagsBits.SendMessages, discord_js_1.PermissionFlagsBits.ManageChannels],
                        }
                    ];
                    if (roleId) {
                        permissions.push({
                            id: roleId,
                            allow: [discord_js_1.PermissionFlagsBits.ViewChannel, discord_js_1.PermissionFlagsBits.SendMessages, discord_js_1.PermissionFlagsBits.AttachFiles, discord_js_1.PermissionFlagsBits.ReadMessageHistory],
                        });
                    }
                    return permissions;
                };
                try {
                    if (categoryId && guild) {
                        // Create Text Channel in Category
                        ticketChannel = await guild.channels.create({
                            name: ticketName,
                            type: discord_js_1.ChannelType.GuildText,
                            parent: categoryId,
                            permissionOverwrites: getPermissions(roleIdToUse),
                            topic: `Ticket for ${interaction.user.tag} (${ticketType})`
                        });
                    }
                    else {
                        // Fallback to Thread
                        const channel = interaction.channel;
                        if (!channel)
                            return;
                        ticketChannel = await channel.threads.create({
                            name: ticketName,
                            type: discord_js_1.ChannelType.PrivateThread,
                            invitable: false,
                            autoArchiveDuration: 60,
                            reason: `Ticket created by ${interaction.user.tag}`
                        });
                        if (ticketChannel) {
                            try {
                                await ticketChannel.members.add(interaction.user.id);
                            }
                            catch (e) {
                                console.error('Error adding user to thread:', e);
                            }
                        }
                    }
                }
                catch (error) {
                    console.error('Error creating ticket:', error);
                    await interaction.editReply({ content: 'Failed to create ticket. Please contact an admin.' });
                    return;
                }
                let payload;
                if (ticketType === 'purchase') {
                    const product = interaction.fields.getTextInputValue('product');
                    const quantity = interaction.fields.getTextInputValue('quantity');
                    const payment = interaction.fields.getTextInputValue('payment');
                    const notes = interaction.fields.getTextInputValue('notes') || 'None';
                    payload = {
                        flags: 32768,
                        components: [
                            {
                                type: v2Helpers_1.ComponentTypesV2.Container,
                                components: [
                                    { type: 10, content: "## <:cart:1460751532734677033> Purchase - Ticket" },
                                    { type: 14, spacing: 2 },
                                    { type: 10, content: "> Thanks! We’ve received your purchase details. Feel free to let us know if you have any extra info. A team member will follow up with availability, the total, and expected delivery time." },
                                    { type: 14, spacing: 2 },
                                    {
                                        type: 10,
                                        content: `<:bulletpointsmall:1460750668158468338> **Product**\n<:chevron:1460751852248371435> ${product}\n\n<:bulletpointsmall:1460750668158468338> **Quantity**\n<:chevron:1460751852248371435> ${quantity}\n\n<:bulletpointsmall:1460750668158468338> **Payment Method**\n<:chevron:1460751852248371435> ${payment}\n\n<:bulletpointsmall:1460750668158468338> **Notes**\n<:chevron:1460751852248371435> ${notes}`
                                    }
                                ]
                            }
                        ]
                    };
                }
                else {
                    const topic = interaction.fields.getTextInputValue('topic');
                    const details = interaction.fields.getTextInputValue('details');
                    payload = {
                        flags: 32768,
                        components: [
                            {
                                type: v2Helpers_1.ComponentTypesV2.Container,
                                components: [
                                    { type: 10, content: "## <:support:1460752003062825173> Support - Ticket" },
                                    { type: 14, spacing: 2 },
                                    { type: 10, content: "> Thanks! We’ve received your support details. If there’s anything else that helps ( screenshots, context, order ID ), please add it here. A team member will review your request and reply shortly." },
                                    { type: 14, spacing: 2 },
                                    {
                                        type: 10,
                                        content: `<:bulletpointsmall:1460750668158468338> **Topic**\n<:chevron:1460751852248371435> ${topic}\n\n<:bulletpointsmall:1460750668158468338> **Details**\n<:chevron:1460751852248371435> ${details}`
                                    }
                                ]
                            }
                        ]
                    };
                }
                const mentionContent = roleIdToUse ? `<@&${roleIdToUse}> ${interaction.user}` : `${interaction.user}`;
                // Add mention as a TextDisplay component (Type 10) to the beginning
                // V2 requires all text to be in components, 'content' field is forbidden.
                // @ts-ignore
                payload.components.unshift({
                    type: 10,
                    content: mentionContent
                });
                try {
                    // Use raw REST API to send V2 components
                    await interaction.client.rest.post(discord_js_1.Routes.channelMessages(ticketChannel.id), {
                        body: payload
                    });
                    await interaction.editReply({ content: `Ticket created: ${ticketChannel}` });
                }
                catch (error) {
                    console.error('Error sending message to ticket thread:', error);
                    await interaction.editReply({ content: `Ticket created: ${ticketChannel}, but failed to send welcome message. Error: ${error}` });
                }
            }
        }
        else if (interaction.isAutocomplete()) {
            const command = client.commands.get(interaction.commandName);
            if (!command)
                return;
            try {
                if (command.autocomplete)
                    await command.autocomplete(interaction, client);
            }
            catch (error) {
                console.error(error);
            }
        }
    },
};

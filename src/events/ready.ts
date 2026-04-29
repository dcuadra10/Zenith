import { Client } from 'discord.js';
import { GiveawayManager } from '../utils/GiveawayManager';

export default {
    name: 'ready',
    once: true,
    execute(client: Client) {
        console.log(`Ready! Logged in as ${client.user?.tag}`);
        GiveawayManager.init(client);
    },
};

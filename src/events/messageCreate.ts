import { Events, Message } from 'discord.js';
import { AutoMod } from '../utils/AutoMod';

export default {
    name: Events.MessageCreate,
    execute: async (message: Message) => {
        await AutoMod.check(message);
    },
};

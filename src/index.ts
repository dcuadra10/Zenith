import { Client, GatewayIntentBits, Collection, Partials } from 'discord.js';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

dotenv.config();

export interface ExtendedClient extends Client {
    commands: Collection<string, any>;
}

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
    ],
    partials: [Partials.Message, Partials.Channel, Partials.Reaction],
}) as ExtendedClient;

import { AutoMod } from './utils/AutoMod';

client.commands = new Collection();

const init = async () => {
    // Init AutoMod
    AutoMod.init();

    // Load Events
    const eventsPath = path.join(__dirname, 'events');
    const eventFiles = fs.readdirSync(eventsPath).filter(file => file.endsWith('.ts') || file.endsWith('.js'));

    for (const file of eventFiles) {
        const filePath = path.join(eventsPath, file);
        const event = require(filePath).default || require(filePath);
        const events = Array.isArray(event) ? event : [event];

        for (const e of events) {
            if (e.once) {
                client.once(e.name, (...args) => e.execute(...args, client));
            } else {
                client.on(e.name, (...args) => e.execute(...args, client));
            }
        }
    }

    // Load Commands
    const commandsPath = path.join(__dirname, 'commands');
    // Recursively read command files
    const commandFiles: string[] = [];
    const readCommands = (dir: string) => {
        const files = fs.readdirSync(dir);
        for (const file of files) {
            const stat = fs.lstatSync(path.join(dir, file));
            if (stat.isDirectory()) {
                readCommands(path.join(dir, file));
            } else if (file.endsWith('.ts') || file.endsWith('.js')) {
                commandFiles.push(path.join(dir, file));
            }
        }
    };
    if (fs.existsSync(commandsPath)) {
        readCommands(commandsPath);
    }

    for (const file of commandFiles) {
        const command = require(file).default || require(file);
        if ('data' in command && 'execute' in command) {
            client.commands.set(command.data.name, command);
        } else {
            console.log(`[WARNING] The command at ${file} is missing a required "data" or "execute" property.`);
        }
    }

    await client.login(process.env.DISCORD_TOKEN);
};

init().catch(console.error);

export default client;

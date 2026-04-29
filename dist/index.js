"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
dotenv_1.default.config();
const client = new discord_js_1.Client({
    intents: [
        discord_js_1.GatewayIntentBits.Guilds,
        discord_js_1.GatewayIntentBits.GuildMessages,
        discord_js_1.GatewayIntentBits.MessageContent,
        discord_js_1.GatewayIntentBits.GuildMembers,
    ],
    partials: [discord_js_1.Partials.Message, discord_js_1.Partials.Channel, discord_js_1.Partials.Reaction],
});
const AutoMod_1 = require("./utils/AutoMod");
client.commands = new discord_js_1.Collection();
const init = async () => {
    // Init AutoMod
    AutoMod_1.AutoMod.init();
    // Load Events
    const eventsPath = path_1.default.join(__dirname, 'events');
    const eventFiles = fs_1.default.readdirSync(eventsPath).filter(file => file.endsWith('.ts') || file.endsWith('.js'));
    for (const file of eventFiles) {
        const filePath = path_1.default.join(eventsPath, file);
        const event = require(filePath).default || require(filePath);
        const events = Array.isArray(event) ? event : [event];
        for (const e of events) {
            if (e.once) {
                client.once(e.name, (...args) => e.execute(...args, client));
            }
            else {
                client.on(e.name, (...args) => e.execute(...args, client));
            }
        }
    }
    // Load Commands
    const commandsPath = path_1.default.join(__dirname, 'commands');
    // Recursively read command files
    const commandFiles = [];
    const readCommands = (dir) => {
        const files = fs_1.default.readdirSync(dir);
        for (const file of files) {
            const stat = fs_1.default.lstatSync(path_1.default.join(dir, file));
            if (stat.isDirectory()) {
                readCommands(path_1.default.join(dir, file));
            }
            else if (file.endsWith('.ts') || file.endsWith('.js')) {
                commandFiles.push(path_1.default.join(dir, file));
            }
        }
    };
    if (fs_1.default.existsSync(commandsPath)) {
        readCommands(commandsPath);
    }
    for (const file of commandFiles) {
        const command = require(file).default || require(file);
        if ('data' in command && 'execute' in command) {
            client.commands.set(command.data.name, command);
        }
        else {
            console.log(`[WARNING] The command at ${file} is missing a required "data" or "execute" property.`);
        }
    }
    await client.login(process.env.DISCORD_TOKEN);
};
init().catch(console.error);
exports.default = client;

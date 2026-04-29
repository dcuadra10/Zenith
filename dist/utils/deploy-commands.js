"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const dotenv_1 = __importDefault(require("dotenv"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
dotenv_1.default.config();
const commands = [];
const commandsPath = path_1.default.join(__dirname, '../commands');
const readCommands = (dir) => {
    const files = fs_1.default.readdirSync(dir);
    for (const file of files) {
        const stat = fs_1.default.lstatSync(path_1.default.join(dir, file));
        if (stat.isDirectory()) {
            readCommands(path_1.default.join(dir, file));
        }
        else if (file.endsWith('.ts') || file.endsWith('.js')) {
            const filePath = path_1.default.join(dir, file);
            const command = require(filePath).default || require(filePath);
            if ('data' in command && 'execute' in command) {
                commands.push(command.data.toJSON());
            }
            else {
                console.log(`[WARNING] The command at ${filePath} is missing a required "data" or "execute" property.`);
            }
        }
    }
};
if (fs_1.default.existsSync(commandsPath)) {
    readCommands(commandsPath);
}
const rest = new discord_js_1.REST().setToken(process.env.DISCORD_TOKEN);
(async () => {
    try {
        console.log(`Started refreshing ${commands.length} application (/) commands.`);
        // The put method is used to fully refresh all commands in the guild with the current set
        // Using Guild commands for faster updates during dev. Global commands take 1 hour.
        const data = await rest.put(discord_js_1.Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID), { body: commands });
        console.log(`Successfully reloaded ${Array.isArray(data) ? data.length : 0} application (/) commands.`);
    }
    catch (error) {
        console.error(error);
    }
})();

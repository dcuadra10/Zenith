"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AutoMod = void 0;
const AuditLogger_1 = require("./AuditLogger");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const dataPath = path_1.default.join(__dirname, '../../../data/blacklist.json');
class AutoMod {
    static init() {
        this.load();
    }
    static load() {
        if (fs_1.default.existsSync(dataPath)) {
            try {
                this.blacklistedWords = JSON.parse(fs_1.default.readFileSync(dataPath, 'utf-8'));
            }
            catch (e) {
                console.error('Error reading blacklist', e);
            }
        }
        else {
            this.blacklistedWords = ['badword1', 'badword2', 'idiot']; // Defaults
            this.save();
        }
    }
    static save() {
        if (!fs_1.default.existsSync(path_1.default.dirname(dataPath)))
            fs_1.default.mkdirSync(path_1.default.dirname(dataPath), { recursive: true });
        fs_1.default.writeFileSync(dataPath, JSON.stringify(this.blacklistedWords, null, 2));
    }
    static addWord(word) {
        if (!this.blacklistedWords.includes(word.toLowerCase())) {
            this.blacklistedWords.push(word.toLowerCase());
            this.save();
            return true;
        }
        return false;
    }
    static removeWord(word) {
        const index = this.blacklistedWords.indexOf(word.toLowerCase());
        if (index > -1) {
            this.blacklistedWords.splice(index, 1);
            this.save();
            return true;
        }
        return false;
    }
    static getWords() {
        return this.blacklistedWords;
    }
    static async check(message) {
        if (!message.guild || message.author?.bot)
            return;
        if (!message.content)
            return;
        // Allow Admins to bypass
        if (message.member && message.member.permissions.has('Administrator'))
            return;
        // Check Invites
        if (this.inviteRegex.test(message.content)) {
            await this.punish(message, 'Server Invite');
            return;
        }
        // Check External Links
        if (this.linkRegex.test(message.content)) {
            await this.punish(message, 'External Link');
            return;
        }
        // Check Insults
        const lowerContent = message.content.toLowerCase();
        if (this.blacklistedWords.some(word => lowerContent.includes(word))) {
            await this.punish(message, 'Blacklisted Word / Insult');
            return;
        }
    }
    static async punish(message, reason) {
        try {
            if (message.deletable) {
                await message.delete();
                // Log content before it's gone from cache? Actually message.content is preserved in the object passed
                await AuditLogger_1.AuditLogger.log(message.guild, 'AutoMod Action', `Deleted message from ${message.author} for **${reason}**.`, '#FF0000', [{ name: 'Content', value: message.content || '[No Content]' }]);
            }
        }
        catch (error) {
            console.error('AutoMod failed to delete/log:', error);
        }
    }
}
exports.AutoMod = AutoMod;
AutoMod.blacklistedWords = [];
AutoMod.inviteRegex = /(discord\.(gg|io|me|li)|discordapp\.com\/invite)\/.+/i;
AutoMod.linkRegex = /(https?:\/\/|www\.)[^\s]+/i;

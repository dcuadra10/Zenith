import { Message, PartialMessage } from 'discord.js';
import { AuditLogger } from './AuditLogger';

import fs from 'fs';
import path from 'path';

const dataPath = path.join(__dirname, '../../../data/blacklist.json');

export class AutoMod {
    private static blacklistedWords: string[] = [];
    private static inviteRegex = /(discord\.(gg|io|me|li)|discordapp\.com\/invite)\/.+/i;
    private static linkRegex = /(https?:\/\/|www\.)[^\s]+/i;

    static init() {
        this.load();
    }

    static load() {
        if (fs.existsSync(dataPath)) {
            try {
                this.blacklistedWords = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
            } catch (e) { console.error('Error reading blacklist', e); }
        } else {
            this.blacklistedWords = ['badword1', 'badword2', 'idiot']; // Defaults
            this.save();
        }
    }

    static save() {
        if (!fs.existsSync(path.dirname(dataPath))) fs.mkdirSync(path.dirname(dataPath), { recursive: true });
        fs.writeFileSync(dataPath, JSON.stringify(this.blacklistedWords, null, 2));
    }

    static addWord(word: string) {
        if (!this.blacklistedWords.includes(word.toLowerCase())) {
            this.blacklistedWords.push(word.toLowerCase());
            this.save();
            return true;
        }
        return false;
    }

    static removeWord(word: string) {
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

    static async check(message: Message | PartialMessage) {
        if (!message.guild || message.author?.bot) return;
        if (!message.content) return;

        // Allow Admins to bypass
        if (message.member && message.member.permissions.has('Administrator')) return;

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

    private static async punish(message: Message | PartialMessage, reason: string) {
        try {
            if (message.deletable) {
                await message.delete();

                // Log content before it's gone from cache? Actually message.content is preserved in the object passed
                await AuditLogger.log(
                    message.guild!,
                    'AutoMod Action',
                    `Deleted message from ${message.author} for **${reason}**.`,
                    '#FF0000',
                    [{ name: 'Content', value: message.content || '[No Content]' }]
                );
            }
        } catch (error) {
            console.error('AutoMod failed to delete/log:', error);
        }
    }
}

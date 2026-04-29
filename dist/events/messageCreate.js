"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const AutoMod_1 = require("../utils/AutoMod");
exports.default = {
    name: discord_js_1.Events.MessageCreate,
    execute: async (message) => {
        await AutoMod_1.AutoMod.check(message);
    },
};

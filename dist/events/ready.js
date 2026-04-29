"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const GiveawayManager_1 = require("../utils/GiveawayManager");
exports.default = {
    name: 'ready',
    once: true,
    execute(client) {
        console.log(`Ready! Logged in as ${client.user?.tag}`);
        GiveawayManager_1.GiveawayManager.init(client);
    },
};

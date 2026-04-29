import { CommandInteraction, SlashCommandBuilder, SlashCommandOptionsOnlyBuilder, ChatInputCommandInteraction, SlashCommandSubcommandsOnlyBuilder } from 'discord.js';
import { ExtendedClient } from '../index';

export interface Command {
    data: SlashCommandBuilder | SlashCommandOptionsOnlyBuilder | SlashCommandSubcommandsOnlyBuilder;
    execute: (interaction: ChatInputCommandInteraction, client: ExtendedClient) => Promise<void>;
    autocomplete?: (interaction: import('discord.js').AutocompleteInteraction, client: ExtendedClient) => Promise<void>;
}

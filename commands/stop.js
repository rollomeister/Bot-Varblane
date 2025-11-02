const {
	SlashCommandBuilder,
} = require('discord.js');


module.exports = {
	data: new SlashCommandBuilder()
		.setName('stop')
		.setDescription('stops radio stream'),
	async execute(interaction) {
		const { getVoiceConnection } = require('@discordjs/voice');
		const connection = getVoiceConnection(interaction.guild.id);
		connection.destroy();

		const guild = interaction.client.guilds.cache.get(interaction.guild.id);
		const member = guild.members.cache.get(interaction.member.user.id);
		const memberName = member.user.username;
		console.log(`${memberName} stopped the radio at ${guild.name}`);
	},
};
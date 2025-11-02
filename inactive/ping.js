const {
	SlashCommandBuilder,
} = require('discord.js');


module.exports = {
	data: new SlashCommandBuilder()
		.setName('ping')
		.setDescription('Replies with Pong!'),
	async execute(interaction) {
		await interaction.reply(`Pong (${interaction.client.ws.ping}ms)`);
		const guild = interaction.client.guilds.cache.get(interaction.guild.id);
		const member = guild.members.cache.get(interaction.member.user.id);
		const memberName = member.user.username;
		console.log(`${memberName} used ping at ${guild.name}`);
	},
};
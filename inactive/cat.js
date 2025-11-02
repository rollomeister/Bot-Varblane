const { request } = require('undici');
const { SlashCommandBuilder } = require('discord.js');

async function getJSONResponse(body) {
	let fullBody = '';

	for await (const data of body) {
		fullBody += data.toString();
	}

	return JSON.parse(fullBody);
}

module.exports = {
	data: new SlashCommandBuilder()
		.setName('cat')
		.setDescription('Replies with a funny cat picture.'),
	async execute(interaction) {
		const catResult = await request(['http://cataas.com/cat', []]);
		console.log(catResult);

		const { file } = await getJSONResponse(catResult.body);
		console.log(file);
		await interaction.reply({ files: [file] });

		const guild = interaction.client.guilds.cache.get(interaction.guild.id);
		const member = guild.members.cache.get(interaction.member.user.id);
		const memberName = member.user.username;
		console.log(`${memberName} requested cat picture at ${guild.name}`);
	},
};
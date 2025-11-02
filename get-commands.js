const { REST, Routes } = require('discord.js');
require('dotenv').config();

const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);

(async () => {
	const data = await rest.get(
		Routes.applicationGuildCommands(process.env.APP_ID, process.env.RARI_ID),
	);
	console.log('Current guild commands:', data.map(cmd => cmd.name));
})();

require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');
const { REST } = require('@discordjs/rest');
const { Routes } = require('discord.js');
const token = process.env.TOKEN;
const clientId = process.env.APP_ID;
const rariId = process.env.RARI_ID;

const commands = [];
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
	const filePath = path.join(commandsPath, file);
	const command = require(filePath);
	commands.push(command.data.toJSON());
}

const rest = new REST({ version: '10' }).setToken(token);

// delete commands before re-adding all of them
rest.put(Routes.applicationCommands(clientId, rariId), { body: [] })
	.then(() => console.log('Deleting all application commands.'))
	.catch(console.error);

// add commands
rest.put(
	Routes.applicationCommands(clientId, rariId), { body: commands })
	.then((data) => console.log(`Successfully registered ${data.length} application commands.`))
	.catch(console.error);


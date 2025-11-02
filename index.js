/* eslint-disable no-inline-comments */

// Dependencies
require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');
const dayjs = require('dayjs');

const { Client,
	Collection,
	GatewayIntentBits,
	ActivityType,
} = require('discord.js');

const client = new Client({
	intents: [
		GatewayIntentBits.Guilds,
		GatewayIntentBits.GuildPresences,
		GatewayIntentBits.GuildMembers,
		GatewayIntentBits.GuildMessages,
		GatewayIntentBits.MessageContent,
		GatewayIntentBits.GuildMessageReactions,
		GatewayIntentBits.GuildVoiceStates,
	],
});

client.commands = new Collection();
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
	const filePath = path.join(commandsPath, file);
	const command = require(filePath);
	// Set a new item in the Collection
	// With the key as the command name and the value as the exported module
	client.commands.set(command.data.name, command);
}

client.login(process.env.TOKEN);
client.on('clientReady', () => {console.log('\n\x1b[41m Bot is online.\n\x1b[0m');});

// Let user execute commands, reply when error
client.on('interactionCreate', async interaction => {
	if (!interaction.isChatInputCommand()) return;

	const command = interaction.client.commands.get(interaction.commandName);

	if (!command) return;

	try {
		await command.execute(interaction);
	}
	catch (error) {
		console.error(error);
		await interaction.reply({ content: 'There was an error while executing this command!', ephemeral: true });
	}
});

// Deprecated weather data request
client.on('message', async message => {
	const XMLHttpRequest = require('xhr2');

	if (message.content === '!jaamad') {
		const url = 'https://www.ilmateenistus.ee/ilma_andmed/xml/observations.php';
		const xhr = new XMLHttpRequest();
		xhr.open('GET', url);
		xhr.onreadystatechange = function() {
			if (xhr.readyState === 4) {
				const parseString = require('xml2js').parseString;
				const xml = xhr.responseText;
				parseString(xml, function(err, result) {
					const stations = result.observations.station;
					let answer = '\n';
					for (let i = 0; i < stations.length; i++) {
						answer += stations[i].name + '\n';
					}
					message.reply(answer);
				});
			}
		};
		xhr.send();
	}
	if (message.content.includes('!ilm')) {
		console.log('go');
		const words = message.content.split(' ');
		if (words.length == 2) {
			const searchStation = words[1];
			const url = 'https://www.ilmateenistus.ee/ilma_andmed/xml/observations.php';
			const xhr = new XMLHttpRequest();
			xhr.open('GET', url);
			xhr.onreadystatechange = function() {
				if (xhr.readyState === 4) {
					const parseString = require('xml2js').parseString;
					const xml = xhr.responseText;
					parseString(xml, function(err, result) {
						const stations = result.observations.station;
						let counter = 0;
						for (let i = 0; i < stations.length; i++) {
							if (stations[i].name == searchStation) {
								counter = i;
							}
						}
						message.reply('\nstation: ' + stations[counter].name + '\n' +
                                    'phenomenon: ' + stations[counter].phenomenon + '\n' +
                                    'air temperature: ' + stations[counter].airtemperature + ' °C \n' +
                                    'wind direction: ' + stations[counter].winddirection + '\n' +
                                    'wind speed: ' + stations[counter].windspeed + ' m/s \n' +
                                    'max wind speed: ' + stations[counter].windspeedmaxm + ' m/s\n' +
                                    'assessment: Ei tasu SUPga sõita \n####### RECALIBRATING ######## \n \t Peaks discima minema');
					});
				}
			};
			xhr.send();
		}
	}
});

// Activity when user joins/leaves voice channel
client.on('voiceStateUpdate', (oldMember, newMember) => {
	const oldGuildID = oldMember.guild.id;
	const newGuildID = newMember.guild.id;
	const oldChannelID = oldMember.channelId;
	const newChannelID = newMember.channelId;
	const oldChannel = client.channels.cache.get(oldChannelID);
	const newChannel = client.channels.cache.get(newChannelID);
	const guildName = client.guilds.cache.get(newGuildID).name;

	// play radio when user joins 'Legendaarne raadio' channel
	if (newChannel != null && newChannel.name.toLowerCase() === 'legendaarne raadio' && newChannel.members.size == 1) {
		const { joinVoiceChannel,
			createAudioPlayer,
			createAudioResource,
			AudioPlayerStatus,
		} = require('@discordjs/voice');

		const player = createAudioPlayer();
		const resource = createAudioResource('http://185.31.240.226:8888/Legendaarne', { inlineVolume: true });
		resource.volume.setVolume(0.3);
		const connection = joinVoiceChannel({
			channelId: newChannelID,
			guildId: newGuildID,
			adapterCreator: newChannel.guild.voiceAdapterCreator,
		});

		player.play(resource);
		connection.subscribe(player);

		// change bot status
		player.on(AudioPlayerStatus.Playing, () => {
			newChannel.members.forEach((member) => {
				if (member.user.username === 'Varblane') {
					console.log(`started playing Legendaarne raadio at ${guildName}.${newChannel.name}`);
					client.user.setActivity('Legendaarne raadio', { type: ActivityType.Listening });
				}
			});
		});
	}


	// bot stops playing radio when user leaves 'Legendaarne raadio' channel
	if (oldChannel) {
		if (oldChannel.members.size == 1) {
			setTimeout(() => {
				if (oldChannel.members.size == 1) {
					const { getVoiceConnection } = require('@discordjs/voice');
					const connection = getVoiceConnection(oldGuildID);

					try {
						connection.destroy();
					}
					catch (error) {
						console.log(error);
					}
					finally {
						console.log(`stopped playing radio at ${guildName}.${oldChannel.name} due to no listeners`);
						client.user.setActivity();
					}
				}
			}, 500);
		}
	}
});

// Activity when user changes status
client.on('presenceUpdate', async (oldPresence, newPresence) => {
	const user = newPresence.user;
	const oldStatus = oldPresence?.status || 'unknown';
	const newStatus = newPresence.status;
	const guildId = newPresence.guild.id;
	const rariTesterBesterChannel = client.channels.cache.get(process.env.RARI_TESTER_BESTER_CHANNEL_ID);
	const leboBotChannel = client.channels.cache.get(process.env.LEBO_BOT_CHANNEL_ID);
	const now = dayjs();
	const startTime = dayjs().hour(17).minute(0);
	const endTime = dayjs().hour(3).minute(0);

	// Greet OG members
	if (['offline', 'idle', 'dnd', 'unknown'].includes(oldStatus) &&
		newStatus == 'online' &&
		guildId == process.env.LEBO_ID &&
		['rollomeister', 'stenado', '_lebo', 'sniff420', '.tristanv', 'daenen.'].includes(user.username) &&
		(now.isAfter(startTime) || now.isBefore(endTime))) {

		try {
			// Fetch random GIF from Tenor
			const url = `https://tenor.googleapis.com/v2/search?q=shooting&key=${process.env.TENOR_API_KEY}&limit=25&media_filter=gif`;
			const response = await fetch(url);
			const data = await response.json();
			let gifUrl = null;

			if (data.results && data.results.length) {
				const randomGif = data.results[Math.floor(Math.random() * data.results.length)];
				gifUrl = randomGif.media_formats.gif.url;
			}

			if (gifUrl) {
				await rariTesterBesterChannel.send({
					content: `${user.displayName} on tagasi`,
					files: [gifUrl],
				});
			}
			else {
				await rariTesterBesterChannel.send(`${user.displayName} on tagasi`);
			}

			console.log(`${user.username} on tagasi (${now.format('YYYY-MM-DD HH:mm:ss')})`);
		}
		catch (err) {
			console.error('Failed to fetch or send GIF:', err);
			rariTesterBesterChannel.send(`${user.displayName} on tagasi`);
		}
	}

	// Alert when somebody launches Deadlock game
	const oldGame = oldPresence?.activities[0]?.name;
	const newGame = newPresence.activities[0]?.name;

	if (newGame === 'Deadlock' && guildId == process.env.LEBO_ID) {
		console.log(`${user.tag} changed activity: ${oldGame || 'none'} → ${newGame || 'none'}`);

		try {
			// Fetch random GIF from Tenor
			const searchQuery = 'reloading';
			const url = `https://tenor.googleapis.com/v2/search?q=${searchQuery}&key=${process.env.TENOR_API_KEY}&limit=25&media_filter=gif`;
			const response = await fetch(url);
			const data = await response.json();

			let gifUrl = null;
			if (data.results && data.results.length) {
				const randomGif = data.results[Math.floor(Math.random() * data.results.length)];
				gifUrl = randomGif.media_formats.gif.url;
			}

			// Send message with text and GIF if available
			if (gifUrl) {
				await leboBotChannel.send({
					content: `${user.displayName} pani Deadlocki käima\n`,
					files: [gifUrl],
				});
			}
			else {
				// fallback if no GIF
				await leboBotChannel.send(`${user.displayName} pani deadlocki käima`);
			}

			console.log(`${user.username} pani deadlocki käima (${now.format('YYYY-MM-DD HH:mm:ss')})`);
		}
		catch (err) {
			console.error('Failed to fetch or send GIF:', err);
			leboBotChannel.send(`${user.displayName} pani deadlocki käima`);
		}
	}
});
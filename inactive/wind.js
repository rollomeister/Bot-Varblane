/* eslint-disable no-unused-vars */
const { SlashCommandBuilder, time } = require('discord.js');
const { request } = require('undici');
require('datejs');
require('moment');
const GIFEncoder = require('gif-encoder-2');
const { createCanvas, Image } = require('canvas');
const { createWriteStream, readdir } = require('fs');
const { promisify } = require('util');
const path = require('path');
const readdirAsync = promisify(readdir);
const fs = require('fs');

async function getJSONResponse(body) {
	let fullBody = '';

	for await (const data of body) {
		fullBody += data.toString();
	}

	return JSON.parse(fullBody);
}

module.exports = {
	data: new SlashCommandBuilder()
		.setName('weather')
		.setDescription('Returns today\'s wind, sunrise/sunset, sky images and forecast for Tallinn and Pärnu')
		.addStringOption(option =>
			option
				.setName('location')
				.setDescription('Choose forecast location')
				.setRequired(true)
				.addChoices(
					{ name: 'Tallinn', value: '0' },
					{ name: 'Pärnu', value: '1' },
				),
		),
	async execute(interaction) {
		interaction.reply('Working on it');
		const location = interaction.options.getString('location');
		const guild = interaction.client.guilds.cache.get(interaction.guild.id);
		const member = guild.members.cache.get(interaction.member.user.id);
		const memberName = member.user.username;
		const choices = [
			'Tallinn',
			'Pärnu',
		];
		console.log(`\n${memberName} requested wind readings near ${choices[location]}`);


		// ILMATEENISTUS
		const searchStation = [['Pirita', 'Tallinn-Harku'], ['Pärnu']];
		const url = 'https://www.ilmateenistus.ee/ilma_andmed/xml/observations.php';
		const XMLHttpRequest = require('xhr2');
		const xhr = new XMLHttpRequest();
		let reply = '';

		xhr.open('GET', url);
		xhr.onreadystatechange = function() {
			if (xhr.readyState === 4) {
				const parseString = require('xml2js').parseString;
				const xml = xhr.responseText;
				parseString(xml, function(err, result) {
					const stations = result.observations.station;

					for (let i = 0; i < stations.length; i++) {
						for (let n = 0; n < searchStation[location].length; n++) {
							if (stations[i].name == searchStation[location][n]) {
								reply += `${stations[i].name}\n`;
								reply += ((stations[i].phenomenon[0]) ? `fenomen: ${stations[i].phenomenon}\n` : '');
								reply += `õhutemperatuur: ${stations[i].airtemperature} °C\n`;
								reply += `tuule suund: ${stations[i].winddirection}°\n`;
								reply += `tuule kiirus: ${stations[i].windspeed} (${stations[i].windspeedmax}) m/s\n`;
								reply += ((stations[i].watertemperature[0]) ? `veetemperatuur: ${stations[i].watertemperature} °C\n` : '\n');
								reply += ((stations[i].waterlevel_eh2000[0]) ? `veetase: ${stations[i].waterlevel_eh2000} cm\n` : '\n');
							}
						}
					}
				});
			}
		};

		xhr.send();

		// TTÜ
		const miinisadam = '\n\nVanasadam\nhttp://on-line.msi.ttu.ee/miinisadam/graafik_tuul.php?_jpg_csimd=1&n=tuul&periood=86400\n';
		reply += miinisadam;
		interaction.reply(reply);
	},
};
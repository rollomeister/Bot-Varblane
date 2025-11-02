/* eslint-disable no-unused-vars */
require('datejs');
require('moment');
const { SlashCommandBuilder, time } = require('discord.js');
const { request } = require('undici');
const GIFEncoder = require('gif-encoder-2');
const { createCanvas, Image } = require('canvas');
const { createWriteStream, readdir } = require('fs');
const { promisify } = require('util');
const path = require('path');
const readdirAsync = promisify(readdir);
const fs = require('fs');



/* function createGif(algorithm, directory) {
	console.log('\nCREATING GIF');
	return new Promise(async resolve1 => {
		// read image directory
		const source = path.join(directory, 'resized');
		const destination = path.join(directory, 'output', `satellite-${algorithm}.gif`);
		const files = await readdirAsync(source);

		// find the width and height of the image
		const [width, height] = await new Promise(resolve2 => {
			const image = new Image();
			image.onload = () => resolve2([image.width, image.height]);
			image.src = path.join(source, files[0]);
		});

		console.log('GIF source: ' + source);
		console.log('GIF destination: ' + destination);
		console.log(files.length);
		console.log(width + 'px : ' + height + 'px');

		// create a write stream for GIF data
		const writeStream = createWriteStream(destination);
		// when stream closes GIF is created so resolve promise
		writeStream.on('close', () => {
			resolve1();
		});
		const encoder = new GIFEncoder(width, height, algorithm, true, files.length);

		// pipe encoder's read stream to our write stream
		encoder.createReadStream().pipe(writeStream);
		encoder.start();
		encoder.setDelay(70);
		// encoder.setFramesPerSecond();
		encoder.setThreshold(20);
		encoder.setQuality(10);
		encoder.on('progress', percent => {
			// do something with percent value
			console.log(percent + '%');
		});
		const canvas = createCanvas(width, height);
		const ctx = canvas.getContext('2d');

		// draw an image for each file and add frame to encoder
		for (const file of files) {
			await new Promise(resolve3 => {
				const image = new Image();
				image.onload = () => {
					ctx.drawImage(image, 0, 0);
					encoder.addFrame(ctx);
					resolve3();
				};
				image.src = path.join(source, file);
			});
		}
	});
} */

function createEmptyFiles(amount, directory) {
	console.log('\ncreating empty files');



	for (let i = 1; i <= amount; i++) {
		const file_name = (i < 10) ? directory + '\\input\\image0' + i + '.jpg' : directory + '\\input\\image' + i + '.jpg';
		console.log(file_name);
		fs.openSync(file_name, 'w');
	}
}

function downloadImages(URLlist, directory) {
	console.log('\ndownloading images');
	const download = require('image-downloader');

	directory = directory + '\\input';

	for (let i = 1; i <= URLlist.length ; i++) {
		const file_name = (i < 10) ? directory + '\\image0' + i + '.jpg' : directory + '\\image' + i + '.jpg';
		console.log(i + ': ' + file_name);
		console.log(i + ': ' + URLlist[i - 1]);

		const options = {
			url: URLlist[i - 1],
			dest: file_name,
		};

		download.image(options)
			.then(({ filename }) => {
				console.log(i + ': \tImage saved: ', file_name);
			})
			.catch((err) => console.error(err));
	}
}

function resizeImages(directory) {
	console.log('\nRESIZING IMAGES');
	const sharp = require('sharp');
	const source = directory + '\\input';
	const destination = directory + '\\resized';
	const files = fs.readdirSync(source);

	for (let i = 1; i <= files.length ; i++) {
		const file_name = (i < 10) ? '\\image0' + i + '.jpg' : '\\image' + i + '.jpg';
		const input_file_name = source + file_name;
		const output_file_name = destination + file_name;
		// console.log('input: ' + input_file_name);
		// console.log('output: ' + output_file_name);

		sharp(input_file_name)
			.resize({ height: 500 })
			.toFile(output_file_name)
			.then((data) => {
				// console.log('resized: ' + input_file_name);
			});
	}
}

async function getJSONResponse(body) {
	let fullBody = '';

	for await (const data of body) {
		fullBody += data.toString();
	}

	return JSON.parse(fullBody);
}

async function secondsToHms(d) {
	d = Number(d);
	const h = Math.floor(d / 3600);
	const m = Math.floor(d % 3600 / 60);
	const s = Math.floor(d % 3600 % 60);

	const hDisplay = h > 0 ? (h < 10 ? '0' + h : h) : '00';
	const mDisplay = m > 0 ? (m < 10 ? '0' + m : m) : '00';
	const sDisplay = s > 0 ? (s < 10 ? '0' + s : s) : '00';

	return hDisplay + ':' + mDisplay + ':' + sDisplay;
}

function timestampToDivisibleByFifteen(timestamp, iterate_forward) {
	let hours = Number(timestamp.slice(0, 2));
	let minutes = Number(timestamp.slice(2, 4));

	while (minutes % 15 != 0 && (hours == 0 || hours == 23)) {
		minutes = (iterate_forward) ? minutes + 1 : minutes - 1;

		if (minutes > 59) {
			hours++;
			minutes = 0;
		}
		else if (minutes == 1) {
			hours--;
			minutes = 59;
		}
	}

	hours = (hours < 10) ? '0' + hours : hours;
	hours = (hours < 1) ? '00' : hours;
	minutes = (minutes < 10) ? '0' + minutes : minutes;
	minutes = (minutes < 10) ? '00' : minutes;
	return hours.toString() + minutes.toString();
}

function prepareImageURLList(start_time, end_time, url) {
	console.log('\nPREPARING URLS');
	console.log('start time: ' + start_time + ' UTC');
	console.log('end time: ' + end_time + ' UTC');
	const list = [];
	let start_hours = Number(start_time.slice(0, 2));
	let start_minutes = Number(start_time.slice(2, 4));
	let end_hour = Number(end_time.slice(0, 2));
	let end_minute = Number(end_time.slice(2, 4));
	const today = new Date();
	const current_hour = today.getUTCHours();
	const current_minute = today.getUTCMinutes();
	console.log('current time: ' + current_hour + ':' + current_minute + ' UTC');
	console.log(current_hour < end_hour);
	console.log(current_minute < end_minute);
	url = 'http' + url.substring(5, url.length);

	if ((current_hour < end_hour) || ((current_hour === end_hour) && (current_minute < end_minute))) {
		end_hour = current_hour;
		end_minute = current_minute;
	}

	console.log('current time 2: ' + current_hour + ':' + current_minute + ' UTC');
	console.log('end time 2: ' + end_hour + ':' + end_minute + ' UTC');
	let i = 0;

	while ((start_hours < end_hour) || ((start_hours == end_hour) && (start_minutes <= end_minute))) {
		/* console.log('start time: ' + start_hours + ':' + start_minutes);
		console.log('end time: ' + end_hour + ':' + end_minute);
		console.log((start_hours < end_hour) + ' - ' + ((start_hours == end_hour) && (start_minutes <= end_minute)));
		console.log((start_hours < end_hour) + ' - ' + ((start_hours == end_hour) && (start_minutes <= end_minute))); */

		const start_hours_string = (start_hours < 10) ? '0' + start_hours : start_hours;
		const start_minutes_string = (start_minutes < 10) ? '0' + start_minutes : start_minutes;
		const url_string = url.substring(0, url.length - 4) + start_hours_string + start_minutes_string;
		console.log(url_string);
		list.push(url_string);
		start_minutes = start_minutes + 15;

		if (start_minutes == 60) {
			start_hours++;
			start_minutes = 0;
		}
		i++;
	}

	console.log('number of images needed: ' + list.length);

	return list;
}

module.exports = {
	data: new SlashCommandBuilder()
		.setName('satellite')
		.setDescription('Returns today\'s satellite images above Tallinn'),
	async execute(interaction) {
		interaction.reply('Working on it');
		const guild = interaction.client.guilds.cache.get(interaction.guild.id);
		const member = guild.members.cache.get(interaction.member.user.id);
		const memberName = member.user.username;
		console.log(`\n${memberName} requested satellite images above Tallinn`);
		let reply = '';

		// SUNSET AND SUNRISE TIMES
		const latitude = 59.4370;
		const longtitude = 24.7536;
		const sunset_API_url = 'https://api.sunrise-sunset.org/json?lat=' + latitude + '&formatted=0&lng=' + longtitude;
		const sunset_API_url_tomorrow = 'https://api.sunrise-sunset.org/json?lat=' + latitude + '&lng=' + longtitude + '&date=tomorrow';
		let sunrise;
		let sunset;
		let first_light;
		let last_light;
		let API_response = await request(sunset_API_url);
		let data = await getJSONResponse(API_response.body);

		if (data.status == 'OK') {
			sunrise = data.results.sunrise;
			sunset = data.results.sunset;
			first_light = data.results.civil_twilight_begin;
			last_light = data.results.civil_twilight_end;
			const day_length = await secondsToHms(data.results.day_length);

			// convert UTC to local time
			let sunrise_local_time = sunrise.slice(0, 19) + 'Z';
			const sunrise_date = new Date(sunrise_local_time);
			sunrise_local_time = sunrise_date.toString().slice(16, 24);

			let sunset_local_time = sunset.slice(0, 19) + 'Z';
			const sunset_date = new Date(sunset_local_time);
			sunset_local_time = sunset_date.toString().slice(16, 24);

			let first_light_local_time = first_light.slice(0, 19) + 'Z';
			const first_light_date = new Date(first_light_local_time);
			first_light_local_time = first_light_date.toString().slice(16, 24);

			let last_light_local_time = last_light.slice(0, 19) + 'Z';
			const last_light_date = new Date(last_light_local_time);
			last_light_local_time = last_light_date.toString().slice(16, 24);

			console.log('first light: ' + first_light_local_time);
			console.log('sunrise: ' + sunrise_local_time);
			console.log('sunset: ' + sunset_local_time);
			console.log('last light: ' + last_light_local_time);
			console.log('day_length: ' + day_length);

			API_response = await request(sunset_API_url_tomorrow);
			data = await getJSONResponse(API_response.body);
			let day_length_tomorrow = 0;

			if (data.status == 'OK') {
				day_length_tomorrow = data.results.day_length;
				console.log('day length tomorrow: ' + day_length_tomorrow);
			}

			reply += `\nfirst light: ${first_light_local_time}\n`;
			reply += `sunrise: ${sunrise_local_time}\n`;
			reply += `sunset: ${sunset_local_time}\n`;
			reply += `last light: ${last_light_local_time}\n`;
			reply += `day length: ${day_length}\n`;
			reply += `day length tomorrow: ${day_length_tomorrow}\n`;
		}
		else {
			console.log('ERROR: can\'t access sunrise API at https://api.sunrise-sunset.org/');
		}


		// SATELLITE IMAGES
		// make gif starting from 1 hour until sunrise until 1 hour after sunset or last image
		// URL: https://en.sat24.com/image?type=visual5HDComplete&region=scan&timestamp=202301170750

		// prepare URL list
		const date = new Date();
		const year = date.getUTCFullYear();
		const month = (date.getUTCMonth() < 9) ? '0' + (date.getUTCMonth() + 1) : date.getUTCMonth() + 1;
		const day = (date.getUTCDate() < 10) ? '0' + date.getUTCDate() : date.getUTCDate();

		let start_time = first_light.slice(11, 16).replaceAll(':', '');
		start_time = timestampToDivisibleByFifteen(start_time, false);
		let end_time = last_light.slice(11, 16).replaceAll(':', '');
		end_time = timestampToDivisibleByFifteen(end_time, true);

		const timestamp = `${year}${month}${day}${start_time}`;
		const satellite_url = 'https://en.sat24.com/image?type=visual5HDComplete&region=scan&timestamp=' + timestamp;
		const URLlist = prepareImageURLList(start_time, end_time, satellite_url);
		const image_directory = __dirname.substring(0, __dirname.length - 8) + 'data\\satellite-images';

		createEmptyFiles(URLlist.length, image_directory);
		interaction.editReply('downloading images');

		downloadImages(URLlist, image_directory);
		// await new Promise(r => setTimeout(r, 4000));
		// interaction.editReply('resizing');

		resizeImages(image_directory);
		// await new Promise(r => setTimeout(r, 1500));
		// interaction.editReply('rendering GIF');

		// createGif('octree', image_directory);


		// fs.mkdirSync(image_directory + '\\input');
		// fs.unlinkSync(image_directory + '\\input');
		//console.log(image_directory + '\\output\\satellite-octree.gif');

		/* interaction.editReply({
			files: [
				image_directory + '\\output\\satellite-octree.gif',
			],
		}); */
		// interaction.reply(reply);
	},
};
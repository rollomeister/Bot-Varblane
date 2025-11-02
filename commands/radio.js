const {
	SlashCommandBuilder,
	ActivityType,
	ClientVoiceManager,
} = require('discord.js');

const {
	joinVoiceChannel,
	createAudioPlayer,
	createAudioResource,
	AudioPlayerStatus,
} = require('@discordjs/voice');

const now = new Date();

const radioMap = new Map([
	[ 'Eestikas', 'http://185.31.240.229:8888/retro2.mp3' ],
	[ 'Sky Plus DNB', 'http://185.31.240.229:8888/NRJdnb' ],
	[ 'Legendaarne raadio', 'http://185.31.240.226:8888/Legendaarne' ],
	[ 'Rock FM', 'http://185.31.240.229:8888/rck' ],
	[ 'Rock FM Metal', 'http://185.31.240.229:8888/rckmetal' ],
	[ 'R2 Räpp', 'http://194.36.162.27/live/r2p.m3u8?short=true' ],
	[ 'Rapla Tre raadio', 'http://cdn.treraadio.ee/rapla-tre' ],
	[ 'Double Clap radio', 'http://s3.radio.co/scfd7273b2/listen' ],
	[ 'Raadio X', 'http://ice.leviracloud.eu/raadioX192-mp3' ],
	// [ 'Duo Country', 'https://le11.euddn.net/252c80937fa68793012e36e108e16821598b9461329099d5587838a5c716c37a15da3c1202eca5a21881134bec83b54909c322d77d88b513250cf9a05ce74b37b0e1eadc769741867f3bc462059e756c4e1a2d3c1bf0532faa5611dd2223e1094880135825f4328897aed3d663f4d3b09d52d082fba99a24fa78a6a765177682e1647acafe7e0d82363a56cbea7fbe962af8380bdc7b757a12c7c52a31466fb1173d800998f2fa66f81e35760d532e4ce49ef5a02a23332186b1d9c3f205c564/dc_duocountry.aac'],
]);

module.exports = {
	data: new SlashCommandBuilder()
		.setName('radio')
		.setDescription('Starts playing radio in your current voice channel.')
		.addStringOption(option =>
			option
				.setName('radio')
				.setDescription('Choose radio')
				.setRequired(true)
				.addChoices(
					...Array.from(radioMap, ([name, value]) => ({ name, value })),
				),
		),

	async execute(interaction) {
		const guild = interaction.client.guilds.cache.get(interaction.guild.id);
		const member = guild.members.cache.get(interaction.member.user.id);
		const voiceChannel = member.voice.channel;
		const player = createAudioPlayer();
		const memberName = member.user.username;
		const resource = createAudioResource(interaction.options.getString('radio'), { inlineVolume: true });
		resource.volume.setVolume(0.3);
		let connection = 0;

		const radio = [...radioMap].find(([, value]) => value === interaction.options.getString('radio'))?.[0];

		console.log(interaction.options.getString('radio'));
		console.log(radio);

		try {
			connection = joinVoiceChannel({
				channelId: voiceChannel.id,
				guildId: voiceChannel.guild.id,
				adapterCreator: voiceChannel.guild.voiceAdapterCreator,
			});
		}
		catch {
			interaction.reply('You must join a voice channel to play radio.');
			console.log(`${memberName} tried to start playing ${radio} in ${guild.name} (${now.toLocaleString()})`);
			return;
		}

		player.play(resource);
		connection.subscribe(player);

		player.on(AudioPlayerStatus.Playing, () => {
			console.log(`${memberName} started playing ${radio} in ${guild.name} (${now.toLocaleString()})`);
			interaction.client.user.setActivity(radio, { type: ActivityType.Listening });
		});

		// interaction.reply(`You started playing ${radio}.`);
	},
};
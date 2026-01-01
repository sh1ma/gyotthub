type DiscordWebhookPayload = {
	username: string;
	embeds: DiscordEmbed[];
};

type DiscordEmbed = {
	title?: string;
	description?: string;
	url?: string;
	author?: DiscordAuthor;
};

type DiscordAuthor = {
	name?: string;
	icon_url?: string;
};

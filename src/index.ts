import { simpleParser } from 'mailparser';

const FROM_GITHUB_EMAIL_ADDRESS_PATTERN = /^[a-zA-Z0-9._%+-]+@github\.com$/;
const SGMAIL_EMAIL_ADDRESS_PATTERN = /^[a-zA-Z0-9._%+-=]+@sgmail\.github\.com$/;

const GITHUB_EMAIL_VERIFICATION_EMAIL_SUBJECT = '[GitHub] Please verify your email address.';

const isAllowedEmail = (message: ForwardableEmailMessage) => {
	const from = message.from;
	if (!from) {
		return false;
	}
	return FROM_GITHUB_EMAIL_ADDRESS_PATTERN.test(from);
};

const isSgMailEmail = (message: ForwardableEmailMessage) => {
	const from = message.from;
	if (!from) {
		return false;
	}
	return SGMAIL_EMAIL_ADDRESS_PATTERN.test(from);
};

const isGitHubEmailVerificationEmail = (subject: string): boolean => {
	return subject === GITHUB_EMAIL_VERIFICATION_EMAIL_SUBJECT;
};

type GetEmailSubjectResult = [true, string] | [false, undefined];

const getEmailSubject = (message: ForwardableEmailMessage): GetEmailSubjectResult => {
	const subject = message.headers.get('Subject');
	if (!subject) {
		return [false, undefined];
	}

	if (isGitHubEmailVerificationEmail(subject)) {
		console.log('GitHub email verification email received', subject);
		return [false, undefined];
	}

	return [true, subject];
};

const streamToString = async (stream: ReadableStream<Uint8Array>): Promise<string> => {
	const reader = stream.getReader();
	const decoder = new TextDecoder();
	let result = '';

	while (true) {
		const { done, value } = await reader.read();
		if (done) {
			break;
		}
		if (value) {
			result += decoder.decode(value, { stream: true });
		}
	}

	// flush remaining decoded chars
	result += decoder.decode();

	return result;
};

type ParsedGitHubNotification = {
	avatarUrl?: string;
	title?: string;
	message?: string;
	url?: string;
	author?: string;
};

const decodeHtmlEntities = (text: string): string => {
	return text
		.replace(/&amp;/g, '&')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&quot;/g, '"')
		.replace(/&#39;/g, "'");
};

const stripHtmlTags = (html: string): string => {
	const withLineBreaks = html.replace(/<br\s*\/?>/gi, '\n');
	const withoutTags = withLineBreaks.replace(/<[^>]+>/g, '');
	return decodeHtmlEntities(withoutTags).trim();
};

/*
GitHub　avatar image is 20px by default. query parameter `s` is the size.
example: https://avatars.githubusercontent.com/u/22412947?s=20&amp;v=4
to: https://avatars.githubusercontent.com/u/22412947?s=140&v=4
*/
const scaleUpAvatarImageURL = (src: string) => {
	const decodedSrc = decodeURIComponent(src);
	const url = new URL(decodedSrc);
	url.searchParams.set('s', '140');
	return url.toString();
};

class GitHubNotificationParser {
	static async parse(html: string | undefined | null): Promise<ParsedGitHubNotification | null> {
		if (!html) {
			return null;
		}

		let avatarUrl: string | undefined;
		let url: string | undefined;
		let titleText = '';
		let authorText = '';
		let messageText = '';

		const htmlRewriter = new HTMLRewriter()
			// avatar image: first <img> (GitHub avatar が最初、その後にトラッキングピクセル)
			.on('img:first-of-type', {
				element: (element) => {
					if (!avatarUrl) {
						const src = element.getAttribute('src');
						if (src) {
							avatarUrl = scaleUpAvatarImageURL(src);
						}
					}
				},
			})
			// title: 最初の <div> 全体のテキスト
			.on('div:first-of-type', {
				text: (text) => {
					titleText += text.text;
				},
			})
			// author: その <div> 内の最初の <strong>
			.on('div:first-of-type strong:first-of-type', {
				text: (text) => {
					authorText += text.text;
				},
			})
			// url: その <div> 内の最初の <a href>
			.on('div:first-of-type a[href]:first-of-type', {
				element: (element) => {
					if (!url) {
						const href = element.getAttribute('href');
						if (href) {
							url = href;
						}
					}
				},
			})
			// message: 最初の <p dir="auto"> のテキスト
			.on('p[dir="auto"]:first-of-type', {
				text: (text) => {
					messageText += text.text;
				},
			});

		// HTMLRewriter は Response/ReadableStream を処理するので、HTML 文字列を Response に包む
		const response = new Response(html, {
			headers: {
				'Content-Type': 'text/html; charset=utf-8',
			},
		});

		// transform を最後まで流してハンドラを動かす
		await htmlRewriter.transform(response).text();

		const result: ParsedGitHubNotification = {
			avatarUrl,
			title: titleText.trim() || undefined,
			author: authorText.trim() || undefined,
			message: messageText.trim() || undefined,
			url,
		};

		if (!result.avatarUrl && !result.title && !result.message && !result.url && !result.author) {
			return null;
		}

		console.log('result', result);

		return result;
	}
}

const parseGitHubNotificationHtml = async (html: string | undefined | null): Promise<ParsedGitHubNotification | null> => {
	return await GitHubNotificationParser.parse(html);
};

const parseEmailContent = async (message: ForwardableEmailMessage) => {
	const rawText = await streamToString(message.raw);
	const parsed = await simpleParser(rawText);
	return parsed.html;
};

const sendDiscordMessage = async (body: string, webhookUrl: string) => {
	const response = await fetch(webhookUrl, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
		},
		body,
	});
	return response;
};

export default {
	async email(message, env, ctx) {
		const DISCORD_GITHUB_EMAIL_NOTIFICATION_WEBHOOK_URL = env.DISCORD_GITHUB_EMAIL_NOTIFICATION_WEBHOOK_URL;

		if (!DISCORD_GITHUB_EMAIL_NOTIFICATION_WEBHOOK_URL) {
			console.error('DISCORD_WEBHOOK_URL is not set');
			return;
		}

		if (!isAllowedEmail(message)) {
			if (isSgMailEmail(message)) {
				console.log('SGMail email received', message.from);
				await message.forward(env.REDIRECT_EMAIL_ADDRESS);
				return;
			}
			console.log('Email address not allowed', message.from);
			message.setReject('Address not allowed');
			return;
		}

		const [ok, subject] = getEmailSubject(message);
		if (!ok) {
			return;
		}

		const html = await parseEmailContent(message);
		const parsed = await parseGitHubNotificationHtml(html);
		console.log('html', html);
		console.log('parsed', parsed);
		if (!parsed) {
			console.log('GitHub notification email not parsed', html);
			return;
		}

		console.log('parsed', parsed);

		const body = JSON.stringify({
			username: 'Gyotthub',
			embeds: [
				{
					// 例: "sh1ma left a comment (sh1ma/test#1)"
					title: parsed.title ?? subject,
					// コメント本文
					description: parsed.message ?? '',
					// issuecomment へのリンク
					url: parsed.url ?? '',
					author:
						parsed.author || parsed.avatarUrl
							? {
									name: parsed.author ?? undefined,
									icon_url: parsed.avatarUrl ?? undefined,
							  }
							: undefined,
				},
			],
		});

		await ctx.waitUntil(
			(async () => {
				const response = await sendDiscordMessage(body, DISCORD_GITHUB_EMAIL_NOTIFICATION_WEBHOOK_URL);
				return response;
			})()
		);
	},
} satisfies ExportedHandler<Env>;

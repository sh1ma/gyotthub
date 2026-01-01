type IssueCommentData = {
	author: { name: string | null; avatarUrl: string | null };
	title: string | null;
	comment: string | null;
	url: string | null;
};

type OpenPullRequestData = {
	author: { name: string | null; avatarUrl: string | null };
	title: string | null;
	url: string | null;
};

type ClosePullRequestData = {
	author: { name: string | null; avatarUrl: string | null };
	title: string | null;
	url: string | null;
};

type ReviewRequestData = {
	author: { name: string | null; avatarUrl: string | null };
	title: string | null;
	url: string | null;
};

type GitHubNotification =
	| { type: 'issue_comment'; data: IssueCommentData }
	| { type: 'open_pull_request'; data: OpenPullRequestData }
	| { type: 'close_pull_request'; data: ClosePullRequestData }
	| { type: 'review_request'; data: ReviewRequestData };

const githubNotificationToDiscordEmbed = (notification: GitHubNotification): DiscordEmbed => {
	switch (notification.type) {
		case 'issue_comment':
			return {
				title: notification.data.title ?? undefined,
				description: notification.data.comment ?? undefined,
				url: notification.data.url ?? undefined,
				author: {
					name: notification.data.author.name ?? undefined,
					icon_url: notification.data.author.avatarUrl ?? undefined,
				},
			};
		case 'open_pull_request':
			return {
				title: notification.data.title ?? undefined,
				url: notification.data.url ?? undefined,
				author: {
					name: notification.data.author.name ?? undefined,
					icon_url: notification.data.author.avatarUrl ?? undefined,
				},
			};
		case 'close_pull_request':
			return {
				title: notification.data.title ?? undefined,
				url: notification.data.url ?? undefined,
			};
		case 'review_request':
			return {
				title: notification.data.title ?? undefined,
				url: notification.data.url ?? undefined,
				author: {
					name: notification.data.author.name ?? undefined,
					icon_url: notification.data.author.avatarUrl ?? undefined,
				},
			};
		default:
			throw new Error(`Unknown notification type: ${notification}`);
	}
};

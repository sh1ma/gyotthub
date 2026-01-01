export const issueCommentParser = () => {
	const result: IssueCommentData = {
		author: { name: null, avatarUrl: null },
		title: null,
		comment: null,
		url: null,
	};

	const htmlRewriter = new HTMLRewriter()
		// avatar image: first <img> (GitHub avatar が最初、その後にトラッキングピクセル)
		.on('img:first-of-type', {
			element: (element) => {
				if (!result.author?.avatarUrl) {
					const src = element.getAttribute('src');
					if (src) {
						result.author.avatarUrl = scaleUpAvatarImageURL(src);
					}
				}
			},
		})
		// title: 最初の <div> 全体のテキスト
		.on('div:first-of-type', {
			text: (text) => {
				result.title = text.text;
			},
		})
		// author: その <div> 内の最初の <strong>
		.on('div:first-of-type strong:first-of-type', {
			text: (text) => {
				result.author.name = text.text;
			},
		})
		// url: その <div> 内の最初の <a href>
		.on('div:first-of-type a[href]:first-of-type', {
			element: (element) => {
				if (!result.url) {
					const href = element.getAttribute('href');
					if (href) {
						result.url = href;
					}
				}
			},
		})
		// message: 最初の <p dir="auto"> のテキスト
		.on('p[dir="auto"]', {
			text: (text) => {
				result.comment = text.text;
			},
		});
};

/*

*/
export const parseGitHubEmail = (subject: string, html: string) => {
	const htmlRewriter = new HTMLRewriter();
	htmlRewriter.transform(html).text();
	return result;
};

/*
GitHub avatar image is 20px by default. query parameter `s` is the size.
example: https://avatars.githubusercontent.com/u/22412947?s=20&amp;v=4
to: https://avatars.githubusercontent.com/u/22412947?s=140&v=4
*/
const scaleUpAvatarImageURL = (src: string) => {
	const decodedSrc = decodeURIComponent(src);
	const url = new URL(decodedSrc);
	url.searchParams.set('s', '140');
	return url.toString();
};

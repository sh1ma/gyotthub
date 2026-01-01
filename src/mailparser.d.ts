declare module 'mailparser' {
	export function simpleParser(source: string): Promise<ParsedMail>;
	export interface ParsedMail {
		html: string;
	}
}

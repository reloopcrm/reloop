export const SECURITY_PATH = "/security";

export const MAILBOX_ACCESS_PROVIDERS = [
	"any",
	"google",
	"microsoft",
	"imap",
] as const;

export type MailboxAccessProvider = (typeof MAILBOX_ACCESS_PROVIDERS)[number];

export const MAILBOX_ACCESS = {
	title: "What Reloop can and cannot do with your mailbox",
	link: "Read the security page",
	lines: {
		any: [
			"Brings in: the mail of the mailbox you connect, and with Google your calendar meetings.",
			"Sends: nothing. Reloop never sends, deletes or changes mail in your mailbox.",
			"Gmail and Outlook give a read-only permission. Over IMAP every folder is opened read only.",
			"Disconnect in Settings at any time. New mail stops arriving. Delete synced data removes the stored mail.",
		],
		google: [
			"Brings in: your Gmail mail and your Google Calendar meetings.",
			"Sends: nothing. The permission is read only, so Reloop cannot send, delete or change anything in your Google account.",
			"Google asks for mail and calendar in one step, and both are needed. The calendar puts your meetings on the matching company.",
			"Revoke the access in Settings at any time. Reloop ends the grant at Google and deletes its stored tokens. Use Delete synced data first to remove the stored mail and meetings.",
		],
		microsoft: [
			"Brings in: your Outlook mail. No calendar permission is requested.",
			"Sends: nothing. The permission is read only, so Reloop cannot send, delete or change anything in your mailbox.",
			"Revoke the access in Settings at any time. Reloop deletes its stored tokens and new mail stops arriving. The consent in your Microsoft account stays until you remove it there.",
			"Use Delete synced data first to remove the stored mail.",
		],
		imap: [
			"Brings in: the mail in this mailbox. Reloop opens every folder read only.",
			"Sends: nothing. Reloop never sends, deletes or changes a message in this mailbox.",
			"An IMAP password can do more than read. Use an app password where your provider offers one. Reloop stores it encrypted.",
			"Remove the mailbox in Settings at any time. New mail stops arriving and the stored password is deleted. What is already filed stays.",
		],
	},
} as const satisfies {
	title: string;
	link: string;
	lines: Record<MailboxAccessProvider, readonly string[]>;
};

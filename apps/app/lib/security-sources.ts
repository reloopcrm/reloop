import { REPO_URL } from "@/components/site";

export const SECURITY_SOURCES = {
	branch: "main",
	lines: {
		gmailScope: {
			file: "packages/auth/src/scopes.ts",
			line: 14,
			holds: "gmail.readonly",
		},
		calendarScope: {
			file: "packages/auth/src/scopes.ts",
			line: 16,
			holds: "calendar.readonly",
		},
		outlookScope: {
			file: "packages/auth/src/scopes.ts",
			line: 17,
			holds: "Mail.Read",
		},
		imapReadOnly: {
			file: "apps/api/src/imap/imap.client.ts",
			line: 183,
			holds: "readOnly: true",
		},
		tokenEncryption: {
			file: "packages/auth/src/auth.ts",
			line: 100,
			holds: "encryptOAuthTokens: true",
		},
		passwordSeal: {
			file: "packages/db/src/secrets.ts",
			line: 10,
			holds: "aes-256-gcm",
		},
		googleRevoke: {
			file: "apps/api/src/mailbox/mailbox-token.service.ts",
			line: 28,
			holds: "oauth2.googleapis.com/revoke",
		},
		purge: {
			file: "apps/api/src/google/google-connection.service.ts",
			line: 155,
			holds: "emailMessage.deleteMany",
		},
	},
} as const satisfies {
	branch: string;
	lines: Record<string, { file: string; line: number; holds: string }>;
};

export type SecuritySource = keyof typeof SECURITY_SOURCES.lines;

export function sourceUrl(source: SecuritySource): string {
	const { file, line } = SECURITY_SOURCES.lines[source];
	return `${REPO_URL}/blob/${SECURITY_SOURCES.branch}/${file}#L${line}`;
}

import { describe, expect, it } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { MAILBOX_ACCESS, MAILBOX_ACCESS_PROVIDERS } from "@/lib/mailbox-access";
import { ConnectMailbox } from "./connect-mailbox";
import { MailboxAccess } from "./mailbox-access";

const SECURITY = "https://crm.example.com/security";

const DASHES = /[‒–—―]/;

function text(markup: string): string {
	return markup
		.replace(/<[^>]+>/g, " ")
		.replace(/&#x27;/g, "'")
		.replace(/&amp;/g, "&");
}

describe("MailboxAccess", () => {
	for (const provider of MAILBOX_ACCESS_PROVIDERS) {
		it(`says what comes in and that nothing is sent for ${provider}`, () => {
			const markup = renderToStaticMarkup(
				<MailboxAccess provider={provider} securityHref={SECURITY} />,
			);
			const shown = text(markup);

			expect(shown).toContain(MAILBOX_ACCESS.title);
			expect(shown).toContain("Brings in:");
			expect(shown).toContain("Sends: nothing.");
			for (const line of MAILBOX_ACCESS.lines[provider])
				expect(shown).toContain(line);
			expect(markup).toContain(`href="${SECURITY}"`);
		});
	}

	it("shows no link where the security page is not served", () => {
		const markup = renderToStaticMarkup(
			<MailboxAccess provider="any" securityHref={null} />,
		);

		expect(markup).not.toContain("<a ");
		expect(text(markup)).toContain(MAILBOX_ACCESS.title);
	});

	it("names the calendar wherever Google is asked", () => {
		for (const provider of ["any", "google"] as const)
			expect(MAILBOX_ACCESS.lines[provider].join(" ")).toContain("calendar");
	});

	it("promises a read-only permission only where the provider enforces it", () => {
		expect(MAILBOX_ACCESS.lines.imap.join(" ")).not.toContain("cannot");
		expect(MAILBOX_ACCESS.lines.imap.join(" ")).toContain(
			"An IMAP password can do more than read.",
		);
	});

	it("writes no dash", () => {
		const all = [
			MAILBOX_ACCESS.title,
			MAILBOX_ACCESS.link,
			...Object.values(MAILBOX_ACCESS.lines).flat(),
		];

		expect(all.filter((line) => DASHES.test(line))).toEqual([]);
	});
});

describe("ConnectMailbox with the access block", () => {
	it("shows the block under the action, with the security link beside the one button", () => {
		const markup = renderToStaticMarkup(
			<ConnectMailbox
				connected={false}
				href="/acme/settings/connections"
				access={<MailboxAccess provider="any" securityHref={SECURITY} />}
			/>,
		);

		expect(text(markup)).toContain(MAILBOX_ACCESS.title);
		expect(markup.match(/<a /g) ?? []).toHaveLength(2);
		expect(markup.match(/data-slot="button"/g) ?? []).toHaveLength(1);
	});

	it("shows no block once a mailbox is connected", () => {
		const markup = renderToStaticMarkup(
			<ConnectMailbox
				connected={true}
				href="/acme/settings/connections"
				access={<MailboxAccess provider="any" securityHref={SECURITY} />}
			/>,
		);

		expect(markup).toBe("");
	});
});

"use client";

import { Link } from "@crm/ui/components/link";
import { useT } from "@/lib/i18n/client";
import {
	MAILBOX_ACCESS,
	type MailboxAccessProvider,
} from "@/lib/mailbox-access";

export function MailboxAccess({
	provider,
	securityHref,
}: {
	provider: MailboxAccessProvider;
	securityHref: string;
}) {
	const t = useT();

	return (
		<section className="flex w-full flex-col gap-2 text-left text-sm">
			<h2 className="font-medium text-foreground">{t(MAILBOX_ACCESS.title)}</h2>
			<ul className="flex list-disc flex-col gap-1 pl-4 text-muted-foreground">
				{MAILBOX_ACCESS.lines[provider].map((line) => (
					<li key={line}>{t(line)}</li>
				))}
			</ul>
			<p className="text-muted-foreground">
				<Link href={securityHref} target="_blank" rel="noreferrer">
					{t(MAILBOX_ACCESS.link)}
				</Link>
			</p>
		</section>
	);
}

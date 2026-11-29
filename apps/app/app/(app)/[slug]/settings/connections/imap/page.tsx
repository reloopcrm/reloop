import type { Metadata } from "next";
import { Suspense } from "react";
import { MailboxAccess } from "@/components/mailbox-access";
import { getT } from "@/lib/i18n/server";
import { SECURITY_PATH } from "@/lib/mailbox-access";
import { requireSession } from "@/lib/session";
import { marketingUrl } from "@/lib/site-links";
import { HydrateClient } from "@/lib/trpc/hydrate";
import { getServerQueryClient, getServerTrpc } from "@/lib/trpc/server";
import { ConnectionPage, ConnectionPageLoading } from "../connection-page";
import { ImapConnection } from "../imap-connection";

export async function generateMetadata(): Promise<Metadata> {
	const t = await getT();
	return { title: t("Mailbox (IMAP)") };
}

export default function ImapConnectionPage(props: {
	params: Promise<{ slug: string }>;
}) {
	return (
		<Suspense fallback={<ConnectionPageLoading />}>
			<ImapConnectionPageContent {...props} />
		</Suspense>
	);
}

async function ImapConnectionPageContent({
	params,
}: {
	params: Promise<{ slug: string }>;
}) {
	const [, { slug }] = await Promise.all([requireSession(), params]);

	const trpc = getServerTrpc();
	const queryClient = getServerQueryClient();
	await queryClient.prefetchQuery(trpc.imap.status.queryOptions());

	return (
		<HydrateClient>
			<ConnectionPage>
				<ImapConnection
					slug={slug}
					access={
						<MailboxAccess
							provider="imap"
							securityHref={marketingUrl(SECURITY_PATH)}
						/>
					}
				/>
			</ConnectionPage>
		</HydrateClient>
	);
}

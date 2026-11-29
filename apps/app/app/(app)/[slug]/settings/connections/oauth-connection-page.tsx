import type { MailboxProviderId } from "@crm/auth/scopes";
import { type ReactNode, Suspense } from "react";
import { MailboxAccess } from "@/components/mailbox-access";
import { SECURITY_PATH } from "@/lib/mailbox-access";
import { marketingUrl } from "@/lib/site-links";
import { ConnectionPage, ConnectionPageLoading } from "./connection-page";
import { reconnectedOf } from "./mailbox-link";

export type ConnectionQuery = Record<string, string | string[] | undefined>;

type OAuthConnectionPageProps = {
	connection: React.ComponentType<{
		slug: string;
		connectError?: string;
		reconnected?: boolean;
		access?: ReactNode;
	}>;
	params: Promise<{ slug: string }>;
	provider: MailboxProviderId;
	searchParams: Promise<ConnectionQuery>;
};

export function OAuthConnectionPage(props: OAuthConnectionPageProps) {
	return (
		<Suspense fallback={<ConnectionPageLoading />}>
			<OAuthConnectionPageContent {...props} />
		</Suspense>
	);
}

export function connectErrorOf(query: ConnectionQuery, provider: string) {
	return first(query.provider) === provider ? first(query.error) : undefined;
}

async function OAuthConnectionPageContent({
	connection: Connection,
	params,
	provider,
	searchParams,
}: OAuthConnectionPageProps) {
	const [{ slug }, query] = await Promise.all([params, searchParams]);

	return (
		<ConnectionPage>
			<Connection
				access={
					<MailboxAccess
						provider={provider}
						securityHref={marketingUrl(SECURITY_PATH)}
					/>
				}
				connectError={connectErrorOf(query, provider)}
				reconnected={reconnectedOf(query, provider)}
				slug={slug}
			/>
		</ConnectionPage>
	);
}

function first(value: string | string[] | undefined) {
	return Array.isArray(value) ? value[0] : value;
}

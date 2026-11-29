"use client";

import Launch from "@carbon/icons-react/es/Launch";
import Warning from "@carbon/icons-react/es/Warning";
import {
	Alert,
	AlertAction,
	AlertDescription,
	AlertTitle,
} from "@crm/ui/components/alert";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@crm/ui/components/alert-dialog";
import GoogleLogo from "@crm/ui/components/brand-logos/google";
import { Button } from "@crm/ui/components/button";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@crm/ui/components/card";
import { Icon } from "@crm/ui/components/icon";
import { Label } from "@crm/ui/components/label";
import { Spinner } from "@crm/ui/components/spinner";
import { StatusIndicator } from "@crm/ui/components/status-indicator";
import { Switch } from "@crm/ui/components/switch";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { type ReactNode, useId, useState } from "react";
import { toast } from "sonner";
import { LocalRelativeTime } from "@/components/local-date-time";
import { useErrorMessage, useT } from "@/lib/i18n/client";
import { importProgressOf } from "@/lib/import-progress";
import { isSyncing, SYNC_POLL_MS } from "@/lib/sync-status";
import { useCrmCache } from "@/lib/trpc/cache";
import { useTRPC } from "@/lib/trpc/client";
import {
	GOOGLE_CONNECT_ERROR_FALLBACK,
	GOOGLE_CONNECT_ERRORS,
} from "./connection-copy";
import {
	DEFAULT_IMPORT_HISTORY,
	historyOf,
	ImportHistoryField,
	ImportHistoryRow,
	type ImportHistoryValue,
	ImportProgress,
	importSinceFor,
} from "./import-history";
import {
	failureSignature,
	mailboxNeedsReconnect,
	mailboxReconnected,
} from "./mailbox-status";
import { OAuthAppCard } from "./oauth-app-card";
import { useMailboxLink, useReconnectedCheck } from "./use-mailbox-link";

const SOURCES = {
	calendar: {
		label: "Meetings",
		autoCreate: "Add the company and contact when you meet someone new",
	},
	gmail: {
		label: "Email",
		autoCreate: "Add the company and contact when you reply to someone new",
	},
} as const;

const RESOLVE_HOSTS = [
	"console.cloud.google.com",
	"console.developers.google.com",
	"support.google.com",
	"myaccount.google.com",
];

function resolveLink(error: string): string | undefined {
	const found = error.match(/https?:\/\/[^\s)]+/)?.[0];
	if (!found) return undefined;

	try {
		const url = new URL(found);
		const allowed =
			url.protocol === "https:" &&
			RESOLVE_HOSTS.some(
				(host) => url.hostname === host || url.hostname.endsWith(`.${host}`),
			);
		return allowed ? url.toString() : undefined;
	} catch {
		return undefined;
	}
}

function explain(error: string) {
	return {
		summary: error.split(/(?<=\.)\s/)[0] ?? error,
		url: resolveLink(error),
	};
}

function ConnectGoogle({
	slug,
	connectError,
	access,
}: {
	slug: string;
	connectError?: string;
	access?: ReactNode;
}) {
	const t = useT();
	const trpc = useTRPC();
	const historyId = useId();
	const [history, setHistory] = useState<ImportHistoryValue>(
		DEFAULT_IMPORT_HISTORY,
	);
	const { pending, link } = useMailboxLink("google", slug);

	const remember = useMutation(trpc.google.setImportSince.mutationOptions());

	return (
		<Card>
			<CardHeader>
				<CardTitle>
					<div className="flex items-center gap-2">
						Google
						<StatusIndicator
							size="sm"
							tone="neutral"
							label={t("Not connected")}
						/>
					</div>
				</CardTitle>
				<CardDescription>
					{t(
						"Read-only Gmail and Calendar. Only conversations with companies or contacts in the CRM are stored.",
					)}{" "}
					{t(
						"Imported email is visible to every member of this workspace. Connect only a mailbox approved for team access.",
					)}
				</CardDescription>

				<CardAction>
					<Button
						size="sm"
						disabled={pending}
						onClick={() => {
							link("connect", () =>
								remember.mutateAsync({ importSince: importSinceFor(history) }),
							);
						}}
						type="button"
					>
						{pending ? (
							<Spinner data-icon="inline-start" />
						) : (
							<GoogleLogo data-icon="inline-start" className="size-4" />
						)}
						{t("Connect")}
					</Button>
				</CardAction>
			</CardHeader>

			<CardContent>
				{connectError ? (
					<Alert variant="destructive">
						<Icon icon={Warning} />
						<AlertTitle>{t("Google did not finish connecting")}</AlertTitle>
						<AlertDescription>
							{t(
								GOOGLE_CONNECT_ERRORS.get(connectError) ??
									GOOGLE_CONNECT_ERROR_FALLBACK,
							)}
						</AlertDescription>
					</Alert>
				) : null}

				<ImportHistoryField
					id={historyId}
					value={history}
					disabled={pending}
					onChange={setHistory}
				/>

				{access}
			</CardContent>
		</Card>
	);
}

export function GoogleConnection({
	slug,
	connectError,
	reconnected = false,
	access,
}: {
	slug: string;
	connectError?: string;
	reconnected?: boolean;
	access?: ReactNode;
}) {
	const t = useT();
	const errorMessage = useErrorMessage();
	const trpc = useTRPC();
	const cache = useCrmCache();
	const queryClient = useQueryClient();

	const historyId = useId();
	const reconnect = useMailboxLink("google", slug);

	const status = useQuery({
		...trpc.google.status.queryOptions(),
		refetchInterval: (query) =>
			query.state.data?.sources.some(
				(source) =>
					isSyncing(source.status) || source.backfill?.state === "running",
			)
				? SYNC_POLL_MS
				: false,
	});

	const purge = useMutation(
		trpc.google.purgeSyncedData.mutationOptions({
			onSuccess: async (result) => {
				await cache.google();
				toast.success(
					t("Removed {count} synced items.", { count: result.purged }),
				);
			},
			onError: (error) => toast.error(errorMessage(error.message)),
		}),
	);

	const revoke = useMutation(
		trpc.google.revokeAccess.mutationOptions({
			onSuccess: (result) => {
				if (!result.revoked) {
					toast.error(
						t(
							"Google did not accept it. Nothing changed. Remove the CRM in your Google account.",
						),
					);
					cache.google({ settle: "record" });
					return;
				}

				window.location.assign(
					status.data?.required ? "/" : `/${slug}/settings/connections`,
				);
			},
			onError: (error) => toast.error(errorMessage(error.message)),
		}),
	);

	const setAutoCreate = useMutation(
		trpc.google.setAutoCreate.mutationOptions({
			onSuccess: () => cache.google({ settle: "record" }),
			onError: (error) => toast.error(errorMessage(error.message)),
		}),
	);

	const setImportSince = useMutation(
		trpc.google.setImportSince.mutationOptions({
			onSuccess: () => cache.google({ settle: "record" }),
			onError: (error) => toast.error(errorMessage(error.message)),
		}),
	);

	const [insistence, setInsistence] = useState(0);

	const syncNow = useMutation(
		trpc.google.syncNow.mutationOptions({
			onSuccess: async () => {
				const before = failureSignature(status.data?.sources ?? []);
				await cache.google();

				const after = failureSignature(
					queryClient.getQueryData(trpc.google.status.queryKey())?.sources ??
						[],
				);

				if (after && after === before) setInsistence((count) => count + 1);
			},
			onError: (error) => toast.error(errorMessage(error.message)),
		}),
	);

	useReconnectedCheck(reconnected, () =>
		syncNow.mutate(undefined, {
			onSuccess: (result) => {
				if (mailboxReconnected(result)) {
					toast.success(
						t("{provider} is connected again.", { provider: "Google" }),
					);
				}
			},
		}),
	);

	if (!status.data) return null;

	const { sources, hasRefreshToken, configured, linked, required } =
		status.data;

	if (!configured) return <OAuthAppCard provider="google" />;
	if (!linked)
		return (
			<>
				<ConnectGoogle
					slug={slug}
					connectError={connectError}
					access={access}
				/>
				<OAuthAppCard provider="google" />
			</>
		);

	const failing = sources.filter(
		(source) => source.status === "NEEDS_RECONNECT" || source.lastError,
	);
	const lastSyncedAt = sources
		.map((source) => source.lastSyncedAt)
		.filter((at): at is string => at !== null)
		.sort()
		.at(-1);

	const healthy = failing.length === 0 && hasRefreshToken;
	const needsReconnect = mailboxNeedsReconnect({
		hasRefreshToken,
		sources,
	});
	const mail = sources.find((source) => source.source === "gmail");
	const progress = importProgressOf(mail?.backfill);
	const reading = healthy && mail?.backfill?.state === "running";

	return (
		<Card>
			<CardHeader>
				<CardTitle>
					<div className="flex items-center gap-2">
						Google
						<StatusIndicator
							size="sm"
							tone={!healthy ? "warning" : reading ? "info" : "success"}
							label={
								!healthy
									? t("Needs attention")
									: reading
										? t("Reading mail")
										: t("Connected")
							}
						/>
					</div>
				</CardTitle>
				<CardDescription>
					{t(
						"Meetings and email threads land on the matching company as they happen.",
					)}
				</CardDescription>

				<CardAction>
					{needsReconnect ? (
						<Button
							size="sm"
							disabled={reconnect.pending}
							onClick={() => {
								reconnect.link("reconnect");
							}}
							type="button"
						>
							{reconnect.pending ? (
								<Spinner data-icon="inline-start" />
							) : (
								<GoogleLogo data-icon="inline-start" className="size-4" />
							)}
							{t("Reconnect")}
						</Button>
					) : (
						<Button
							variant="contrast"
							size="sm"
							disabled={syncNow.isPending}
							onClick={() => syncNow.mutate()}
						>
							{syncNow.isPending ? t("Checking…") : t("Check now")}
						</Button>
					)}
				</CardAction>
			</CardHeader>

			<CardContent>
				{connectError ? (
					<Alert variant="destructive">
						<Icon icon={Warning} />
						<AlertTitle>{t("Google did not finish connecting")}</AlertTitle>
						<AlertDescription>
							{t(
								GOOGLE_CONNECT_ERRORS.get(connectError) ??
									GOOGLE_CONNECT_ERROR_FALLBACK,
							)}
						</AlertDescription>
					</Alert>
				) : null}

				{!hasRefreshToken ? (
					<Alert variant="destructive" attention={insistence}>
						<Icon icon={Warning} />
						<AlertTitle>
							{t("Google did not return a refresh token")}
						</AlertTitle>
						<AlertDescription>
							{t("Reconnect to ask again. You lose nothing.")}
						</AlertDescription>
					</Alert>
				) : failing.length > 0 ? (
					failing.map((source) => {
						const { summary, url } = explain(
							source.lastError ?? t("Google needs reconnecting."),
						);

						return (
							<Alert
								key={source.source}
								variant="destructive"
								attention={insistence}
							>
								<Icon icon={Warning} />
								<AlertTitle>
									{t("{source} sync failed", {
										source: t(SOURCES[source.source].label),
									})}
								</AlertTitle>
								<AlertDescription>{t(summary)}</AlertDescription>

								{url ? (
									<AlertAction>
										<Button variant="contrast" size="xs" asChild>
											<a href={url} target="_blank" rel="noreferrer">
												{t("Resolve")}
												<Icon icon={Launch} data-icon="inline-end" />
											</a>
										</Button>
									</AlertAction>
								) : null}
							</Alert>
						);
					})
				) : (
					<p className="text-muted-foreground text-xs">
						{lastSyncedAt ? (
							<>
								{t("Last checked")} <LocalRelativeTime date={lastSyncedAt} />
							</>
						) : (
							t("Waiting for the first check")
						)}
					</p>
				)}

				{healthy && progress ? <ImportProgress progress={progress} /> : null}

				{sources.map((source) => {
					const copy = SOURCES[source.source];

					return (
						<div
							key={source.source}
							className="flex items-center justify-between gap-6"
						>
							<Label
								htmlFor={`auto-create-${source.source}`}
								className="flex flex-col items-start gap-1"
							>
								<span className="text-sm">{t(copy.label)}</span>
								<span className="font-normal text-muted-foreground text-xs">
									{t(copy.autoCreate)}
								</span>
							</Label>

							<Switch
								id={`auto-create-${source.source}`}
								checked={source.autoCreate}
								disabled={setAutoCreate.isPending}
								onCheckedChange={(enabled) =>
									setAutoCreate.mutate({ source: source.source, enabled })
								}
							/>
						</div>
					);
				})}

				<ImportHistoryRow
					id={historyId}
					value={historyOf(mail?.importSince ?? null)}
					disabled={setImportSince.isPending}
					onChange={(value) =>
						setImportSince.mutate({ importSince: importSinceFor(value) })
					}
				/>

				<CardFooter>
					<div className="-ml-2 flex flex-wrap items-center gap-1 text-muted-foreground">
						<AlertDialog>
							<AlertDialogTrigger asChild>
								<Button variant="ghost" size="xs" disabled={purge.isPending}>
									{t("Delete synced data")}
								</Button>
							</AlertDialogTrigger>

							<AlertDialogContent>
								<AlertDialogHeader>
									<AlertDialogTitle>
										{t("Delete synced data?")}
									</AlertDialogTitle>
									<AlertDialogDescription>
										{t(
											"Every email and meeting from Google is removed from the CRM. Nothing of it comes back.",
										)}
									</AlertDialogDescription>
								</AlertDialogHeader>

								<AlertDialogFooter>
									<AlertDialogCancel>{t("Cancel")}</AlertDialogCancel>
									<AlertDialogAction
										variant="destructive"
										onClick={() => purge.mutate()}
									>
										{t("Delete")}
									</AlertDialogAction>
								</AlertDialogFooter>
							</AlertDialogContent>
						</AlertDialog>

						<AlertDialog>
							<AlertDialogTrigger asChild>
								<Button variant="ghost" size="xs" disabled={revoke.isPending}>
									{t("Revoke Google access")}
								</Button>
							</AlertDialogTrigger>

							<AlertDialogContent>
								<AlertDialogHeader>
									<AlertDialogTitle>
										{t("Revoke Google access?")}
									</AlertDialogTitle>
									<AlertDialogDescription>
										{required
											? t(
													"You stay signed in, but the CRM sends you back to the access page until you grant it again.",
												)
											: t(
													"New email and meetings stop arriving. Everything already filed stays.",
												)}
									</AlertDialogDescription>
								</AlertDialogHeader>

								<AlertDialogFooter>
									<AlertDialogCancel>{t("Cancel")}</AlertDialogCancel>
									<AlertDialogAction
										variant="destructive"
										onClick={() => revoke.mutate()}
									>
										{t("Revoke")}
									</AlertDialogAction>
								</AlertDialogFooter>
							</AlertDialogContent>
						</AlertDialog>

						<Button variant="ghost" size="xs" asChild>
							<Link
								href="https://myaccount.google.com/permissions"
								target="_blank"
								rel="noreferrer"
							>
								{t("Manage in your Google account")}
							</Link>
						</Button>
					</div>
				</CardFooter>
			</CardContent>
		</Card>
	);
}

import type { Metadata } from "next";
import NextLink from "next/link";
import { docPath } from "@/components/docs/docs-config";
import { LandingShell } from "@/components/docs/landing-shell";
import {
	Article,
	ArticleSection,
} from "@/components/landing/mailcheap/article";
import { articleGroups, siteLinks } from "@/components/landing/mailcheap/site";
import { getT } from "@/lib/i18n/server";
import { type SecuritySource, sourceUrl } from "@/lib/security-sources";

const GUIDES = { install: "install", uninstall: "uninstall" } as const;

export async function generateMetadata(): Promise<Metadata> {
	const t = await getT();
	return {
		title: t("Security"),
		description: t(
			"The exact permissions Reloop CRM asks for on your mailbox, how the access is stored, and how you take it back.",
		),
	};
}

export default async function SecurityPage() {
	const t = await getT();
	const links = siteLinks(t);

	const sections = [
		{ id: "permissions", label: t("What Reloop asks for") },
		{ id: "limits", label: t("What it cannot do") },
		{ id: "storage", label: t("How the access is stored") },
		{ id: "readers", label: t("Who reads your mail") },
		{ id: "source", label: t("The code is open") },
		{ id: "delete", label: t("Disconnect and delete") },
	] as const;
	const section = (id: (typeof sections)[number]["id"]) =>
		sections.find((entry) => entry.id === id)?.label ?? "";

	const source = (name: SecuritySource) => (
		<a href={sourceUrl(name)} target="_blank" rel="noreferrer">
			{t("See the line in the source code")}
		</a>
	);

	return (
		<LandingShell>
			<Article
				groups={articleGroups(t, links)}
				current={links.security.href}
				navLabel={t("Company")}
				toc={sections}
				tocLabel={t("On this page")}
				kicker={t("Open source")}
				title={t("Security")}
				lede={
					<p>
						{t(
							"Reloop reads your mail. It never sends it, deletes it or changes it. This page names the exact permissions, says where the access is kept, and shows how you take it back.",
						)}
					</p>
				}
			>
				<ArticleSection id="permissions" title={section("permissions")}>
					<p>
						{t(
							"Each permission below is the one the source code requests. The link beside it opens that line in the public repository.",
						)}
					</p>

					<ul>
						<li>
							<code>gmail.readonly</code> {t("Reloop reads your Gmail mail.")}{" "}
							{source("gmailScope")}
						</li>
						<li>
							<code>calendar.readonly</code>{" "}
							{t(
								"Reloop reads your Google Calendar and puts your meetings on the matching company. Google asks for it together with the mail, and the connection needs both.",
							)}{" "}
							{source("calendarScope")}
						</li>
						<li>
							<code>Mail.Read</code>{" "}
							{t(
								"Reloop reads your Outlook mail. Microsoft is asked for no calendar permission.",
							)}{" "}
							{source("outlookScope")}
						</li>
					</ul>

					<p>
						{t(
							"Google and Microsoft also share your name and your email address, and a token that keeps the connection alive without asking you again.",
						)}
					</p>

					<p>
						{t(
							"Over IMAP you give a host, a user name and a password. Reloop opens every folder in read-only mode. An IMAP password can do more than read, so use an app password where your provider offers one.",
						)}{" "}
						{source("imapReadOnly")}
					</p>
				</ArticleSection>

				<ArticleSection id="limits" title={section("limits")}>
					<p>
						{t(
							"Reloop never sends, deletes or changes mail in your mailbox. The Google and Microsoft permissions are read only, so those providers refuse anything else.",
						)}
					</p>

					<p>
						{t(
							"A follow-up draft is stored in Reloop, not in your mailbox. You open it in your own mail program and send it yourself.",
						)}
					</p>
				</ArticleSection>

				<ArticleSection id="storage" title={section("storage")}>
					<p>
						{t(
							"The Google and Microsoft tokens are encrypted before they are written to the database.",
						)}{" "}
						{source("tokenEncryption")}
					</p>

					<p>
						{t(
							"An IMAP password is sealed with AES-256-GCM before it is written to the database.",
						)}{" "}
						{source("passwordSeal")}
					</p>

					<p>
						{t(
							"The key for both comes from the secret of the server that runs Reloop. Whoever holds that server and its secret can open them. That is the reason you can run the server yourself.",
						)}
					</p>
				</ArticleSection>

				<ArticleSection id="readers" title={section("readers")}>
					<p>
						{t(
							"Imported mail is visible to every member of the workspace. Connect only a mailbox that the team is allowed to read.",
						)}
					</p>

					<p>
						{t(
							"An AI model reads the text of a conversation to summarise it and to draft a follow-up. For that the text leaves the server and goes to the AI provider the install is set up with. On your own server you choose that provider and hold the key.",
						)}
					</p>
				</ArticleSection>

				<ArticleSection id="source" title={section("source")}>
					<p>
						{t(
							"Reloop CRM is free software under the GNU AGPL v3. The code that touches your mailbox is public, and every link on this page points into it.",
						)}{" "}
						<a href={links.github.href} target="_blank" rel="noreferrer">
							{t("Open the repository")}
						</a>
					</p>

					<p>
						{t(
							"You can run Reloop CRM on your own server. Then the database, the tokens and the secret stay with you.",
						)}{" "}
						<NextLink href={docPath(GUIDES.install)}>
							{t("Read the install guide")}
						</NextLink>
					</p>
				</ArticleSection>

				<ArticleSection id="delete" title={section("delete")}>
					<p>
						{t(
							"You end the access in Settings, Connections. For Google, Reloop ends the grant at Google and deletes its stored tokens.",
						)}{" "}
						{source("googleRevoke")}
					</p>

					<p>
						{t(
							"For Microsoft, Reloop deletes its stored tokens. The consent in your Microsoft account stays until you remove it there. For an IMAP mailbox, the stored password is deleted.",
						)}
					</p>

					<p>
						{t(
							"After that no new mail arrives. What is already filed stays in the CRM.",
						)}
					</p>

					<p>
						{t(
							"Delete synced data removes the stored mail of a mailbox from the database. Use it before you disconnect, because the button belongs to the connected mailbox. An IMAP mailbox that stays connected is read again at the next check.",
						)}{" "}
						{source("purge")}
					</p>

					<p>
						{t(
							"Companies and contacts that came from the mail stay, with the summaries the agent wrote about them, until you delete them.",
						)}
					</p>

					<p>
						{t(
							"On your own server you can remove everything at once, the database included.",
						)}{" "}
						<NextLink href={docPath(GUIDES.uninstall)}>
							{t("Read the uninstall guide")}
						</NextLink>
					</p>
				</ArticleSection>
			</Article>
		</LandingShell>
	);
}

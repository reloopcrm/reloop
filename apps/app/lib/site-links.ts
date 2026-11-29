import type { PlanPurchase } from "@crm/db/cloud/contract";
import { HOSTED_ROUTES } from "@/cloud/slots.data";
import { PRICING } from "@/components/signup/config";
import { isMarketing } from "@/lib/env";
import { SECURITY_PATH } from "@/lib/mailbox-access";

const SIGN_IN_PATH = "/sign-in";

function address(name: "RELOOP_CLOUD_URL" | "RELOOP_SITE_URL") {
	const value = process.env[name]?.trim().replace(/\/+$/, "");
	return value || undefined;
}

export function cloudUrl(): string | undefined {
	return address("RELOOP_CLOUD_URL");
}

export function siteUrl(): string | undefined {
	return address("RELOOP_SITE_URL");
}

export function signUpUrl(plan?: string): string {
	const path = `${cloudUrl() ?? ""}${PRICING.href.start}`;
	return plan ? `${path}?${PRICING.href.planParam}=${plan}` : path;
}

export function signUpLink(): string | null {
	const served = HOSTED_ROUTES.includes(PRICING.href.start);
	return cloudUrl() || served ? signUpUrl() : null;
}

export function purchaseQuery(purchase: PlanPurchase): URLSearchParams {
	const { planParam, intervalParam, buyParam, buyValue } = PRICING.href;
	return new URLSearchParams({
		[planParam]: purchase.plan,
		[intervalParam]: purchase.interval,
		[buyParam]: buyValue,
	});
}

export function buyUrl(purchase: PlanPurchase): string {
	return `${cloudUrl() ?? ""}${PRICING.href.start}?${purchaseQuery(purchase)}`;
}

export function signInUrl(): string {
	return `${cloudUrl() ?? ""}${SIGN_IN_PATH}`;
}

export function marketingUrl(path: string): string {
	return `${siteUrl() ?? ""}${path}`;
}

export function securityUrl(): string | null {
	const site = siteUrl();
	if (site) return `${site}${SECURITY_PATH}`;

	return isMarketing() ? SECURITY_PATH : null;
}

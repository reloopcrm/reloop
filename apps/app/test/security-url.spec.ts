import { afterEach, describe, expect, it } from "bun:test";
import { securityUrl } from "../lib/site-links";

const KEYS = ["RELOOP_SITE_URL", "IS_MARKETING"] as const;
const before = Object.fromEntries(KEYS.map((key) => [key, process.env[key]]));

afterEach(() => {
	for (const key of KEYS) {
		if (before[key] === undefined) delete process.env[key];
		else process.env[key] = before[key];
	}
});

describe("the link to the security page", () => {
	it("is missing on an install that serves no public pages", () => {
		delete process.env.RELOOP_SITE_URL;
		delete process.env.IS_MARKETING;

		expect(securityUrl()).toBeNull();
	});

	it("points at the public site when one is configured", () => {
		process.env.RELOOP_SITE_URL = "https://site.example.com/";
		delete process.env.IS_MARKETING;

		expect(securityUrl()).toBe("https://site.example.com/security");
	});

	it("stays on this host when this host serves the public pages", () => {
		delete process.env.RELOOP_SITE_URL;
		process.env.IS_MARKETING = "true";

		expect(securityUrl()).toBe("/security");
	});
});

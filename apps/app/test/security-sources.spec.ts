import { describe, expect, it } from "bun:test";
import { fileURLToPath } from "node:url";
import { REPO_URL } from "../components/site";
import {
	SECURITY_SOURCES,
	type SecuritySource,
	sourceUrl,
} from "../lib/security-sources";

const repo = fileURLToPath(new URL("../../../", import.meta.url));

const sources = Object.entries(SECURITY_SOURCES.lines);

describe("the source lines the security page links to", () => {
	for (const [name, source] of sources) {
		it(`${name} still holds what the page says it holds`, async () => {
			const text = await Bun.file(`${repo}${source.file}`).text();
			const line = text.split("\n")[source.line - 1] ?? "";

			expect(line).toContain(source.holds);
		});
	}

	it("link into the public repository at the named line", () => {
		for (const [name, source] of sources)
			expect(sourceUrl(name as SecuritySource)).toBe(
				`${REPO_URL}/blob/main/${source.file}#L${source.line}`,
			);
	});
});

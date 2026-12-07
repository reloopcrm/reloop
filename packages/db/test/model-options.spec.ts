import { describe, expect, it } from "bun:test";
import type { Db } from "../src/client";
import { priceOf } from "../src/model-prices";
import {
	AGENT_DRAFT_DEFAULT,
	AGENT_MODEL_OPTIONS,
	AGENT_MODEL_SUCCESSORS,
	AGENT_PROVIDER_DEFAULTS,
	AGENT_READING_DEFAULT,
	readAgentProvider,
} from "../src/settings";

const PRICED = new Set([
	"gpt-6.2-astra",
	"gpt-6.2-sol",
	"gpt-6.1-terra",
	"gpt-6-luna",
	"claude-fable-5-2",
	"claude-opus-5-5",
	"claude-sonnet-5-5",
	"claude-haiku-5-5",
]);

const RETIRED = [
	"gpt-6-astra",
	"gpt-6.1-sol",
	"gpt-6-sol",
	"gpt-5.6-sol",
	"gpt-5.6-terra",
	"gpt-5.6-luna",
	"gpt-5.5",
	"claude-opus-5",
	"claude-sonnet-5",
	"claude-haiku-4-5",
	"openai/gpt-6.1-sol",
	"openai/gpt-6-sol",
	"openai/gpt-5.6-terra",
	"anthropic/claude-sonnet-5",
];

const TIERS = ["chatgpt", "openai", "anthropic"] as const;

describe("every model the settings offer", () => {
	for (const tier of TIERS) {
		it(`is a model ${tier} actually sells`, () => {
			const unknown = AGENT_MODEL_OPTIONS[tier]
				.map((option) => option.id)
				.filter((id) => !PRICED.has(id));

			expect(unknown).toEqual([]);
		});

		it(`offers ${tier} at least two choices`, () => {
			expect(AGENT_MODEL_OPTIONS[tier].length).toBeGreaterThanOrEqual(2);
		});
	}
});

describe("every default", () => {
	for (const tier of TIERS) {
		it(`points ${tier} at a model that is on the price list`, () => {
			expect(PRICED.has(AGENT_PROVIDER_DEFAULTS[tier].model)).toBe(true);
			expect(PRICED.has(AGENT_READING_DEFAULT[tier])).toBe(true);
			expect(PRICED.has(AGENT_DRAFT_DEFAULT[tier])).toBe(true);
		});

		it(`picks a ${tier} default the settings also offer`, () => {
			const offered = AGENT_MODEL_OPTIONS[tier].map((option) => option.id);
			expect(offered).toContain(AGENT_PROVIDER_DEFAULTS[tier].model);
			expect(offered).toContain(AGENT_READING_DEFAULT[tier]);
			expect(offered).toContain(AGENT_DRAFT_DEFAULT[tier]);
		});
	}

	it("prices every OpenRouter default so spend rows carry a cost", () => {
		expect(priceOf(AGENT_PROVIDER_DEFAULTS.openrouter.model)).not.toBeNull();
		expect(priceOf(AGENT_READING_DEFAULT.openrouter)).not.toBeNull();
		expect(priceOf(AGENT_DRAFT_DEFAULT.openrouter)).not.toBeNull();
	});

	it("picks OpenRouter defaults the settings also offer", () => {
		const offered = AGENT_MODEL_OPTIONS.openrouter.map((option) => option.id);
		expect(offered.length).toBeGreaterThanOrEqual(2);
		expect(offered).toContain(AGENT_PROVIDER_DEFAULTS.openrouter.model);
		expect(offered).toContain(AGENT_READING_DEFAULT.openrouter);
		expect(offered).toContain(AGENT_DRAFT_DEFAULT.openrouter);
		for (const id of offered) expect(id).toMatch(/^[a-z0-9-]+\/[a-z0-9.:-]+$/);
	});

	it("never makes the dearest model the one a new install starts on", () => {
		expect(AGENT_PROVIDER_DEFAULTS.chatgpt.model).not.toBe("gpt-6.2-astra");
		expect(AGENT_READING_DEFAULT.chatgpt).not.toBe("gpt-6.2-astra");
	});
});

describe("a model stored before its successor", () => {
	const dbWith = (row: Record<string, string | null>) =>
		({ appSetting: { findUnique: async () => row } }) as unknown as Db;

	it("reads every retired model in all six columns as its successor", async () => {
		const setting = await readAgentProvider(
			dbWith({
				agentProvider: "openrouter",
				agentOpenrouterModel: "openai/gpt-6.1-sol",
				agentChatgptModel: " gpt-6-astra ",
				agentOpenaiModel: "gpt-5.6-terra",
				agentAnthropicModel: "claude-haiku-4-5",
				agentReadingModel: "openai/gpt-5.6-terra",
				agentDraftModel: "anthropic/claude-sonnet-5",
			}),
		);

		expect(setting.openrouterModel).toBe("openai/gpt-6.2-sol");
		expect(setting.chatgptModel).toBe("gpt-6.2-astra");
		expect(setting.openaiModel).toBe("gpt-6.1-terra");
		expect(setting.anthropicModel).toBe("claude-haiku-5-5");
		expect(setting.readingModel).toBe("openai/gpt-6.1-terra");
		expect(setting.draftModel).toBe("anthropic/claude-sonnet-5.5");
	});

	it("keeps a current model as it is", async () => {
		const setting = await readAgentProvider(
			dbWith({
				agentProvider: "anthropic",
				agentAnthropicModel: "claude-opus-5-5",
				agentReadingModel: "claude-haiku-5-5",
				agentDraftModel: null,
			}),
		);

		expect(setting.anthropicModel).toBe("claude-opus-5-5");
		expect(setting.readingModel).toBe("claude-haiku-5-5");
		expect(setting.draftModel).toBeNull();
	});

	it("moves every retired model to one the settings offer", () => {
		const offered: string[] = Object.values(AGENT_MODEL_OPTIONS)
			.flat()
			.map((option) => option.id);
		const successors: Record<string, string> = AGENT_MODEL_SUCCESSORS;

		for (const old of RETIRED) {
			expect(offered).not.toContain(old);
			expect(offered).toContain(successors[old]);
		}
	});

	it("never names a successor that is itself retired", () => {
		for (const next of Object.values(AGENT_MODEL_SUCCESSORS)) {
			expect(Object.hasOwn(AGENT_MODEL_SUCCESSORS, next)).toBe(false);
		}
	});

	it("names only successors the settings offer and price", () => {
		const offered: string[] = Object.values(AGENT_MODEL_OPTIONS)
			.flat()
			.map((option) => option.id);

		for (const next of Object.values(AGENT_MODEL_SUCCESSORS)) {
			expect(offered).toContain(next);
			expect(priceOf(next)).not.toBeNull();
		}
	});
});

import { describe, expect, it } from "vitest";
import { migrateLegacyConfig } from "./legacy-migrate.js";

// Dedicated unit tests for LEGACY_CONFIG_MIGRATIONS entries not covered by
// legacy-migrate.test.ts, thread-bindings-config-keys.test.ts, the
// config.legacy-config-detection tests, or the doctor routing.allowFrom test.
// Fixtures run through migrateLegacyConfig, so migrated output must also pass
// config validation. When no migration applies, config is null and changes is
// empty (applyLegacyMigrations returns next=null when changes.length === 0).

describe("legacy migrate binding match keys", () => {
  it("moves bindings[].match.provider to bindings[].match.channel", () => {
    const res = migrateLegacyConfig({
      bindings: [
        { agentId: "main", match: { provider: "telegram" } },
        { agentId: "main", match: { channel: "discord" } },
      ],
    });

    expect(res.changes).toContain("Moved bindings[].match.provider → bindings[].match.channel.");
    expect(res.config?.bindings?.[0]?.match.channel).toBe("telegram");
    expect(
      (res.config?.bindings?.[0]?.match as Record<string, unknown> | undefined)?.provider,
    ).toBeUndefined();
    expect(res.config?.bindings?.[1]?.match.channel).toBe("discord");
  });

  it("keeps bindings[].match.channel when both provider and channel are set — returns null", () => {
    const res = migrateLegacyConfig({
      bindings: [
        {
          agentId: "main",
          match: { channel: "discord", provider: "telegram" },
        },
      ],
    });

    expect(res.config).toBeNull();
    expect(res.changes).toHaveLength(0);
  });

  it("moves bindings[].match.accountID to bindings[].match.accountId", () => {
    const res = migrateLegacyConfig({
      bindings: [{ agentId: "main", match: { channel: "telegram", accountID: "work" } }],
    });

    expect(res.changes).toContain("Moved bindings[].match.accountID → bindings[].match.accountId.");
    expect(res.config?.bindings?.[0]?.match.accountId).toBe("work");
    expect(
      (res.config?.bindings?.[0]?.match as Record<string, unknown> | undefined)?.accountID,
    ).toBeUndefined();
  });

  it("keeps bindings[].match.accountId when both casings are set — returns null", () => {
    const res = migrateLegacyConfig({
      bindings: [
        {
          agentId: "main",
          match: {
            channel: "telegram",
            accountId: "personal",
            accountID: "work",
          },
        },
      ],
    });

    expect(res.config).toBeNull();
    expect(res.changes).toHaveLength(0);
  });
});

describe("legacy migrate session send policy match keys", () => {
  it("moves session.sendPolicy.rules[].match.provider to match.channel", () => {
    const res = migrateLegacyConfig({
      session: {
        sendPolicy: {
          rules: [
            { action: "deny", match: { provider: "discord" } },
            { action: "allow", match: { channel: "telegram" } },
          ],
        },
      },
    });

    expect(res.changes).toContain(
      "Moved session.sendPolicy.rules[].match.provider → match.channel.",
    );
    const rules = res.config?.session?.sendPolicy?.rules;
    expect(rules?.[0]?.match?.channel).toBe("discord");
    expect((rules?.[0]?.match as Record<string, unknown> | undefined)?.provider).toBeUndefined();
    expect(rules?.[1]?.match?.channel).toBe("telegram");
  });
});

describe("legacy migrate message queue byProvider", () => {
  it("moves messages.queue.byProvider to messages.queue.byChannel", () => {
    const res = migrateLegacyConfig({
      messages: { queue: { byProvider: { telegram: "collect" } } },
    });

    expect(res.changes).toContain("Moved messages.queue.byProvider → messages.queue.byChannel.");
    expect(res.config?.messages?.queue?.byChannel).toEqual({
      telegram: "collect",
    });
    expect(
      (res.config?.messages?.queue as Record<string, unknown> | undefined)?.byProvider,
    ).toBeUndefined();
  });

  it("keeps messages.queue.byChannel and drops legacy byProvider when both are set", () => {
    const res = migrateLegacyConfig({
      messages: {
        queue: {
          byProvider: { telegram: "collect" },
          byChannel: { discord: "steer" },
        },
      },
    });

    expect(res.changes).toContain(
      "Removed messages.queue.byProvider (messages.queue.byChannel already set).",
    );
    expect(res.config?.messages?.queue?.byChannel).toEqual({
      discord: "steer",
    });
    expect(
      (res.config?.messages?.queue as Record<string, unknown> | undefined)?.byProvider,
    ).toBeUndefined();
  });
});

describe("legacy migrate provider sections to channels", () => {
  it("moves top-level provider sections into channels.*", () => {
    const res = migrateLegacyConfig({
      whatsapp: { allowFrom: ["+15555550123"] },
      telegram: { historyLimit: 5 },
    });

    expect(res.changes).toContain("Moved whatsapp → channels.whatsapp.");
    expect(res.changes).toContain("Moved telegram → channels.telegram.");
    expect(res.config?.channels?.whatsapp?.allowFrom).toEqual(["+15555550123"]);
    expect(res.config?.channels?.telegram?.historyLimit).toBe(5);
    expect((res.config as { whatsapp?: unknown } | null)?.whatsapp).toBeUndefined();
    expect((res.config as { telegram?: unknown } | null)?.telegram).toBeUndefined();
  });

  it("merges a legacy provider section into an existing channels entry without overwriting", () => {
    const res = migrateLegacyConfig({
      telegram: { historyLimit: 5, textChunkLimit: 2000 },
      channels: { telegram: { historyLimit: 10 } },
    });

    expect(res.changes).toContain("Merged telegram → channels.telegram.");
    expect(res.config?.channels?.telegram?.historyLimit).toBe(10);
    expect(res.config?.channels?.telegram?.textChunkLimit).toBe(2000);
    expect((res.config as { telegram?: unknown } | null)?.telegram).toBeUndefined();
  });
});

describe("legacy migrate channel streaming keys", () => {
  it("moves channels.telegram.streamMode to channels.telegram.streaming", () => {
    const res = migrateLegacyConfig({
      channels: { telegram: { streamMode: "block" } },
    });

    expect(res.changes).toContain(
      "Moved channels.telegram.streamMode → channels.telegram.streaming (block).",
    );
    expect(res.config?.channels?.telegram?.streaming).toBe("block");
    expect(
      (res.config?.channels?.telegram as Record<string, unknown> | undefined)?.streamMode,
    ).toBeUndefined();
  });

  it("normalizes boolean channels.telegram.streaming to the enum", () => {
    const res = migrateLegacyConfig({
      channels: { telegram: { streaming: false } },
    });

    expect(res.changes).toContain("Normalized channels.telegram.streaming boolean → enum (off).");
    expect(res.config?.channels?.telegram?.streaming).toBe("off");
  });

  it("moves account-level channels.discord.accounts.*.streamMode to streaming", () => {
    const res = migrateLegacyConfig({
      channels: { discord: { accounts: { work: { streamMode: "partial" } } } },
    });

    expect(res.changes).toContain(
      "Moved channels.discord.accounts.work.streamMode → channels.discord.accounts.work.streaming (partial).",
    );
    expect(res.config?.channels?.discord?.accounts?.work?.streaming).toBe("partial");
    expect(
      (res.config?.channels?.discord?.accounts?.work as Record<string, unknown> | undefined)
        ?.streamMode,
    ).toBeUndefined();
  });

  it("maps boolean channels.slack.streaming to streaming enum plus nativeStreaming", () => {
    const res = migrateLegacyConfig({
      channels: { slack: { streaming: true } },
    });

    expect(res.changes).toContain(
      "Moved channels.slack.streaming (boolean) → channels.slack.nativeStreaming (true).",
    );
    expect(res.config?.channels?.slack?.streaming).toBe("partial");
    expect(res.config?.channels?.slack?.nativeStreaming).toBe(true);
  });
});

describe("legacy migrate gateway token", () => {
  it("moves gateway.token to gateway.auth.token and defaults auth.mode to token", () => {
    const res = migrateLegacyConfig({
      gateway: { token: "legacy-token" },
    });

    expect(res.changes).toContain("Moved gateway.token → gateway.auth.token.");
    expect(res.config?.gateway?.auth?.token).toBe("legacy-token");
    expect(res.config?.gateway?.auth?.mode).toBe("token");
    expect((res.config?.gateway as Record<string, unknown> | undefined)?.token).toBeUndefined();
  });

  it("keeps gateway.auth.token and drops legacy gateway.token when both are set", () => {
    const res = migrateLegacyConfig({
      gateway: { token: "legacy-token", auth: { token: "current-token" } },
    });

    expect(res.changes).toContain("Removed gateway.token (gateway.auth.token already set).");
    expect(res.config?.gateway?.auth?.token).toBe("current-token");
    expect((res.config?.gateway as Record<string, unknown> | undefined)?.token).toBeUndefined();
  });
});

describe("legacy migrate gateway bind aliases", () => {
  it('normalizes gateway.bind "0.0.0.0" to lan (and later migrations see the mapped mode)', () => {
    const res = migrateLegacyConfig({
      gateway: { bind: "0.0.0.0" },
    });

    expect(res.changes).toContain('Normalized gateway.bind "0.0.0.0" → "lan".');
    expect(res.config?.gateway?.bind).toBe("lan");
    // The controlUi.allowedOrigins seed migration runs later in the registry and
    // must observe the normalized bind mode (order is load-bearing).
    expect(res.config?.gateway?.controlUi?.allowedOrigins).toEqual([
      "http://localhost:18789",
      "http://127.0.0.1:18789",
    ]);
  });

  it('normalizes gateway.bind "localhost" to loopback without seeding controlUi origins', () => {
    const res = migrateLegacyConfig({
      gateway: { bind: "localhost" },
    });

    expect(res.changes).toContain('Normalized gateway.bind "localhost" → "loopback".');
    expect(res.config?.gateway?.bind).toBe("loopback");
    expect(res.config?.gateway?.controlUi).toBeUndefined();
  });

  it("leaves canonical gateway.bind modes untouched — returns null", () => {
    const res = migrateLegacyConfig({
      gateway: { bind: "loopback" },
    });

    expect(res.config).toBeNull();
    expect(res.changes).toHaveLength(0);
  });
});

describe("legacy migrate agent model config v2", () => {
  it("migrates agent model strings, fallbacks, allowedModels, and aliases into agent.models", () => {
    const res = migrateLegacyConfig({
      agent: {
        model: "anthropic/claude-opus-4-1",
        modelFallbacks: ["openrouter/deepseek/deepseek-chat"],
        imageModel: "openai/gpt-image-1",
        allowedModels: ["anthropic/claude-3-5-haiku"],
        modelAliases: { opus: "anthropic/claude-opus-4-1" },
      },
    });

    expect(res.changes).toContain("Migrated agent.model string → agent.model.primary.");
    expect(res.changes).toContain("Migrated agent.modelFallbacks → agent.model.fallbacks.");
    expect(res.changes).toContain("Migrated agent.imageModel string → agent.imageModel.primary.");
    expect(res.changes).toContain("Migrated agent.allowedModels → agent.models.");
    expect(res.changes).toContain("Migrated agent.modelAliases → agent.models.*.alias.");

    // agent.defaults-v2 then folds the normalized agent section into agents.defaults.
    const defaults = res.config?.agents?.defaults;
    expect(defaults?.model).toEqual({
      primary: "anthropic/claude-opus-4-1",
      fallbacks: ["openrouter/deepseek/deepseek-chat"],
    });
    expect(defaults?.imageModel).toEqual({
      primary: "openai/gpt-image-1",
      fallbacks: [],
    });
    expect(defaults?.models).toEqual({
      "anthropic/claude-opus-4-1": { alias: "opus" },
      "openai/gpt-image-1": {},
      "anthropic/claude-3-5-haiku": {},
      "openrouter/deepseek/deepseek-chat": {},
    });
    expect((res.config as { agent?: unknown } | null)?.agent).toBeUndefined();
  });

  it("normalizes agents.defaults.model strings in place", () => {
    const res = migrateLegacyConfig({
      agents: { defaults: { model: "anthropic/claude-opus-4-1" } },
    });

    expect(res.changes).toContain(
      "Migrated agents.defaults.model string → agents.defaults.model.primary.",
    );
    expect(res.config?.agents?.defaults?.model).toEqual({
      primary: "anthropic/claude-opus-4-1",
      fallbacks: [],
    });
    expect(res.config?.agents?.defaults?.models).toEqual({
      "anthropic/claude-opus-4-1": {},
    });
  });
});

describe("legacy migrate routing agents v2", () => {
  it("moves routing.agents and routing.defaultAgentId into agents.list", () => {
    const res = migrateLegacyConfig({
      routing: {
        agents: { main: { name: "Clawd", mentionPatterns: ["@clawd"] } },
        defaultAgentId: "main",
      },
    });

    expect(res.changes).toContain(
      'Moved routing.agents.main.mentionPatterns → agents.list (id "main").groupChat.mentionPatterns.',
    );
    expect(res.changes).toContain("Moved routing.agents → agents.list.");
    expect(res.changes).toContain(
      'Moved routing.defaultAgentId → agents.list (id "main").default.',
    );

    const entry = res.config?.agents?.list?.[0];
    expect(entry?.id).toBe("main");
    expect(entry?.name).toBe("Clawd");
    expect(entry?.default).toBe(true);
    expect(entry?.groupChat?.mentionPatterns).toEqual(["@clawd"]);
    expect((res.config as { routing?: unknown } | null)?.routing).toBeUndefined();
  });

  it("moves routing.agents.*.sandbox.tools into the agent entry tool policy", () => {
    const res = migrateLegacyConfig({
      routing: {
        agents: { work: { sandbox: { tools: { allow: ["read"] } } } },
      },
    });

    expect(res.changes).toContain(
      'Moved routing.agents.work.sandbox.tools → agents.list (id "work").tools.sandbox.tools.',
    );
    const entry = res.config?.agents?.list?.[0];
    expect(entry?.id).toBe("work");
    expect(entry?.tools?.sandbox?.tools?.allow).toEqual(["read"]);
    expect((res.config as { routing?: unknown } | null)?.routing).toBeUndefined();
  });
});

describe("legacy migrate routing config v2", () => {
  it("moves routing bindings/agentToAgent/queue/groupChat to their new homes", () => {
    const res = migrateLegacyConfig({
      routing: {
        bindings: [{ agentId: "main", match: { channel: "telegram" } }],
        agentToAgent: { enabled: true },
        queue: { mode: "collect" },
        groupChat: { historyLimit: 30, mentionPatterns: ["@clawd"] },
      },
    });

    expect(res.changes).toContain("Moved routing.bindings → bindings.");
    expect(res.changes).toContain("Moved routing.agentToAgent → tools.agentToAgent.");
    expect(res.changes).toContain("Moved routing.queue → messages.queue.");
    expect(res.changes).toContain(
      "Moved routing.groupChat.historyLimit → messages.groupChat.historyLimit.",
    );
    expect(res.changes).toContain(
      "Moved routing.groupChat.mentionPatterns → messages.groupChat.mentionPatterns.",
    );

    expect(res.config?.bindings?.[0]?.match.channel).toBe("telegram");
    expect(res.config?.tools?.agentToAgent?.enabled).toBe(true);
    expect(res.config?.messages?.queue?.mode).toBe("collect");
    expect(res.config?.messages?.groupChat?.historyLimit).toBe(30);
    expect(res.config?.messages?.groupChat?.mentionPatterns).toEqual(["@clawd"]);
    expect((res.config as { routing?: unknown } | null)?.routing).toBeUndefined();
  });

  it("drops legacy routing values when the new locations are already set", () => {
    const res = migrateLegacyConfig({
      routing: {
        bindings: [{ agentId: "legacy", match: { channel: "signal" } }],
        agentToAgent: { enabled: false },
        queue: { mode: "steer" },
        groupChat: { historyLimit: 10, mentionPatterns: ["@legacy"] },
      },
      bindings: [{ agentId: "current", match: { channel: "telegram" } }],
      tools: { agentToAgent: { enabled: true } },
      messages: {
        queue: { mode: "collect" },
        groupChat: { historyLimit: 50, mentionPatterns: ["@current"] },
      },
    });

    expect(res.changes).toContain("Removed routing.bindings (bindings already set).");
    expect(res.changes).toContain("Removed routing.agentToAgent (tools.agentToAgent already set).");
    expect(res.changes).toContain("Removed routing.queue (messages.queue already set).");
    expect(res.changes).toContain(
      "Removed routing.groupChat.historyLimit (messages.groupChat.historyLimit already set).",
    );
    expect(res.changes).toContain(
      "Removed routing.groupChat.mentionPatterns (messages.groupChat.mentionPatterns already set).",
    );

    expect(res.config?.bindings).toHaveLength(1);
    expect(res.config?.bindings?.[0]?.agentId).toBe("current");
    expect(res.config?.tools?.agentToAgent?.enabled).toBe(true);
    expect(res.config?.messages?.queue?.mode).toBe("collect");
    expect(res.config?.messages?.groupChat?.historyLimit).toBe(50);
    expect(res.config?.messages?.groupChat?.mentionPatterns).toEqual(["@current"]);
    expect((res.config as { routing?: unknown } | null)?.routing).toBeUndefined();
  });
});

describe("legacy migrate top-level memorySearch", () => {
  it("moves memorySearch into agents.defaults.memorySearch", () => {
    const res = migrateLegacyConfig({
      memorySearch: { enabled: true, provider: "local" },
    });

    expect(res.changes).toContain("Moved memorySearch → agents.defaults.memorySearch.");
    expect(res.config?.agents?.defaults?.memorySearch).toEqual({
      enabled: true,
      provider: "local",
    });
    expect((res.config as { memorySearch?: unknown } | null)?.memorySearch).toBeUndefined();
  });

  it("keeps explicit agents.defaults.memorySearch values when merging", () => {
    const res = migrateLegacyConfig({
      memorySearch: { enabled: true, provider: "local" },
      agents: { defaults: { memorySearch: { enabled: false } } },
    });

    expect(res.changes).toContain(
      "Merged memorySearch → agents.defaults.memorySearch (filled missing fields from legacy; kept explicit agents.defaults values).",
    );
    expect(res.config?.agents?.defaults?.memorySearch).toEqual({
      enabled: false,
      provider: "local",
    });
    expect((res.config as { memorySearch?: unknown } | null)?.memorySearch).toBeUndefined();
  });
});

describe("legacy migrate anthropic claude-cli auth mode", () => {
  it("switches auth.profiles anthropic:claude-cli from token to oauth", () => {
    const res = migrateLegacyConfig({
      auth: {
        profiles: {
          "anthropic:claude-cli": { provider: "anthropic", mode: "token" },
          "openai:default": { provider: "openai", mode: "api_key" },
        },
      },
    });

    expect(res.changes).toContain('Updated auth.profiles["anthropic:claude-cli"].mode → "oauth".');
    expect(res.config?.auth?.profiles?.["anthropic:claude-cli"]?.mode).toBe("oauth");
    expect(res.config?.auth?.profiles?.["openai:default"]?.mode).toBe("api_key");
  });

  it("leaves non-token anthropic:claude-cli profiles untouched — returns null", () => {
    const res = migrateLegacyConfig({
      auth: {
        profiles: {
          "anthropic:claude-cli": { provider: "anthropic", mode: "oauth" },
        },
      },
    });

    expect(res.config).toBeNull();
    expect(res.changes).toHaveLength(0);
  });
});

describe("legacy migrate tools.bash", () => {
  it("moves tools.bash to tools.exec", () => {
    const res = migrateLegacyConfig({
      tools: { bash: { security: "allowlist", timeoutSec: 120 } },
    });

    expect(res.changes).toContain("Moved tools.bash → tools.exec.");
    expect(res.config?.tools?.exec?.security).toBe("allowlist");
    expect(res.config?.tools?.exec?.timeoutSec).toBe(120);
    expect((res.config?.tools as Record<string, unknown> | undefined)?.bash).toBeUndefined();
  });

  it("keeps tools.exec and drops legacy tools.bash when both are set", () => {
    const res = migrateLegacyConfig({
      tools: { bash: { timeoutSec: 60 }, exec: { timeoutSec: 300 } },
    });

    expect(res.changes).toContain("Removed tools.bash (tools.exec already set).");
    expect(res.config?.tools?.exec?.timeoutSec).toBe(300);
    expect((res.config?.tools as Record<string, unknown> | undefined)?.bash).toBeUndefined();
  });
});

describe("legacy migrate messages.tts.enabled", () => {
  it("maps messages.tts.enabled=true to auto=always", () => {
    const res = migrateLegacyConfig({
      messages: { tts: { enabled: true } },
    });

    expect(res.changes).toContain("Moved messages.tts.enabled → messages.tts.auto (always).");
    expect(res.config?.messages?.tts?.auto).toBe("always");
    expect(
      (res.config?.messages?.tts as Record<string, unknown> | undefined)?.enabled,
    ).toBeUndefined();
  });

  it("maps messages.tts.enabled=false to auto=off", () => {
    const res = migrateLegacyConfig({
      messages: { tts: { enabled: false } },
    });

    expect(res.changes).toContain("Moved messages.tts.enabled → messages.tts.auto (off).");
    expect(res.config?.messages?.tts?.auto).toBe("off");
  });

  it("keeps messages.tts.auto and drops legacy enabled when both are set", () => {
    const res = migrateLegacyConfig({
      messages: { tts: { enabled: true, auto: "inbound" } },
    });

    expect(res.changes).toContain("Removed messages.tts.enabled (messages.tts.auto already set).");
    expect(res.config?.messages?.tts?.auto).toBe("inbound");
    expect(
      (res.config?.messages?.tts as Record<string, unknown> | undefined)?.enabled,
    ).toBeUndefined();
  });
});

describe("legacy migrate agent defaults v2", () => {
  it("splits agent config between tools.* and agents.defaults", () => {
    const res = migrateLegacyConfig({
      agent: {
        workspace: "~/openclaw-agent",
        tools: { allow: ["read"], deny: ["exec"] },
        elevated: { enabled: false },
        bash: { timeoutSec: 120 },
        sandbox: { mode: "all", tools: { deny: ["browser"] } },
        subagents: { tools: { allow: ["sessions_list"] } },
      },
    });

    expect(res.changes).toContain("Moved agent.tools.allow → tools.allow.");
    expect(res.changes).toContain("Moved agent.tools.deny → tools.deny.");
    expect(res.changes).toContain("Moved agent.elevated → tools.elevated.");
    expect(res.changes).toContain("Moved agent.bash → tools.exec.");
    expect(res.changes).toContain("Moved agent.sandbox.tools → tools.sandbox.tools.");
    expect(res.changes).toContain("Moved agent.subagents.tools → tools.subagents.tools.");
    expect(res.changes).toContain("Moved agent → agents.defaults.");

    expect(res.config?.tools?.allow).toEqual(["read"]);
    expect(res.config?.tools?.deny).toEqual(["exec"]);
    expect(res.config?.tools?.elevated?.enabled).toBe(false);
    expect(res.config?.tools?.exec?.timeoutSec).toBe(120);
    expect(res.config?.tools?.sandbox?.tools?.deny).toEqual(["browser"]);
    expect(res.config?.tools?.subagents?.tools?.allow).toEqual(["sessions_list"]);
    expect(res.config?.agents?.defaults?.workspace).toBe("~/openclaw-agent");
    expect(res.config?.agents?.defaults?.sandbox?.mode).toBe("all");
    expect((res.config as { agent?: unknown } | null)?.agent).toBeUndefined();
  });

  it("keeps existing tools.exec and agents.defaults values over legacy agent config", () => {
    const res = migrateLegacyConfig({
      agent: { bash: { timeoutSec: 60 }, workspace: "~/legacy" },
      tools: { exec: { timeoutSec: 300 } },
      agents: { defaults: { workspace: "~/current" } },
    });

    expect(res.changes).toContain("Removed agent.bash (tools.exec already set).");
    expect(res.changes).toContain("Moved agent → agents.defaults.");
    expect(res.config?.tools?.exec?.timeoutSec).toBe(300);
    expect(res.config?.agents?.defaults?.workspace).toBe("~/current");
    expect((res.config as { agent?: unknown } | null)?.agent).toBeUndefined();
  });
});

describe("legacy migrate identity", () => {
  it("moves top-level identity into the default agents.list entry", () => {
    const res = migrateLegacyConfig({
      identity: { name: "Clawd", emoji: "🦞" },
    });

    expect(res.changes).toContain('Moved identity → agents.list (id "main").identity.');
    const entry = res.config?.agents?.list?.[0];
    expect(entry?.id).toBe("main");
    expect(entry?.identity).toEqual({ name: "Clawd", emoji: "🦞" });
    expect((res.config as { identity?: unknown } | null)?.identity).toBeUndefined();
  });

  it("keeps the existing agents.list identity and drops the legacy top-level one", () => {
    const res = migrateLegacyConfig({
      identity: { name: "Legacy" },
      agents: {
        list: [{ id: "beta", default: true, identity: { name: "Current" } }],
      },
    });

    expect(res.changes).toContain("Removed identity (agents.list identity already set).");
    expect(res.config?.agents?.list?.[0]?.identity).toEqual({
      name: "Current",
    });
    expect((res.config as { identity?: unknown } | null)?.identity).toBeUndefined();
  });

  it("attaches identity to the agent promoted by routing.defaultAgentId", () => {
    const res = migrateLegacyConfig({
      identity: { name: "Nova" },
      routing: { defaultAgentId: "beta" },
    });

    // routing.agents-v2 runs earlier and turns routing.defaultAgentId into the
    // default agents.list entry; identity->agents.list must then target it.
    expect(res.changes).toContain(
      'Moved routing.defaultAgentId → agents.list (id "beta").default.',
    );
    expect(res.changes).toContain('Moved identity → agents.list (id "beta").identity.');
    const entry = res.config?.agents?.list?.[0];
    expect(entry?.id).toBe("beta");
    expect(entry?.default).toBe(true);
    expect(entry?.identity).toEqual({ name: "Nova" });
    expect((res.config as { routing?: unknown } | null)?.routing).toBeUndefined();
  });
});

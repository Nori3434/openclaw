import { describe, expect, it } from "vitest";
import { buildXiaomiUsageSnapshot } from "./provider-usage.fetch.xiaomi.js";

describe("buildXiaomiUsageSnapshot", () => {
  it("returns an empty snapshot because Xiaomi has no public usage API", () => {
    const result = buildXiaomiUsageSnapshot();

    expect(result).toEqual({
      provider: "xiaomi",
      displayName: "Xiaomi",
      windows: [],
    });
    // No error: the provider stays visible in reports as "no data" instead of
    // being treated as a failed usage fetch.
    expect(result.error).toBeUndefined();
  });
});

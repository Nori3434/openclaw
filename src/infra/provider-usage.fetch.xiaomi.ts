import { PROVIDER_LABELS } from "./provider-usage.shared.js";
import type { ProviderUsageSnapshot } from "./provider-usage.types.js";

// Xiaomi MiMo has no documented public usage/quota endpoint; the platform base
// URL (https://api.xiaomimimo.com/anthropic) serves inference only, so there is
// nothing to fetch. Return an explicit empty snapshot instead of inventing an
// endpoint: empty windows keep Xiaomi visible in usage reports as "no data".
export function buildXiaomiUsageSnapshot(): ProviderUsageSnapshot {
  return {
    provider: "xiaomi",
    displayName: PROVIDER_LABELS.xiaomi,
    windows: [],
  };
}

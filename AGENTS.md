# Repository Guidelines

- Repo: https://github.com/openclaw/openclaw
- File refs: repo-root relative only (e.g. `extensions/bluebubbles/src/channel.ts:80`); never absolute/`~/...`.
- GitHub issues/PR comments: use `-F - <<'EOF'` heredoc for real newlines; never embed `\n`.
- Never use `gh issue/pr comment -b "..."` when body has backticks/shell chars — use `<<'EOF'`.
- Don't wrap `#24643` in backticks for auto-linking; use plain `#24643`.
- PR landing comments: make commit SHAs clickable with full URLs.
- Bot review conversations: resolve yourself once fixed; leave unresolved only when human judgment needed.
- GitHub search: don't stop at 500 — keep paginating to find all results.
- Security advisories: read `SECURITY.md` before triage/severity decisions.

## Auto-close labels

Apply label; let `.github/workflows/auto-response.yml` handle comment/close/lock. Don't manually close+comment.

- `r: skill` — publish on Clawhub
- `r: support` — Discord support + stuck FAQ
- `r: no-ci-pr` — test-fix-only PRs for failing `main`
- `r: too-many-prs` — author exceeds active PR limit
- `r: testflight` — "Not available, build from source."
- `r: third-party-extension` — ship as third-party plugin
- `r: moltbook` — off-topic, close+lock
- `invalid` — close invalid items
- `dirty` — PR has too many unrelated changes

## PR truthfulness

Never merge bug-fix PRs on issue text/AI rationale alone. Gate requires: symptom evidence, root cause in code (file+line), fix touches that path, regression test or manual proof.

## Project Structure

- `src/` — CLI (`src/cli`), commands (`src/commands`), web provider, infra, media
- `extensions/*` — channel plugins (workspace packages); keep plugin-only deps in extension `package.json`
- When refactoring shared logic: always consider **all** channels — Telegram, Discord, Slack, Signal, iMessage, web, Teams, Matrix, Zalo, voice-call
- When adding channels/extensions/apps/docs: update `.github/labeler.yml` + create matching GitHub labels

## Docs (Mintlify)

- Internal links: root-relative, no `.md`/`.mdx` (e.g. `[Config](/configuration)`)
- Anchors: root-relative with `#fragment` (avoid em dashes/apostrophes in headings — breaks Mintlify anchors)
- README: use absolute `https://docs.openclaw.ai/...` URLs
- For Peter: always reply with full `https://docs.openclaw.ai/...` URLs
- `docs/zh-CN/**` is generated — don't edit unless asked

## exe.dev VM ops

- Access: `ssh exe.dev` → `ssh vm-name`
- Update: `sudo npm i -g openclaw@latest`
- Restart: `pkill -9 -f openclaw-gateway || true; nohup openclaw gateway run --bind loopback --port 18789 --force > /tmp/openclaw-gateway.log 2>&1 &`
- Verify: `openclaw channels status --probe`, `ss -ltnp | rg 18789`, `tail -n 120 /tmp/openclaw-gateway.log`

## Build & Dev

- Node 22+ required; `pnpm install` or `bun install`
- Prefer Bun for TS execution: `bun <file.ts>` / `bunx <tool>`
- `pnpm build` (type-check+build) | `pnpm tsgo` (TS only) | `pnpm check` (lint+format) | `pnpm format:fix`
- `pnpm test` | `pnpm test:coverage` | `pnpm test:fast` (unit only)
- Pre-commit: `prek install`
- If deps missing: run install, retry once, then report

## Coding Style

- TypeScript ESM; strict typing; no `any`, no `@ts-nocheck`
- Don't mix `await import("x")` + static `import ... from "x"` for same module — use `*.runtime.ts` boundary
- After lazy-loading refactors: `pnpm build` + check `[INEFFECTIVE_DYNAMIC_IMPORT]`
- No prototype mutation (`applyPrototypeMixins`, `Object.defineProperty` on `.prototype`)
- Product name: **OpenClaw** in headings; `openclaw` for CLI/paths/config

## Testing

- Vitest, V8 coverage ≥70% (lines/branches/functions/statements)
- Don't set workers above 16
- Low-memory: `OPENCLAW_TEST_PROFILE=low OPENCLAW_TEST_SERIAL_GATEWAY=1 pnpm test`
- Changelog: user-facing changes only; append to end of section (not top); at most one `Thanks @author` per line

## Commits & PRs

- Create commits via `scripts/committer "<msg>" <file...>` — don't use manual `git add`/`git commit`
- Commit style: `CLI: add verbose flag to send`
- Full maintainer workflow: `.agents/skills/PR_WORKFLOW.md`
- `/landpr` process: `~/.codex/prompts/landpr.md`
- Bulk PR close: confirm if >5 PRs affected

## Git / GitHub Search

- Policy-blocked branch delete: `git update-ref -d refs/heads/<branch>`
- Search PRs: `gh search prs --repo openclaw/openclaw --match title,body --limit 50 -- "keyword"`
- Search issues: `gh search issues --repo openclaw/openclaw --match title,body --limit 50 -- "keyword"`

## Security & Config

- Web creds: `~/.openclaw/credentials/`; Pi sessions: `~/.openclaw/sessions/`
- Never commit real phone numbers, videos, or live config values
- Release: read `docs/reference/RELEASING.md` + `docs/platforms/mac/release.md` before any release work
- Do not change version numbers without explicit consent; never run npm publish without permission

## GHSA Patch/Publish

- Read `SECURITY.md` before reviewing advisories
- Fetch: `gh api /repos/openclaw/openclaw/security-advisories/<GHSA>`
- Description: write via heredoc to `/tmp/ghsa.desc.md`; build JSON via `jq -n --rawfile desc ...`
- Cannot set `severity` + `cvss_vector_string` in same PATCH — do separate calls
- Patch+publish: `gh api -X PATCH ... --input /tmp/ghsa.patch.json` (include `"state":"published"`)
- Verify: `state=published`, `published_at` set; `jq -r .description | rg '\\n'` returns nothing

## Agent Notes

- "makeup" = "mac app"
- Never edit `node_modules`
- New `AGENTS.md`: also add `CLAUDE.md` symlink (`ln -s AGENTS.md CLAUDE.md`)
- Signal "update fly": `fly ssh console -a flawd-bot -C "bash -lc 'cd /data/clawd/openclaw && git pull --rebase origin main'"` then `fly machines restart e825232f34d058 -a flawd-bot`
- When working on Issue/PR: print full URL at end
- Never update Carbon dependency
- `pnpm.patchedDependencies` must use exact versions; patching requires explicit approval
- CLI progress: `src/cli/progress.ts` (`osc-progress` + `@clack/prompts`)
- Gateway (macOS): runs in menubar app only — start/stop via app, not tmux. Kill temp tunnels before handoff.
- macOS logs: `./scripts/clawlog.sh`
- Session files: `~/.openclaw/agents/<agentId>/sessions/*.jsonl`
- Don't rebuild macOS app over SSH
- Never send streaming/partial replies to external messaging surfaces (WhatsApp, Telegram)
- Voice wake: command template `openclaw-mac agent --message "${text}" --thinking low`; `VoiceWakeForwarder` already shell-escapes
- SwiftUI: prefer `Observation` framework (`@Observable`, `@Bindable`); don't introduce new `ObservableObject`
- Tool schema: no `Type.Union`/`anyOf`/`oneOf`/`allOf`; use `stringEnum`/`optionalStringEnum`; no raw `format` property
- Multi-agent: no stash, no worktree changes, no branch switches unless explicitly requested; scope commits to your changes
- Lint/format churn: if diff is formatting-only, auto-resolve without asking

## Version Locations (bump everywhere)

`package.json`, `apps/android/app/build.gradle.kts`, `apps/ios/Sources/Info.plist`, `apps/ios/Tests/Info.plist`, `apps/macos/Sources/OpenClaw/Resources/Info.plist`, `docs/install/updating.md`, `docs/platforms/mac/release.md`
— exclude `appcast.xml` unless cutting Sparkle release

## NPM + 1Password

- All `op` + `npm publish` inside fresh tmux session
- 1Password: `op://Private/Npmjs`; OTP: `op read 'op://Private/Npmjs/one-time password?attribute=otp'`
- Sign in: `eval "$(op signin --account my.1password.com)"`
- Publish: `npm publish --access public --otp="<otp>"`
- Kill tmux after publish

## Changelog Release Notes

- Tag: `vYYYY.M.D-beta.N`; npm version: `YYYY.M.D-beta.N` with `--tag beta`
- `### Changes` first, then `### Fixes` (user-facing first)
- Before tagging: `node --import tsx scripts/release-check.ts` + `pnpm release:check` + `pnpm test:install:smoke`

# BRAIN — the orchestrator for egypt-r3f

This repo exposes a **public brain endpoint** that any AI or app can call. The brain
turns a plain request into a precise work order; other AIs (Cursor, Claude Code,
Codex, Copilot, your own script) execute that order against this repo.

## The two parts

| Part | What it is | Where |
|---|---|---|
| Brain (gives orders) | `api/brain.js` serverless function | `POST https://okcoy4.vercel.app/api/brain` |
| Executors (do the code) | Any AI connected to this GitHub repo | Cursor / Claude Code / Codex / github.dev |

The brain itself does **not** edit code. It returns a JSON work order:
`understanding, plan, target_files, agent_instructions, guardrails, commit_message`.
An executor AI reads `agent_instructions` and makes the commit.

## Turn it on (one-time, ~3 min)

1. In Vercel > your project > **Settings > Environment Variables**, add:
   - `LLM_API_KEY` = your provider key (OpenAI, Anthropic, or Groq)
   - `LLM_PROVIDER` = `openai` (default), `anthropic`, or `groq`
   - `LLM_MODEL` = e.g. `gpt-4o-mini`, `claude-3-5-sonnet-latest`, `llama-3.3-70b-versatile`
   - (optional) `BRAIN_TOKEN` = any secret word, to stop strangers using it
2. **Redeploy** (Vercel > Deployments > Redeploy) so the env vars load.
3. Test it:
   ```bash
   curl https://okcoy4.vercel.app/api/brain            # health check
   curl -X POST https://okcoy4.vercel.app/api/brain \
     -H 'content-type: application/json' \
     -d '{"task":"make the sunset redder and add a second obelisk near the temple"}'
   ```

## How any AI calls the brain

POST JSON `{ "task": "...", "context": "optional notes" }` to the endpoint.
If `BRAIN_TOKEN` is set, also send header `x-brain-token: <your secret>`.
The reply `order` is the command set the executor AI should follow.

## Chaining: brain commands other AIs

1. You (or any app) send a task to `/api/brain`.
2. The brain returns `agent_instructions` + `target_files` + `guardrails`.
3. Paste `agent_instructions` into any coding AI connected to this repo, or feed it
   programmatically. The executor edits files and commits to `main`.
4. Vercel auto-deploys. Live in ~15s.

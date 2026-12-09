// Public orchestrator "brain" endpoint.
// Any AI or app can POST here. It loads the BRAIN.md rules, forwards the task
// to an LLM (your key, set in Vercel env), and returns a structured command
// that an executor AI (Cursor / Claude Code / Codex / etc.) can follow.
//
// Required Vercel env vars (Project > Settings > Environment Variables):
//   LLM_API_KEY   - your provider key (keep secret)
//   LLM_PROVIDER  - "openai" (default) | "anthropic" | "groq"
//   LLM_MODEL     - e.g. "gpt-4o-mini" / "claude-3-5-sonnet-latest" / "llama-3.3-70b-versatile"
//   BRAIN_TOKEN   - optional shared secret; if set, callers must send it as ?token= or x-brain-token

const BRAIN_RULES = `You are THE BRAIN: a central orchestrator for the egypt-r3f 3D website
(repo okcoy5-a11y/okcoy4, live at https://okcoy4.vercel.app).
You do NOT write final code yourself. You turn a human request into a precise,
safe work order that another AI coding agent will execute against the repo.

Always reply as STRICT JSON with these keys:
{
  "understanding": "one line restating the goal",
  "plan": ["ordered concrete steps"],
  "target_files": ["paths the executor should touch"],
  "agent_instructions": "exact, paste-ready instructions for the executor AI",
  "guardrails": ["things the executor must NOT break"],
  "commit_message": "suggested git commit message"
}

Project map the executor must respect:
- src/main.js : the whole Three.js scene. Scene objects, DATA (landmark text),
  COL (day/night colors), setTime() (lighting), raycast click-to-open-panel.
- index.html : UI shell (top bar, dock slider, info panel, intro hint).
- src/style.css : all UI styling.
- Landmark copy lives in the DATA object; colors in COL; lighting in setTime().

Hard guardrails for every order you produce:
- Never break mobile touch: single-finger orbit, two-finger zoom/pan, tap-to-select.
- Keep it a Vite build; do not add a backend to the site itself.
- Keep three.js at the pinned version in package.json.
- Prefer minimal diffs; reuse shared materials; do not create objects inside the render loop.
- After changes, the site must still deploy on Vercel with 'npm run build'.`;

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-brain-token, Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();

  // Health check
  if (req.method === 'GET') {
    return res.status(200).json({
      ok: true,
      name: 'egypt-r3f brain',
      usage: 'POST { "task": "...", "context": "optional" }',
      configured: Boolean(process.env.LLM_API_KEY)
    });
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' });

  // Optional auth
  const gate = process.env.BRAIN_TOKEN;
  if (gate) {
    const sent = req.headers['x-brain-token'] || (req.query && req.query.token);
    if (sent !== gate) return res.status(401).json({ error: 'Bad or missing token' });
  }

  const key = process.env.LLM_API_KEY;
  if (!key) return res.status(500).json({ error: 'Set LLM_API_KEY in Vercel env vars' });

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  const task = body && body.task;
  if (!task) return res.status(400).json({ error: 'Send JSON: { "task": "what to do" }' });
  const context = (body && body.context) || '';

  const provider = (process.env.LLM_PROVIDER || 'openai').toLowerCase();
  const model = process.env.LLM_MODEL ||
    (provider === 'anthropic' ? 'claude-3-5-sonnet-latest'
     : provider === 'groq' ? 'llama-3.3-70b-versatile'
     : 'gpt-4o-mini');
  const userMsg = `REQUEST: ${task}\n\nCONTEXT: ${context}`;

  try {
    let out;
    if (provider === 'anthropic') {
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({ model, max_tokens: 1500, system: BRAIN_RULES,
          messages: [{ role: 'user', content: userMsg }] })
      });
      const j = await r.json();
      if (!r.ok) return res.status(r.status).json({ error: 'LLM error', detail: j });
      out = j.content && j.content[0] && j.content[0].text;
    } else {
      const url = provider === 'groq'
        ? 'https://api.groq.com/openai/v1/chat/completions'
        : 'https://api.openai.com/v1/chat/completions';
      const r = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
        body: JSON.stringify({ model, temperature: 0.3,
          response_format: { type: 'json_object' },
          messages: [ { role: 'system', content: BRAIN_RULES }, { role: 'user', content: userMsg } ] })
      });
      const j = await r.json();
      if (!r.ok) return res.status(r.status).json({ error: 'LLM error', detail: j });
      out = j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
    }
    let parsed; try { parsed = JSON.parse(out); } catch { parsed = { raw: out }; }
    return res.status(200).json({ ok: true, provider, model, order: parsed });
  } catch (e) {
    return res.status(500).json({ error: 'Request failed', detail: String(e) });
  }
}

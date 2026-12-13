# Model quality ranking

A curated, dated ordering of model capability, used only as a tie-break between models that already
fit the cost ceiling. It is not a benchmark: no numbers here were measured by this skill. Ranks are
relative within the whole catalog, `0` is unusable, and a higher rank is better.

The `ui`, `general` and `backend` columns are focus weights added to `rank` when the request names that
focus. A `1` means "notably stronger for this kind of work", `0` means "no advantage". Any model absent
from this table ranks `-1` and is never selected; it is reported instead.

Every `id` must exist in the live catalog. Re-check after a catalog refresh:

```
node -e "const u=['https://opencode.ai/inference/go/v1/models','https://opencode.ai/inference/v1/models'];Promise.all(u.map(x=>fetch(x).then(r=>r.json()))).then(([g,o])=>console.log([...g.data,...o.data].filter(m=>m.type==='chat').map(m=>m.id).join('\n')))"
```

| id | rank | ui | general | backend | notes | updated |
| --- | --- | --- | --- | --- | --- | --- |
| gpt-6.3-astra | 99 | 1 | 1 | 1 | frontier generalist | 2026-12-13 |
| gpt-6.2-astra | 98 | 1 | 1 | 1 | frontier generalist | 2026-12-13 |
| claude-fable-5-2 | 98 | 1 | 1 | 1 | frontier, strongest UI judgement | 2026-12-13 |
| gpt-6-astra | 97 | 1 | 1 | 1 | frontier generalist | 2026-12-13 |
| claude-fable-5-1 | 96 | 1 | 1 | 1 | frontier | 2026-12-13 |
| claude-fable-5 | 95 | 1 | 1 | 1 | frontier | 2026-12-13 |
| gpt-5.5-pro | 95 | 1 | 1 | 1 | frontier reasoning | 2026-12-13 |
| claude-opus-5-5 | 94 | 1 | 1 | 1 | strong agentic coder | 2026-12-13 |
| gpt-5.4-pro | 94 | 1 | 1 | 1 | frontier reasoning | 2026-12-13 |
| claude-opus-5 | 93 | 1 | 1 | 1 | strong agentic coder | 2026-12-13 |
| gemini-4-carbon | 92 | 1 | 1 | 0 | long context generalist | 2026-12-13 |
| gemini-4-argon | 91 | 1 | 1 | 0 | long context generalist | 2026-12-13 |
| gemini-4-neon | 90 | 1 | 1 | 0 | long context generalist | 2026-12-13 |
| kimi-k3.1-pro | 90 | 1 | 1 | 1 | strong coder | 2026-12-13 |
| kimi-k3 | 89 | 0 | 1 | 1 | strong coder | 2026-12-13 |
| gpt-6.2-sol | 88 | 1 | 1 | 1 | strong generalist | 2026-12-13 |
| claude-sonnet-5-5 | 88 | 1 | 1 | 1 | balanced strong coder | 2026-12-13 |
| gpt-5.6-sol | 88 | 1 | 1 | 1 | strong generalist | 2026-12-13 |
| gpt-6-sol | 87 | 1 | 1 | 1 | strong generalist | 2026-12-13 |
| gpt-6.1-sol | 87 | 1 | 1 | 1 | strong generalist | 2026-12-13 |
| claude-opus-4-8 | 87 | 1 | 1 | 1 | strong agentic coder | 2026-12-13 |
| claude-sonnet-5 | 86 | 1 | 1 | 1 | balanced | 2026-12-13 |
| grok-4.7 | 86 | 0 | 1 | 1 | fast strong coder | 2026-12-13 |
| gemini-4-hydrogen | 85 | 1 | 1 | 0 | mid long context | 2026-12-13 |
| grok-4.6 | 85 | 0 | 1 | 1 | fast strong coder | 2026-12-13 |
| claude-sonnet-4-6 | 84 | 1 | 1 | 1 | balanced | 2026-12-13 |
| grok-4.5 | 84 | 0 | 1 | 1 | fast strong coder | 2026-12-13 |
| qwen4-max | 84 | 0 | 1 | 1 | strong coder | 2026-12-13 |
| glm-5.4 | 83 | 0 | 1 | 1 | strong coder | 2026-12-13 |
| qwen3.8-max | 82 | 0 | 1 | 1 | strong coder | 2026-12-13 |
| glm-5.3 | 80 | 0 | 1 | 1 | solid coder | 2026-12-13 |
| minimax-m4 | 80 | 0 | 1 | 1 | solid coder | 2026-12-13 |
| gpt-5.5 | 80 | 1 | 1 | 1 | strong generalist | 2026-12-13 |
| gpt-5.4 | 78 | 1 | 1 | 1 | strong generalist | 2026-12-13 |
| deepseek-v4-pro | 78 | 0 | 1 | 1 | solid coder | 2026-12-13 |
| step-5 | 76 | 0 | 1 | 1 | solid coder | 2026-12-13 |
| gpt-5.2-codex | 76 | 0 | 0 | 1 | code tuned | 2026-12-13 |
| muse-wonder-1.0 | 74 | 1 | 1 | 0 | long context generalist | 2026-12-13 |
| gpt-5.1-codex-max | 74 | 0 | 0 | 1 | code tuned | 2026-12-13 |
| gpt-5.6-terra | 72 | 1 | 1 | 1 | strong generalist | 2026-12-13 |
| minimax-m3 | 72 | 0 | 1 | 1 | solid coder | 2026-12-13 |
| minimax-m2.7 | 70 | 0 | 1 | 1 | solid coder | 2026-12-13 |
| mistral-large-4 | 70 | 0 | 1 | 1 | generalist | 2026-12-13 |
| minimax-m2.5 | 68 | 0 | 0 | 1 | coder | 2026-12-13 |
| hy4 | 66 | 0 | 1 | 1 | solid coder | 2026-12-13 |
| big-pickle | 65 | 0 | 1 | 1 | free stealth model | 2026-12-13 |
| longcat-2.5 | 64 | 0 | 1 | 1 | coder | 2026-12-13 |
| muse-spark-1.3 | 63 | 1 | 1 | 0 | generalist | 2026-12-13 |
| amazon-ergo-1.0 | 62 | 0 | 1 | 1 | generalist | 2026-12-13 |
| muse-spark-1.2 | 62 | 1 | 1 | 0 | generalist | 2026-12-13 |
| gemini-3.8-flash | 62 | 1 | 1 | 0 | fast long context | 2026-12-13 |
| muse-spark-1.3-contributor | 62 | 1 | 1 | 0 | trains on data | 2026-12-13 |
| muse-spark-1.2-contributor | 61 | 1 | 1 | 0 | trains on data | 2026-12-13 |
| minimax-m3.1-flash | 60 | 0 | 1 | 1 | fast coder | 2026-12-13 |
| gemini-3.7-flash | 60 | 1 | 1 | 0 | fast long context | 2026-12-13 |
| gpt-6-luna | 60 | 1 | 1 | 0 | fast generalist | 2026-12-13 |
| gemini-3.6-flash | 58 | 1 | 1 | 0 | fast long context | 2026-12-13 |
| glm-5.3-flash | 58 | 0 | 1 | 1 | fast coder | 2026-12-13 |
| gpt-5.6-luna | 58 | 1 | 1 | 0 | fast generalist | 2026-12-13 |
| mimo-v2.6-pro | 58 | 0 | 1 | 1 | coder | 2026-12-13 |
| claude-haiku-5-5 | 57 | 1 | 1 | 1 | fast Claude | 2026-12-13 |
| qwen3.7-plus | 56 | 0 | 1 | 1 | coder | 2026-12-13 |
| gpt-5.1 | 56 | 0 | 1 | 1 | generalist | 2026-12-13 |
| qwen3.8-flash | 55 | 0 | 1 | 1 | fast coder | 2026-12-13 |
| gpt-5-codex | 55 | 0 | 0 | 1 | code tuned | 2026-12-13 |
| gpt-5 | 54 | 0 | 1 | 1 | generalist | 2026-12-13 |
| gemini-3.5-flash | 54 | 1 | 1 | 0 | fast long context | 2026-12-13 |
| gpt-5.4-mini | 52 | 0 | 1 | 1 | small generalist | 2026-12-13 |
| claude-haiku-4-5 | 52 | 1 | 1 | 1 | fast Claude | 2026-12-13 |
| qwen3.8-omni-flash | 52 | 1 | 1 | 0 | multimodal fast | 2026-12-13 |
| qwen3.6-plus | 52 | 0 | 1 | 1 | coder | 2026-12-13 |
| qwen3.5-plus | 50 | 0 | 1 | 1 | coder | 2026-12-13 |
| deepseek-v4.1-flash | 50 | 0 | 1 | 1 | value coder | 2026-12-13 |
| deepseek-v4.1-flash-ultra-fast | 49 | 0 | 1 | 1 | latency tuned | 2026-12-13 |
| deepseek-v4.1-flash-free | 48 | 0 | 1 | 1 | free value coder | 2026-12-13 |
| hy4-flash | 48 | 0 | 1 | 1 | fast coder | 2026-12-13 |
| grok-build-0.1 | 45 | 0 | 0 | 1 | build tuned | 2026-12-13 |
| gpt-5.1-codex-mini | 44 | 0 | 0 | 1 | small code model | 2026-12-13 |
| mimo-v2.6-flash | 40 | 0 | 1 | 1 | fast coder | 2026-12-13 |
| hy4-flash-free | 40 | 0 | 1 | 1 | free fast coder | 2026-12-13 |
| iceman-free | 40 | 0 | 1 | 1 | free, trains on data | 2026-12-13 |
| iceman-contributor-free | 40 | 0 | 1 | 1 | free, trains on data | 2026-12-13 |
| gpt-5.4-nano | 38 | 0 | 1 | 0 | tiny generalist | 2026-12-13 |
| flint-v1.1-free | 35 | 0 | 1 | 1 | free coder | 2026-12-13 |
| gemini-3.5-flash-lite | 35 | 1 | 1 | 0 | tiny long context | 2026-12-13 |
| nemotron-3.5-lightning-free | 30 | 0 | 1 | 0 | free generalist | 2026-12-13 |
| mimo-v2.6-flash-free | 30 | 0 | 1 | 1 | free fast coder | 2026-12-13 |
| muse-ember-1.1-free | 30 | 1 | 1 | 0 | free generalist | 2026-12-13 |
| nemotron-3.5-super-vl-free | 28 | 1 | 1 | 0 | free vision generalist | 2026-12-13 |
| subq-savant-1.4-free | 25 | 0 | 1 | 0 | free generalist | 2026-12-13 |
| beam-contributor | 20 | 0 | 0 | 0 | free, trains on data | 2026-12-13 |

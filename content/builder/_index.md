+++
title = "The Builder"
outputs = ["Reveal"]
[reveal_hugo]
history = true
center = true
theme = "night"
+++

# The Builder

AI in the SDLC: environment, parallelism, and what changes next

{{% note %}}
- Spacebar! Fast pace (~9-10 min, leave room for Q&A)
- Drop questions in chat or Slack anytime while I talk
{{% /note %}}

---

{{% section %}}

### The arc

```ascii
1. Pair programming   (you + chat / autocomplete)
         ↓
2. The harness        (guides + sensors for one agent)
         ↓
3. The environment    (parallel + background agents)
         ↓
4. The Builder        (product + systems + orchestration)
```

{{% note %}}
- Callback: Talk 1 = pair programming, Talk 2 = harness engineering (one reliable agent)
- Everyone is at a different point on this curve, totally normal
- Today = step 3 (operating environment) + where our role goes next
{{% /note %}}

---

### Stop being a meat proxy

Most workflows still copy-paste logs, tickets, and stack traces into a chat box.

{{< f >}}
**You don't need better prompts. You need better plumbing.**
{{< /f >}}

{{% note %}}
- Nothing magic about my prompting
- Perceived "resourcefulness" = plumbing: direct agent access to prod logs, metrics, tickets, browser, local processes
- Stop manually ferrying stdout and errors into chat
{{% /note %}}

{{% /section %}}

---

{{% section %}}

### The environment (3 jobs)

```mermaid
%%{init: {'theme': 'dark'}}%%
flowchart LR
    A[watch / noon<br/>Async Loops]
    B[backlog + worklease<br/>herdr + worktrees]
    C[pi + OpenRouter<br/>MCPs + hum]
    D[tell<br/>Escalate to Human]
    A --> B --> C --> D
    D -.-> B
```

{{% note %}}
- Small Unix-style tools doing 3 jobs:
  1. Context + right model
  2. Parallelism without collisions
  3. Background loops + escalate only when needed
{{% /note %}}

---

{{< slide background-video="pitui-win95.mp4" background-video-loop="true" background-video-muted="true" background-size="contain" background-color="#008080" >}}

{{% note %}}
- Job 1: context + execution (`pi` + `pi-extensions`)
- OpenRouter + MCPs wired to logs, traces, tickets, docs, chat, Chrome DevTools
- Agent checks reality directly instead of asking me to paste it
{{% /note %}}

---

{{< slide background-image="hum-mcp.gif" background-size="contain" background-color="#1e1e2e" >}}

{{% note %}}
- Same idea locally: shared dev supervisor (`pitchfork` or slimmer `hum`)
- Process crashes -> agent reads logs over MCP, fixes, restarts stack
- Tool choice doesn't matter; pattern is killing manual log pasting
{{% /note %}}

---

### Right model for the job

```yaml
agents:
  explore:    [fast-model, medium]
  pr-watcher: [fast-model, low]
  executor:   [workhorse,  medium]
  verifier:   [strong,     high]
  reviewer:   [reasoning,  xhigh]
  oracle:     [reasoning,  xhigh]
```

<sup>Declarative `~/.dotfiles/ai/manifest.yaml` → OpenRouter / multi-harness</sup>

{{% note %}}
- One manifest in dotfiles generates config across harnesses
- Cheap/fast: scouting + watching CI
- Mid-tier: implementation
- Heavy reasoning: review, verification, architecture
{{% /note %}}

---

### Job 2: Parallelism without collisions

```ascii
herdr workspace
├── worktree-a/   [pi: feature A]   ──┐
├── worktree-b/   [pi: bugfix B]    ──┼──▶ bl (shared backlog)
└── worktree-c/   [pi: review C]    ──┘      + worklease (claims)
```

<sup>[herdr](https://herdr.dev) · [herdr-plugins](https://github.com/brettinternet/herdr-plugins) · [backlog](https://github.com/brettinternet/backlog) · [worklease](https://github.com/brettinternet/worklease)</sup>

{{% note %}}
- Job 2: multiple tracks without stepping on each other
- One git worktree + Herdr workspace per task (one writer per worktree)
- Pane borders show live agent state
- `bl` = shared queue across worktrees; `worklease` = TTL claims/locks
{{% /note %}}

---

{{< slide background-video="backlog-demo.mp4" background-video-loop="true" background-video-muted="true" background-size="contain" background-color="#1e1e2e" >}}

{{% note %}}
- `bl`: keyboard-first terminal backlog shared by humans + agents
- Ranks unblocked next work (`bl next --explain`)
- Acceptance criteria, claims, and linked changes in one place
{{% /note %}}

---

{{< slide background-video="noon-loop.mp4" background-video-loop="true" background-video-muted="true" background-size="contain" background-color="#1e1e2e" >}}

{{% note %}}
- Job 3: background loops while focused elsewhere
- `noon`: repo cron for agents; fingerprint gate -> clean noop when unchanged
- `watch`: 15m noise filter via 1 tool-less LLM call (safe against prompt injection)
- `tell`: pings only when a human decision is needed
{{% /note %}}

{{% /section %}}

---

{{% section %}}

### "Goodbye `$HOME`"

```bash
HOME=$(mktemp -d) node ...
status=$?
rm -rf /tmp/lifecycle-smoke.test.ts "$HOME"
exit $status
```

<sup>[brett.cloud/goodbye-home](https://brett.cloud/goodbye-home/)</sup>

{{% note %}}
- Real blunder to keep this grounded
- First time using `pi-subagents`: didn't inherit global `use trash, never rm` rule
- Pause 2s for audience to spot the bug: inline `HOME=` only applied to `node` -> `"$HOME"` expanded to `/Users/brett`
{{% /note %}}

---

{{< slide background-image="goodbye-home.png" background-size="contain" background-color="#111111" >}}

{{% note %}}
- `$HOME` melted for ~10 min while I debugged the "missing worktree"
- Parent agent calmly blamed the subagent
- Everything was backed up/cloneable; forced real defense-in-depth
{{% /note %}}

---

### Trust the harness, not the model

| Layer | What it proves or stops |
| --- | --- |
| **Guardrails** (`dcg`, sandboxes) | Blocks `rm`, root escapes, destructive ops |
| **Real VMs & E2E harnesses** | Agents validate browser → server → VM E2E |
| **Cross-model review** | Builder model ≠ verifier / reviewer model |

{{% note %}}
- Don't trust LLMs on faith, especially for risky systems work
- Post-incident hardening: `dcg` guard, narrowed subagent scope, real E2E harnesses
- CUE: Cmd+2 to private companion tab (~75s: browser -> server -> Linux VM E2E, ARM64 payoff, security catch), then Cmd+1 back
{{% /note %}}

---

### Specs for agents help humans too

```markdown
## Delivery
One scoped PR in <repo>.

## Existing pattern
Where the system already solves this for another platform.

## Change
Exact behavioral delta, no speculative abstractions.

## Acceptance
Observable checks against a real VM and test matrix.
```

{{% note %}}
- Writing agent-executable tickets also makes specs much clearer for humans
- Tight scope + existing pattern pointer + observable VM/CI acceptance checks
- Enables running multiple parallel tracks cleanly
{{% /note %}}

{{% /section %}}

---

{{% section %}}

### Where speed actually slows down

```ascii
[ build + verify ]   ──▶  parallel, agent-speed
[ handoffs + PRs ]   ──▶  serial, human-speed
```

{{% note %}}
- Honest friction point: build + verify got fast, org interfaces stayed human-speed
- Cross-team handoffs + PR review queues are now the real bottleneck
- Zero blame: review habits were built for when typing code was the slow part
{{% /note %}}

---

### Engineer → Builder

```ascii
Product Engineer  +  System Designer  +  Agent Orchestrator
                            ↓
                         Builder
```

{{% note %}}
- Typing code cost drops -> scarce skills move up a layer
- Product judgment, system boundaries, invariants, driving toward product vision
- Role shifts toward "Builder": product engineer + system designer + agent orchestrator
{{% /note %}}

{{% /section %}}

---

{{% section %}}

### Three open questions

1. **Pets → Cattle for code:** When code is cheap to regenerate, do style nits still matter, or only state models, boundaries, and deleting complexity?

{{< f >}}
2. **Risky work:** With real VM harnesses, guardrails, and cross-model checks, how much riskier work can we let agents drive?
{{< /f >}}

{{< f >}}
3. **PR review ceremony:** Is reading every generated line real safety, or can we automate low-risk reviews so humans focus on blast radius?
{{< /f >}}

{{% note %}}
- Progressive opinions, not final answers; want the dept chewing on these
- Q1: lines/names = cattle, state models/boundaries/code-judo = pets?
- Q2: where is the new line for risky work when real VM harnesses exist?
- Q3: line-by-line review of generated glue = safety or ceremony? Can we automate low-risk tiers?
{{% /note %}}

---

### Pick one thing

1. **Monday:** Kill one meat-proxy loop (wire up 1 MCP, `pitchfork`, or `hum`).
2. **This sprint:** Write one agent-ready spec + fast verification loop.
3. **As a team:** Pilot AI-assisted review on one low-risk slice.

{{% note %}}
- Pick one step matching where you are on the curve
- Tools are open source on GitHub; happy to drop links in Slack
- Open for quick Q&A here or async in Slack
{{% /note %}}

{{% /section %}}

---

{{% section %}}

### Appendix: FAQ

{{% note %}}
- End of main talk; stop on previous slide
- Press Down only if pushback comes up in Q&A
{{% /note %}}

---

### FAQ: "Isn't pets → cattle just shipping AI slop?"

```markdown
Seek code judo: better use of the existing architecture that
deletes concepts, branches, helpers, modes, or layers.

Omit naming, formatting, and stylistic preferences.
```

<sup>From my `thermo-nuclear-code-quality-review` skill</sup>

{{% note %}}
- Raises quality bar rather than lowering it
- Linters/agents own style nits (cattle)
- Humans + structural review guard state models, boundaries, invariants, deleting complexity
{{% /note %}}

---

### FAQ: "Won't skipping line-by-line review leak bugs?"

```ascii
Low blast radius   ──▶  automated checks + AI review
High blast radius  ──▶  deep human review + real VM/CI proof
```

{{% note %}}
- Large PRs already get rubber-stamped after 2 naming nits
- Risk-tiering replaces LGTM theater with deep review on auth, migrations, multi-tenancy, privileged code
{{% /note %}}

---

### FAQ: "Can we really trust LLMs on risky code?"

Don't trust the model. **Trust the harness.**

- Command guards (`dcg`) + sandboxes
- Real VMs & native CI matrices
- Cross-model adversarial review (`executor` ≠ `reviewer`)

{{% note %}}
- Trust scales with the verification loop, not the prompt
- Real VMs + CI matrix + adversarial review make systems work verifiable
{{% /note %}}

---

### FAQ: "Isn't MCP access to prod logs / chat risky?"

- Read-only & least-privilege scopes by default
- `dcg` blocks destructive shell commands & root escapes
- `watch` triages untrusted chat/mail with **zero tools**

{{% note %}}
- Prompt injection hurts when untrusted input meets unchecked tools
- Separating tool-less triage from guarded execution keeps blast radius small
{{% /note %}}

---

### FAQ: "Doesn't this require 8 custom tools?"

80% of the leverage takes under an hour:

1. Wire up **one** MCP you currently copy-paste from
2. Use 2 git worktrees in parallel
3. Run an AI pre-review pass before requesting human review

{{% note %}}
- Custom CLIs just smoothed repeated personal friction over months
- Nobody needs them to capture most of the win
{{% /note %}}

---

### FAQ: "How do junior engineers learn?"

Genuinely open question.

Shift from typing boilerplate → **debugging real failures, decomposing systems, and reviewing architecture**.

{{% note %}}
- Admit openly this is still unsolved industry-wide
- Fundamentals matter just as much; learning shifts from typing glue to debugging, decomposition, and architecture review
{{% /note %}}

{{% /section %}}

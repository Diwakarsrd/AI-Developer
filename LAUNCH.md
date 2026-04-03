# GitHub Push & Viral Launch Guide

## Step 1 — Push to GitHub (5 minutes)

```bash
cd ai-dev-desktop

git init
git add .
git commit -m "Initial release: AI Developer Platform v2.0"
git branch -M main
git remote add origin https://github.com/Diwakarsrd/AI-Developer
git push -u origin main

# Tag the first release — this triggers GitHub Actions to build all 3 installers
git tag v2.0.0
git push origin v2.0.0
```

In about 15 minutes, GitHub Actions produces:
- `AI Developer-2.0.0.dmg` for Mac
- `AI Developer Setup 2.0.0.exe` for Windows  
- `AI Developer-2.0.0.AppImage` for Linux

These appear automatically in the Releases tab. That is the download page you share everywhere.

---

## Step 2 — Configure the repo for discoverability

Go to your repo → gear icon next to "About" and set:

**Description:**
```
Autonomous AI coding platform — 9 agents build your entire project from one prompt. BYO API key. Free.
```

**Topics (add all of these):**
```
ai  developer-tools  electron  autonomous-agents  llm  code-generation
open-source  cursor-alternative  coding-assistant  nodejs  agentic-ai
```

**Website:** Deploy `frontend/public/index.html` to Vercel (free, takes 2 minutes). Paste the URL.

**Add a demo GIF to the README:** Record 60 seconds of the app running. Convert to GIF with LICEcap (free). Add this line at the very top of README.md:
```markdown
![AI Developer Demo](demo.gif)
```
A repo with a GIF gets 3–5x more stars than one without.

---

## Step 3 — The viral content

The demo video is the product. Record one 60-second screen recording:
- Empty screen
- Type: "Build a REST API with Express, SQLite, and JWT auth"
- Watch all 9 agents stream live
- Show 14 files appearing in the Monaco editor
- Show the generated code

No narration needed. The pipeline running is the story.

---

### Twitter / X — post these 2 days apart

**Post 1 — the hook:**
```
I built an AI that writes your entire codebase, not just autocomplete.

Type: "build a REST API with auth"
It plans → codes → tests → debugs → reviews → adds Docker → writes docs

9 agents. One goal. Zero subscription.

[demo video]

github.com/YOUR_USERNAME/ai-developer
```

**Post 2 — the differentiator:**
```
What makes AI Developer different from Cursor:

Cursor: suggests code while you type
AI Developer: runs an entire engineering team autonomously

- PM agent breaks down requirements
- Coder writes every file
- Security agent scores your code 0-100
- DevOps agent creates Dockerfile + CI/CD

BYO API key. Groq free tier works. No subscription.

[link]
```

**Post 3 — Indian developer angle (post in Hindi and English):**
```
Indian developers: this one is for you.

AI Developer supports Sarvam AI and Krutrim AI — Indian LLMs built
for our languages and context. No Western platform does this.

Works with Groq free tier too (no credit card needed).

Open source. Download and run in 2 minutes.

[link] — retweet if you know a developer who'd use this
```

---

### LinkedIn post (long format performs well here)

```
I spent the last few months building something I wish existed when I started coding.

AI Developer — an autonomous coding platform that runs 9 AI agents 
to build your entire project from one sentence.

You type: "Build a SaaS landing page with auth"

It does:
→ Breaks it into features (PM agent)
→ Designs the architecture (Planner agent)
→ Writes every file (Coder agent)
→ Writes tests (Tester agent)
→ Fixes bugs automatically (Debugger agent)
→ Improves code quality (Reviewer agent)
→ Scans for security vulnerabilities (Security agent)
→ Creates Dockerfile and CI/CD (DevOps agent)
→ Writes the README (Docs agent)

The whole thing streams live so you can watch it think.

Works with Groq (free), OpenAI, Gemini, Claude, Mistral, DeepSeek, 
Ollama (fully local), Sarvam AI, Krutrim AI, and 4 more providers. 
You bring your own API key — no subscription to me.

Desktop app built with Electron. Download and double-click, like Cursor.

Open source. Free.
github.com/YOUR_USERNAME/ai-developer

What would you build first?
```

---

### Reddit — title is everything

| Subreddit | Title |
|-----------|-------|
| r/programming | "I built an open-source Cursor alternative that runs 9 autonomous agents — PM, Coder, Tester, Debugger, Security, DevOps — from one prompt. BYO API key." |
| r/webdev | "This AI built a full-stack todo app with auth, tests, Dockerfile and README from one prompt in 45 seconds [video]" |
| r/MachineLearning | "Multi-agent autonomous coding system — 9 specialized agents with smart routing across 12 LLM providers including Indian LLMs" |
| r/india | "Open source coding AI with Sarvam AI and Krutrim support — built in India, works with free API keys" |
| r/developersIndia | Same as r/india — this community is very active and supportive |
| r/selfhosted | "Self-hostable autonomous coding platform — runs locally with Ollama, zero API cost, Electron desktop app" |

---

### Hacker News — Show HN (most important single post)

Post on Tuesday or Wednesday at 9am US Eastern time. Reply to every comment within the first hour.

**Title:**
```
Show HN: AI Developer – open-source autonomous coding platform (9 agents, 12 LLMs, BYO key)
```

**Body:**
```
I built an autonomous coding platform that runs a 9-agent pipeline from a 
single prompt: PM → Planner → Coder → Tester → Debugger → Reviewer → 
Security → DevOps → Docs.

Tech: Electron + React (Monaco editor) + Node.js backend. Each agent calls 
your own LLM API — Groq free tier works out of the box. Also supports OpenAI, 
Gemini, Claude, Mistral, DeepSeek, Ollama (local), Sarvam AI, Krutrim AI.

The backend runs embedded in the Electron app. Users download one file and 
double-click — no Node.js install needed.

What's different from Cursor: Cursor suggests code inline. This runs an entire 
pipeline autonomously and streams each agent's work live in the terminal panel.

GitHub: [link]

Happy to answer questions about the multi-agent architecture, the Electron 
packaging, or the LLM routing system.
```

---

## Step 4 — Where to post and when

**Post immediately:**
- GitHub (with topics set)
- Twitter / X
- LinkedIn
- Show HN
- r/programming
- r/developersIndia

**Post after first 50 stars:**
- Product Hunt (see below)
- Dev.to article with technical deep-dive
- Hashnode article
- Discord servers: Langchain, Together AI, Groq community, Ollama Discord
- IndieHackers
- Submit to Homebrew cask: one PR to homebrew-cask repo lets Mac users install with `brew install --cask ai-developer`

**Product Hunt — do it right:**
- Find a hunter (someone with 500+ followers on PH) to post it instead of posting yourself
- Prepare: 240x240 logo, 1270x760 screenshot, demo GIF, short tagline
- Launch on Tuesday at 12:01am Pacific time
- Message contacts to upvote on launch day
- A top-5 PH finish brings 500–2000 visitors in one day

---

## Step 5 — Growth loop after launch

**Reply to every issue and comment for 30 days.** GitHub's algorithm notices response rate. People who get fast replies become the ones who tweet about you.

**Post weekly updates on Twitter for 8 weeks.** One concrete improvement each week: "Added diff view so you can review exactly what the AI changed." Small, visual, specific. Each update brings back people who saw the original post.

**Add a SHOWCASE.md file.** Ask early users to submit what they built with it. The first 10 entries come from people already excited — reach out to them personally. A gallery of real projects is the most powerful social proof that costs nothing.

**Create a CONTRIBUTING.md.** Tell people exactly how to add a new LLM provider (it takes about 30 lines). Contributions from the community give you content to tweet about and make the project feel alive.

---

## The honest timeline

- Week 1: 50–200 stars if the HN post lands
- Month 1: 200–500 stars from compounding posts
- Month 3: 500–2000 stars if you keep posting weekly updates
- Month 6: 2000+ and organic inbound if you have real users providing feedback

The repos that "go viral overnight" almost always had 2–3 months of groundwork before the spike. Consistent posting for 6–8 weeks is what causes the HN post or Reddit thread that finally tips it.

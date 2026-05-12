# hermes-beginner

A **copy-paste-friendly starter kit** for running Hermes AI Agent on an Ubuntu VPS with a Telegram interface.

Built for people who have **never used Linux, Git, or a VPS before.**

---

## What's inside

```
hermes-beginner/
├── GUIDE.md              <-- Full step-by-step walkthrough. START HERE.
├── README.md             <-- This file (index + quick reference).
├── soul.json             <-- Hermes's personality + behavior rules.
├── skills.json           <-- The abilities Hermes can use.
├── .env.example          <-- Template for secrets (copy to .env, fill in).
├── ecosystem.config.js   <-- PM2 config so Hermes runs 24/7.
└── memory/               <-- (created at runtime) long-term memory store.
```

---

## 30-second overview

1. **Get a VPS** (Ubuntu 22.04).
2. **SSH in** and install Node.js + PM2.
3. **Create a Telegram bot** via `@BotFather`.
4. **Get an LLM API key** (OpenRouter is cheapest).
5. **Clone this repo** to the VPS.
6. **Copy `.env.example` to `.env`** and fill in keys.
7. **Edit `soul.json` and `skills.json`** to your taste.
8. **Run with PM2.**
9. **Message your bot on Telegram.** Done.

Full instructions with every command explained → **[GUIDE.md](./GUIDE.md)**

---

## Quick reference

### Start / stop / restart
```bash
pm2 start ecosystem.config.js
pm2 stop hermes
pm2 restart hermes
```

### See logs
```bash
pm2 logs hermes
pm2 logs hermes --lines 200
pm2 logs hermes --err
```

### Update
```bash
cd ~/hermes
git pull
npm install
pm2 restart hermes
```

### Survive reboots
```bash
pm2 save
pm2 startup    # then run the command it prints
```

---

## Hermes concepts (TL;DR)

| Concept | One-line explanation |
|---|---|
| **Soul** | The personality. Tone, values, identity. → `soul.json` |
| **Skills** | Named abilities (wallet tracker, token analyzer, etc). → `skills.json` |
| **Memory** | What it remembers between messages. → `./memory/` |
| **Tools** | Code functions the agent can call (the "hands"). |
| **Reasoning** | The LLM step where it picks what to do. |
| **Workflows** | Multiple skills chained in sequence. |

More detail: [GUIDE.md § 16](./GUIDE.md#16-hermes-concepts)

---

## Security cheat sheet

- Run as a **non-root user** (`hermes`), not `root`.
- `chmod 600 .env` — nobody else on the box can read your keys.
- UFW firewall: allow **only SSH**.
- Disable root SSH + password SSH once you have keys working.
- Never commit `.env` to Git. (`.gitignore` should exclude it.)
- Rotate API keys if you ever paste one in a screenshot.

Full security walkthrough → [GUIDE.md § 4](./GUIDE.md#4-secure-the-vps-firewall--ssh-hardening)

---

## Troubleshooting quick map

| Problem | Jump to |
|---|---|
| LLM API not responding | [§ 18.1](./GUIDE.md#181-api-not-responding) |
| Telegram bot offline | [§ 18.2](./GUIDE.md#182-telegram-bot-offline) |
| PM2 crash loop | [§ 18.3](./GUIDE.md#183-pm2-crash-loop) |
| VPS running out of RAM | [§ 18.4](./GUIDE.md#184-vps-memory-issue) |
| Wrong Node version | [§ 18.5](./GUIDE.md#185-node-version-mismatch) |
| Permission denied | [§ 18.6](./GUIDE.md#186-permissions-issue) |
| Rate limits (429) | [§ 18.7](./GUIDE.md#187-rate-limits-429) |

---

## Final deployment checklist

See [GUIDE.md § 19](./GUIDE.md#19-final-deployment-checklist).

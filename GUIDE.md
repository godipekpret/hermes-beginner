# Hermes AI Agent — Full Beginner Guide (Zero to Running)

> For people who have never used Linux, Git, or a VPS before.
> Every command explains **what it does**, **where to paste it**, **what you should see**, and **what to do if it breaks**.

---

## Table of Contents

1. [What you are building](#1-what-you-are-building)
2. [Quick Linux crash course](#2-quick-linux-crash-course)
3. [Get a VPS and connect to it (SSH)](#3-get-a-vps-and-connect-to-it-ssh)
4. [Secure the VPS (firewall + SSH hardening)](#4-secure-the-vps-firewall--ssh-hardening)
5. [Install dependencies (Node.js, Git, PM2)](#5-install-dependencies-nodejs-git-pm2)
6. [Create a Telegram bot with BotFather](#6-create-a-telegram-bot-with-botfather)
7. [Get your Telegram chat ID](#7-get-your-telegram-chat-id)
8. [Get an LLM API key (OpenRouter / OpenAI)](#8-get-an-llm-api-key-openrouter--openai)
9. [Install Hermes AI Agent](#9-install-hermes-ai-agent)
10. [Configure `.env`](#10-configure-env)
11. [Configure the Soul](#11-configure-the-soul)
12. [Configure the Skills](#12-configure-the-skills)
13. [First run (manual)](#13-first-run-manual)
14. [Run Hermes 24/7 with PM2](#14-run-hermes-247-with-pm2)
15. [Managing the agent (start / stop / logs / update)](#15-managing-the-agent)
16. [Hermes concepts (soul, skills, memory, tools, reasoning, workflows)](#16-hermes-concepts)
17. [Adding new skills / modifying the soul / external APIs / scaling](#17-extending-hermes)
18. [Troubleshooting](#18-troubleshooting)
19. [Final deployment checklist](#19-final-deployment-checklist)

---

## 1. What you are building

A **Telegram bot** powered by **Hermes AI Agent**, running permanently on a **VPS (Virtual Private Server)**.

```
          +-------------------+
You  -->  | Telegram app      |
          +---------+---------+
                    |
                    v
          +-------------------+
          | Telegram servers  |
          +---------+---------+
                    |
                    v
    +------------------------------+
    |        Your Ubuntu VPS       |
    |                              |
    |  +------------------------+  |
    |  | PM2 (process manager)  |  |
    |  |   +----------------+   |  |
    |  |   | Hermes Agent   |   |  |
    |  |   |  - Soul        |   |  |
    |  |   |  - Skills      |   |  |
    |  |   |  - Memory      |   |  |
    |  |   +-------+--------+   |  |
    |  +----------|-------------+  |
    +-------------|----------------+
                  |
                  v
       +----------------------+
       | LLM API (OpenRouter) |
       +----------------------+
```

**Goal:** You type a message in Telegram → Hermes thinks → Hermes replies.

---

## 2. Quick Linux crash course

Before we touch the VPS, learn 10 commands. You will use them constantly.

| Command | What it does |
|---|---|
| `pwd` | Prints the folder you are currently in |
| `ls` | Lists files in the current folder |
| `ls -la` | Lists **all** files (including hidden ones like `.env`) with details |
| `cd foldername` | Enters a folder |
| `cd ..` | Goes up one folder |
| `mkdir myfolder` | Creates a new folder |
| `nano filename` | Opens a simple text editor |
| `cat filename` | Prints the contents of a file |
| `rm filename` | Deletes a file (careful: no undo) |
| `sudo <command>` | Runs the command as admin (root) |

### How folders work

Linux uses `/` as the root. Your home folder is `/root` (if you're logged in as root) or `/home/yourname`.

```
/
├── root/                 <-- your home if you are "root"
│   └── hermes/           <-- we will install Hermes here
├── etc/                  <-- system config
└── var/log/              <-- log files
```

### How to save in the `nano` editor

1. `Ctrl + O` → **write** the file
2. Press `Enter` → confirm filename
3. `Ctrl + X` → **exit**

That's it. `nano` is the friendliest Linux editor.

### Environment variables

An environment variable is a piece of data the operating system can hand to programs. Example:

```bash
export TELEGRAM_BOT_TOKEN="123456:ABCDEF"
```

Any program you launch in that terminal can now read `TELEGRAM_BOT_TOKEN`. We will store these in a `.env` file instead of typing them every time.

---

## 3. Get a VPS and connect to it (SSH)

### 3.1 Get a VPS

Pick any provider (Hetzner, DigitalOcean, Contabo, Vultr). When creating the server, choose:

- **OS:** Ubuntu 22.04 LTS
- **Size:** 2 GB RAM / 1 vCPU is fine for Hermes
- **Region:** closest to you

The provider will give you:

- **IP address** (e.g., `203.0.113.42`)
- **Root password** (or you uploaded an SSH key)

### 3.2 What is SSH?

SSH ("Secure Shell") is how you control a remote computer from your own. You type commands on your laptop and they run on the VPS.

### 3.3 Connect

Open a terminal on your **own computer**:
- **Windows:** open "PowerShell" or "Windows Terminal"
- **Mac:** open "Terminal" (Cmd + Space → type "Terminal")
- **Linux:** open any terminal

Paste:

```bash
ssh root@YOUR_VPS_IP
```

Replace `YOUR_VPS_IP` with the real IP.

**First time only:** it will ask `Are you sure you want to continue connecting? (yes/no)` — type `yes` and press Enter. Then paste your root password.

**Expected output:**

```
Welcome to Ubuntu 22.04.3 LTS ...
root@your-vps:~#
```

You are now **inside the VPS**. Every command from now on (until we say otherwise) is pasted into this SSH session.

**Common errors**

| Error | Why | Fix |
|---|---|---|
| `Connection refused` | VPS not ready yet | Wait 1–2 min, retry |
| `Permission denied` | Wrong password or wrong user | Re-check password; try `ssh ubuntu@IP` if your provider uses `ubuntu` user |
| `Host key verification failed` | You re-installed the VPS with same IP | Run `ssh-keygen -R YOUR_VPS_IP` then reconnect |

---

## 4. Secure the VPS (firewall + SSH hardening)

Do this **before** you put any API keys on the machine.

### 4.1 Update the system

**Goal:** apply all security patches.

```bash
apt update && apt upgrade -y
```

- `apt update` → refresh list of available packages
- `apt upgrade -y` → install all updates, auto-answer "yes"

**Expected:** a wall of text ending at the prompt (`root@...#`). No error.

### 4.2 Create a non-root user (recommended)

Running everything as `root` is risky. Let's create a user called `hermes`.

```bash
adduser hermes
```

It will ask for a password (pick a strong one) and some optional info (press Enter to skip).

Give the new user sudo powers:

```bash
usermod -aG sudo hermes
```

### 4.3 Set up the firewall (UFW)

UFW = Uncomplicated Firewall. It blocks everything except what you allow.

```bash
ufw allow OpenSSH
ufw --force enable
ufw status
```

**Expected output of `ufw status`:**

```
Status: active
To                         Action      From
--                         ------      ----
OpenSSH                    ALLOW       Anywhere
```

> We only open SSH. Telegram works **outbound** (Hermes calls Telegram's API), so no inbound port is needed.

### 4.4 Harden SSH (optional but recommended)

Edit the SSH config:

```bash
nano /etc/ssh/sshd_config
```

Find these lines and change them (use arrow keys to scroll):

```
PermitRootLogin no
PasswordAuthentication no          # only if you set up an SSH key
```

Save (`Ctrl+O`, `Enter`, `Ctrl+X`). Reload SSH:

```bash
systemctl reload ssh
```

> **Warning:** Don't set `PasswordAuthentication no` unless you already logged in once with an SSH key — otherwise you'll lock yourself out.

### 4.5 Switch to the `hermes` user

```bash
su - hermes
```

From now on, run everything as this user. Your prompt should look like:

```
hermes@your-vps:~$
```

---

## 5. Install dependencies (Node.js, Git, PM2)

Hermes runs on **Node.js**. We also need **Git** (to download code) and **PM2** (to keep Hermes running forever).

### 5.1 Install Git and build tools

```bash
sudo apt install -y git curl build-essential
```

Verify:

```bash
git --version
```

**Expected:** something like `git version 2.34.1`.

### 5.2 Install Node.js LTS (v20)

We use NodeSource's official installer to get a clean LTS version.

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
```

Verify:

```bash
node -v
npm -v
```

**Expected:**
```
v20.x.x
10.x.x
```

**Common error**

| Error | Fix |
|---|---|
| `command not found: node` | Re-run the `curl` line; make sure there are no typos |
| `E: Unable to locate package nodejs` | Run `sudo apt update` again |

### 5.3 Install PM2

PM2 is a process manager. It will:
- start Hermes
- restart it if it crashes
- start it again after a VPS reboot

```bash
sudo npm install -g pm2
```

Verify:

```bash
pm2 -v
```

**Expected:** a version number like `5.3.0`.

---

## 6. Create a Telegram bot with BotFather

BotFather is Telegram's official bot-creation bot.

1. Open Telegram on your phone or desktop.
2. Search for `@BotFather`.
3. Start a chat and type `/newbot`.
4. Follow the prompts:
   - **Name:** `Hermes Agent` (display name, anything)
   - **Username:** must end in `bot`, e.g., `my_hermes_agent_bot`
5. BotFather replies with a token that looks like:

```
123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ
```

**Save this token.** We'll put it in `.env` soon.

### Useful BotFather commands

| Command | What it does |
|---|---|
| `/mybots` | List your bots |
| `/setdescription` | Set the description users see |
| `/setcommands` | Define slash commands like `/price` |
| `/revoke` | Generate a new token (if leaked) |

---

## 7. Get your Telegram chat ID

Hermes needs to know **who it's allowed to reply to** (so random strangers can't abuse your bot and burn your API credits).

1. In Telegram, search `@userinfobot`.
2. Start a chat, type `/start`.
3. It replies with something like:

```
Id: 987654321
First: Alice
```

**Save that ID** — this is your personal `TELEGRAM_ALLOWED_CHAT_ID`.

### Webhook vs polling (simple explanation)

| Mode | How it works | Needs |
|---|---|---|
| **Polling** | Hermes asks Telegram every few seconds "any new messages?" | Nothing — works on any VPS |
| **Webhook** | Telegram pushes messages to your VPS via HTTPS | Public domain + SSL certificate |

**Use polling.** It's simpler, free, and works for 99% of personal bots.

---

## 8. Get an LLM API key (OpenRouter / OpenAI)

Hermes uses an external AI model to think.

### Option A: OpenRouter (recommended — cheap, many models)

1. Go to <https://openrouter.ai/>
2. Sign in with Google
3. Add $5 of credit
4. Go to **Keys** → **Create Key**
5. Copy the key (starts with `sk-or-...`)

### Option B: OpenAI

1. Go to <https://platform.openai.com/api-keys>
2. Create a key (starts with `sk-...`)
3. Add billing

**Save this key** — it goes into `.env`.

> OpenRouter is OpenAI-compatible, so swapping is just a different `base URL` + key.

---

## 9. Install Hermes AI Agent

Back in your SSH session (as the `hermes` user):

```bash
cd ~
git clone https://github.com/godipekpret/hermes-beginner.git hermes
cd hermes
```

- `cd ~` → go to home folder (`/home/hermes`)
- `git clone ...` → download this repo
- `cd hermes` → enter it

> If you are using the official Hermes Agent framework, replace the URL with its repo. This starter kit you're reading **is** the repo — it contains the example configs and PM2 script.

Check what's inside:

```bash
ls -la
```

**Expected files** (from this starter kit):

```
.env.example
ecosystem.config.js
soul.json
skills.json
GUIDE.md
README.md
```

Install Node.js dependencies (if/when you add a `package.json` for the actual agent code):

```bash
npm install
```

---

## 10. Configure `.env`

`.env` is a plain text file that stores secrets (API keys, bot tokens). **Never commit it to Git.**

### 10.1 Copy the template

```bash
cp .env.example .env
```

### 10.2 Edit it

```bash
nano .env
```

Fill in the real values:

```env
# --- Telegram ---
TELEGRAM_BOT_TOKEN=123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ
TELEGRAM_ALLOWED_CHAT_ID=987654321

# --- LLM provider (OpenRouter example) ---
LLM_PROVIDER=openrouter
LLM_API_KEY=sk-or-xxxxxxxxxxxxxxxxxxxx
LLM_MODEL=openai/gpt-4o-mini
LLM_BASE_URL=https://openrouter.ai/api/v1

# --- Hermes ---
HERMES_SOUL_PATH=./soul.json
HERMES_SKILLS_PATH=./skills.json
HERMES_MEMORY_DIR=./memory
LOG_LEVEL=info
```

Save (`Ctrl+O`, `Enter`, `Ctrl+X`).

### 10.3 Lock it down

```bash
chmod 600 .env
```

This means **only you** can read or write it. No other Linux user on the VPS can.

Verify:

```bash
ls -la .env
```

**Expected:**
```
-rw------- 1 hermes hermes ... .env
```

The `rw-------` part is what matters.

---

## 11. Configure the Soul

The **Soul** is Hermes's personality. It tells the LLM *how* to behave.

Open `soul.json`:

```bash
nano soul.json
```

See [`soul.json`](./soul.json) in this repo — already filled in with:

- analytical
- crypto-native
- concise
- autonomous researcher
- slightly human tone

You can change anything. Save and restart the agent afterwards (step 15).

---

## 12. Configure the Skills

**Skills** are the discrete abilities Hermes has. Each skill is a named capability with a description, a trigger, and (usually) an external API it calls.

Open `skills.json`:

```bash
nano skills.json
```

See [`skills.json`](./skills.json) — includes:

- `wallet_tracker`
- `token_analyzer`
- `market_summarizer`
- `telegram_responder`
- `web_research`
- `autonomous_alerts`

---

## 13. First run (manual)

Before running 24/7, let's do a quick smoke test.

```bash
node index.js
```

> If you are plugging this starter into the real Hermes framework, the entry file name may differ (check its README).

**Expected output:**

```
[hermes] Loading soul from ./soul.json
[hermes] Loaded 6 skills
[hermes] Telegram bot @my_hermes_agent_bot online (polling)
[hermes] Ready.
```

Now, **in Telegram**, open your bot and send:

```
hi
```

You should get a reply within a few seconds.

If it works, press `Ctrl + C` in the terminal to stop it. We'll run it properly with PM2 next.

---

## 14. Run Hermes 24/7 with PM2

### 14.1 Start via ecosystem file

```bash
pm2 start ecosystem.config.js
```

**Expected:**

```
┌────┬───────────┬─────────┬──────┬─────┬──────────┬────────┐
│ id │ name      │ version │ pid  │ cpu │ memory   │ status │
├────┼───────────┼─────────┼──────┼─────┼──────────┼────────┤
│ 0  │ hermes    │ 1.0.0   │ 1234 │ 0%  │ 60.0mb   │ online │
└────┴───────────┴─────────┴──────┴─────┴──────────┴────────┘
```

### 14.2 Make it survive reboots

```bash
pm2 save
pm2 startup
```

The second command prints **another command**. Copy-paste it and run it (it starts with `sudo env ...`). That registers PM2 as a boot-time service.

### 14.3 Confirm

Reboot the VPS to be sure:

```bash
sudo reboot
```

Wait 30 seconds, SSH back in:

```bash
ssh hermes@YOUR_VPS_IP
pm2 status
```

Hermes should still show as `online`.

---

## 15. Managing the agent

| Action | Command |
|---|---|
| Show status | `pm2 status` |
| Tail logs (live) | `pm2 logs hermes` |
| Last 200 log lines | `pm2 logs hermes --lines 200` |
| Stop | `pm2 stop hermes` |
| Start | `pm2 start hermes` |
| Restart (reload config) | `pm2 restart hermes` |
| Delete from PM2 | `pm2 delete hermes` |
| Update code | see below |
| CPU/RAM dashboard | `pm2 monit` |

### Updating Hermes

```bash
cd ~/hermes
git pull
npm install
pm2 restart hermes
```

### Viewing only errors

```bash
pm2 logs hermes --err
```

---

## 16. Hermes concepts

Beginner-friendly definitions.

### Soul
The **personality** and **values** of the agent. This is the "who am I?" part. Stored in `soul.json`. Affects *tone* and *priorities*.

### Skills
**Named abilities**. Each skill is like a single button the agent can press: "look up a wallet", "summarize market", "search the web". Stored in `skills.json`.

### Memory
What Hermes **remembers between messages**. Can be:
- short-term (last N messages in the chat)
- long-term (facts stored to disk/DB)

Stored under `./memory/` in this starter.

### Tools
Code functions the agent can call (e.g., `fetch_token_price(symbol)`). Skills usually wrap tools with a prompt.

### Reasoning
The LLM's thinking step. Hermes gives the model the user's message + soul + relevant memory + available skills, and the model decides **which skill to run** and **what to answer**.

### Workflows
A **sequence of skills** chained together. Example workflow "morning brief":
1. `market_summarizer` → get top coins
2. `wallet_tracker` → check whales
3. `telegram_responder` → send a digest to chat

---

## 17. Extending Hermes

### Add a new skill

Edit `skills.json` and add an entry (see existing examples for the shape). Minimum:

```json
{
  "name": "price_checker",
  "description": "Returns current USD price of a token given its symbol.",
  "trigger_phrases": ["price of", "how much is"],
  "api": {
    "method": "GET",
    "url": "https://api.coingecko.com/api/v3/simple/price?ids={{id}}&vs_currencies=usd"
  }
}
```

Restart:

```bash
pm2 restart hermes
```

### Modify the soul

Just edit `soul.json`, save, and `pm2 restart hermes`. No rebuild needed.

### Connect a new external API

1. Get an API key from the service.
2. Add it to `.env`:
   ```env
   COINGECKO_KEY=xyz
   ```
3. Reference it inside a skill's `api.headers` block:
   ```json
   "headers": { "x-cg-api-key": "${COINGECKO_KEY}" }
   ```

### Scaling later

- Move memory from JSON files to Postgres or Redis
- Put Hermes behind a webhook instead of polling (if chat volume grows)
- Use `pm2 scale hermes 2` to run two instances (only if your framework is stateless)

---

## 18. Troubleshooting

### 18.1 API not responding

**Symptom:** Hermes logs show `fetch failed` or `ETIMEDOUT`.

- Check API key in `.env`: `cat .env | grep LLM_API_KEY`
- Test the API directly:
  ```bash
  curl https://openrouter.ai/api/v1/models -H "Authorization: Bearer $LLM_API_KEY"
  ```
- Check your account credit at the provider dashboard.

### 18.2 Telegram bot offline

- Verify token:
  ```bash
  curl "https://api.telegram.org/bot<YOUR_TOKEN>/getMe"
  ```
  Should return `"ok":true`.
- Only one process can poll at a time. If you ran `node index.js` locally **and** on the VPS with the same token, Telegram will error. Kill the extra one.

### 18.3 PM2 crash loop

```bash
pm2 logs hermes --lines 100
```

Look at the last error. Most common:
- missing env var → fix `.env`
- port already in use → another process. Kill it: `sudo lsof -i :PORT`
- syntax error in `soul.json` or `skills.json` → validate with `cat soul.json | python3 -m json.tool`

### 18.4 VPS memory issue

Check memory:

```bash
free -h
```

If `available` is near 0, add a swap file:

```bash
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

### 18.5 Node version mismatch

```bash
node -v
```

If it's not v20.x, re-run step 5.2. If multiple Node versions got installed, use `n`:

```bash
sudo npm install -g n
sudo n 20
hash -r
node -v
```

### 18.6 Permissions issue

Error like `EACCES: permission denied`.

```bash
sudo chown -R hermes:hermes /home/hermes/hermes
chmod 600 /home/hermes/hermes/.env
```

### 18.7 Rate limits (429)

The LLM or Telegram is throttling you.

- Check dashboard for your tier.
- Add retry/backoff in your code (most frameworks have this).
- Switch to a cheaper/faster model temporarily, e.g., `openai/gpt-4o-mini`.

---

## 19. Final deployment checklist

Copy this list. Tick each item **after** you verify it works.

```
[ ] VPS provisioned (Ubuntu 22.04)
[ ] SSH login works with non-root user
[ ] System fully updated (apt update && upgrade)
[ ] UFW firewall active, only SSH open
[ ] SSH hardened (no root login, keys only if set up)
[ ] Git, Node.js v20, npm, PM2 installed and version-checked
[ ] Telegram bot created via BotFather, token saved
[ ] Personal Telegram chat ID obtained
[ ] LLM API key obtained, has credit
[ ] Hermes repo cloned to ~/hermes
[ ] .env created, filled, chmod 600
[ ] soul.json customized
[ ] skills.json customized
[ ] Manual run (node index.js) succeeds
[ ] Telegram test message gets a reply
[ ] PM2 running hermes, status = online
[ ] pm2 save + pm2 startup executed
[ ] Reboot test passed (hermes auto-restarted)
[ ] pm2 logs hermes shows no errors
[ ] No secrets committed to Git (check `git status`)
```

When every box is ticked — you're done. Hermes is live.

---

## Need help?

If something breaks:
1. Read the log: `pm2 logs hermes --lines 200`
2. Check the troubleshooting section above
3. Validate your JSON: `cat soul.json | python3 -m json.tool`
4. Ask for help, and paste the **last 30 lines of the log** + **what you tried**. That's 10x faster than "it doesn't work."

# BIP-39 Seed Generator Bot

A production-grade Telegram bot (Node.js + TypeScript) that generates cryptographically secure [BIP-39](https://github.com/bitcoin/bips/blob/master/bip-0039.mediawiki) mnemonic seed phrases — **12, 18, or 24 words** — entirely offline inside the bot's own process.

## Security model

This project is built around one rule: **the bot must never be a place where a seed phrase can leak.**

- **Randomness**: entropy comes from Node's [`crypto.randomBytes`](https://nodejs.org/api/crypto.html#cryptorandombytessize-callback), a CSPRNG backed by the OS (`/dev/urandom` on Linux, `BCryptGenRandom` on Windows). This is the same class of RNG used by production wallet software.
- **Standard compliant**: mnemonics are derived with the official [`bip39`](https://www.npmjs.com/package/bip39) npm library (`entropyToMnemonic`), so they're compatible with any BIP-39 wallet.
- **No logging, ever**: the code never passes a mnemonic or its entropy to `console.log`, a file, a database, or any logging/analytics call. The entropy buffer is zeroed immediately after use.
- **No network egress for secrets**: the seed phrase is only ever sent back to the requesting user via the Telegram Bot API reply — it never goes to any other server, third-party API, or analytics endpoint. There are no external calls anywhere in the generation path.
- **No persistence**: nothing is written to disk or to any datastore. Restarting the bot process leaves no trace of any previously generated seed.
- **Private chats only**: the bot refuses to generate seed phrases in groups, supergroups, or channels — only in a 1:1 private chat with the bot.
- **Self-deleting messages**: by default, the message containing a seed phrase auto-deletes from the chat after `AUTO_DELETE_SECONDS` (60s by default) so it doesn't linger in chat history.

> ⚠️ **Still, running your own seed-generation bot means you are trusting your own server.** For meaningful funds, prefer generating seeds on an offline/air-gapped device with open-source, audited software (e.g. a hardware wallet). Use this bot for testing, learning, or low-value/throwaway wallets, and always read the source code before trusting any tool with real funds.

## Features

- Commands: `/start`, `/12`, `/18`, `/24`, `/help`
- Inline buttons on `/start` for one-tap generation
- Clean, copy-friendly formatting (monospace block + numbered word list)
- Built-in security warnings on every generated seed
- Group-chat protection (refuses to generate outside private chats)
- Auto-deleting seed messages (configurable)
- Strict TypeScript, no `any`, fully typed
- Multi-stage Dockerfile running as a non-root user

## Project structure

```
bip39-seed-generator-bot/
├── src/
│   ├── config.ts     # env var loading & validation
│   ├── seed.ts       # BIP-39 generation (crypto + bip39)
│   ├── messages.ts   # user-facing text templates
│   └── index.ts      # Telegraf bot wiring & command handlers
├── tests/
│   ├── seed.test.ts
│   ├── messages.test.ts
│   └── config.test.ts
├── package.json
├── tsconfig.json
├── jest.config.js
├── Dockerfile
├── .dockerignore
├── .env.example
└── .gitignore
```

## Prerequisites

- Node.js 18 or later
- A Telegram bot token from [@BotFather](https://t.me/BotFather)

## Installation

```bash
git clone <this-repo-url>
cd bip39-seed-generator-bot
npm install
cp .env.example .env
```

Edit `.env` and set your bot token:

```
BOT_TOKEN=123456789:AAExampleTokenFromBotFather
AUTO_DELETE_SECONDS=60
```

## Running locally

```bash
# Development (auto-restart on change)
npm run dev

# Or build once and run compiled output
npm run build
npm start
```

Then open a private chat with your bot on Telegram and send `/start`.

## Testing

```bash
npm test
```

Unit tests (Jest) cover:
- `src/seed.ts` — correct word counts for 12/18/24, mnemonic validity (`bip39.validateMnemonic`), all words drawn from the official wordlist, and that successive calls produce different mnemonics.
- `src/messages.ts` — the seed code block stays isolated from other text, and warning/auto-delete text renders correctly.
- `src/config.ts` — required `BOT_TOKEN` validation and `AUTO_DELETE_SECONDS` defaulting/parsing.

No test ever asserts on or logs a real generated mnemonic's contents beyond checking its shape/validity in-memory during the test run.

## Environment variables

| Variable              | Required | Default | Description                                              |
|------------------------|:--------:|:-------:|------------------------------------------------------------|
| `BOT_TOKEN`            | ✅ | —  | Telegram bot token from @BotFather. Never commit this.     |
| `AUTO_DELETE_SECONDS`  | ❌ | 60 | Seconds before a seed message self-deletes. `0` disables.  |

`BOT_TOKEN` is read from the process environment only — it is **never** hard-coded, logged, or checked into source control (`.env` is git-ignored).

## Docker

Build the image:

```bash
docker build -t bip39-seed-generator-bot .
```

Run it, passing the token as an environment variable (never bake it into the image):

```bash
docker run -d \
  --name bip39-bot \
  --restart unless-stopped \
  -e BOT_TOKEN="123456789:AAExampleTokenFromBotFather" \
  -e AUTO_DELETE_SECONDS="60" \
  bip39-seed-generator-bot
```

Or with an env file:

```bash
docker run -d \
  --name bip39-bot \
  --restart unless-stopped \
  --env-file .env \
  bip39-seed-generator-bot
```

## Production deployment guide

### 1. Choose long polling vs. webhooks

This bot uses `bot.launch()` (long polling) by default, which works out of the box behind NAT/firewalls with no public endpoint required — a good default for a single-instance bot. **No port needs to be opened or listened on** for this mode; the bot only makes outbound HTTPS requests to Telegram's API. For higher-throughput deployments, switch to webhooks (Telegraf supports `bot.launch({ webhook: { domain, port } })` behind a reverse proxy with TLS) — only then does a port come into play.

### 2. Run as a non-root, restart-on-failure service

**Option A — pm2 (simplest for a single VPS)**

```bash
# On the server, as a non-root user
sudo apt update && sudo apt install -y nodejs npm   # or use nvm/nodesource for Node 18+
sudo npm install -g pm2

git clone https://github.com/Rezamoradifar/bip39-seed-generator-bot.git
cd bip39-seed-generator-bot
npm install
cp .env.example .env
nano .env   # set BOT_TOKEN=... (paste the token from @BotFather)

npm run build
pm2 start dist/index.js --name bip39-bot
pm2 save
pm2 startup   # follow the printed command to enable auto-start on server reboot
```

Useful pm2 commands: `pm2 logs bip39-bot`, `pm2 restart bip39-bot`, `pm2 status`.

**Option B — Docker (recommended for reproducibility)**

```bash
docker run -d \
  --name bip39-bot \
  --restart unless-stopped \
  --read-only \
  --memory 256m \
  --cpus 0.5 \
  --env-file .env \
  bip39-seed-generator-bot
```

`--read-only` is safe here because the bot never writes to disk. `--memory`/`--cpus` cap resource usage.

**Option C — systemd**

```ini
# /etc/systemd/system/bip39-bot.service
[Unit]
Description=BIP-39 Seed Generator Telegram Bot
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=botuser
WorkingDirectory=/opt/bip39-seed-generator-bot
EnvironmentFile=/opt/bip39-seed-generator-bot/.env
ExecStart=/usr/bin/node dist/index.js
Restart=on-failure
RestartSec=5
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now bip39-bot
sudo systemctl status bip39-bot
```

### 3. Secrets management

- Never commit `.env` or the raw bot token to git.
- Prefer a secrets manager (Docker/Kubernetes secrets, AWS Secrets Manager, HashiCorp Vault, systemd `EnvironmentFile` with restrictive permissions `chmod 600`) over plain `.env` files in production.
- Rotate the bot token via @BotFather (`/revoke`) if you ever suspect it has leaked.

### 4. Logging & monitoring

- The bot only logs operational events (startup, shutdown, generic error messages) — never user data or seed phrases. Keep it that way if you extend the code: never `console.log` a mnemonic, entropy buffer, or full update object.
- Ship stdout/stderr to your log aggregator of choice (Docker logging driver, journald, etc.) — since seeds are never logged, this is safe by construction.
- Add uptime monitoring (e.g. a simple `getMe` health check cron, or process-level checks via systemd/Docker `--restart`).

### 5. Hardening checklist

- [ ] `BOT_TOKEN` stored only as an environment variable / secret, never in code or logs
- [ ] Container/service runs as a non-root user
- [ ] `AUTO_DELETE_SECONDS` left enabled so seed messages don't linger in chat history
- [ ] Bot only tested/used in private chats (group generation is refused by design)
- [ ] Dependencies kept up to date (`npm audit`, Dependabot, or similar)
- [ ] Source code reviewed before deploying to a bot that real users will trust

## Disclaimer

This software is provided "as is", without warranty of any kind. You are responsible for reviewing the code and for how you operate this bot. Never use a seed phrase generated by any online service — including this one — to store meaningful funds unless you fully trust the environment it ran in.

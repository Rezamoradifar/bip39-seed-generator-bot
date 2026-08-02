import 'dotenv/config';

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value || value.trim().length === 0) {
    throw new Error(
      `Missing required environment variable "${name}". ` +
        'Set it in your .env file (see .env.example) or in your deployment environment.',
    );
  }
  return value;
}

function optionalIntEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

export const config = {
  /** Telegram bot token issued by @BotFather. Never log or expose this value. */
  botToken: requireEnv('BOT_TOKEN'),
  /** Seconds after which a generated seed message is auto-deleted from the chat. 0 disables auto-delete. */
  autoDeleteSeconds: optionalIntEnv('AUTO_DELETE_SECONDS', 60),
} as const;

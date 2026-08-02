import type { SeedLength } from './seed';

export const startText = `👋 *Welcome to the BIP\\-39 Seed Generator Bot*

This bot generates cryptographically secure BIP\\-39 mnemonic seed phrases entirely offline, inside this bot's own process\\. Nothing generated here is ever logged, stored, or sent to any external server\\.

Choose a seed length below, or use a command:
/12 — generate a 12\\-word seed
/18 — generate an 18\\-word seed
/24 — generate a 24\\-word seed
/help — security info \\& usage

⚠️ Anyone who sees your seed phrase can steal everything in the wallet it controls\\. Only use this bot in a private chat, on a device you trust\\.`;

export const helpText = `*BIP\\-39 Seed Generator Bot — Help*

*Commands*
/start — show the welcome menu
/12 — generate a 12\\-word seed phrase \\(128\\-bit entropy\\)
/18 — generate an 18\\-word seed phrase \\(192\\-bit entropy\\)
/24 — generate a 24\\-word seed phrase \\(256\\-bit entropy\\)
/help — show this message

*How it works*
• Entropy is generated with Node\\.js's \`crypto\\.randomBytes\`, a cryptographically secure random number generator\\.
• The entropy is converted into a mnemonic using the official \`bip39\` npm library\\.
• The seed phrase never leaves this bot's process — it is not logged, not written to disk, and not sent anywhere else\\.
• Seed phrases are only generated in private chats and the message auto\\-deletes after a short delay\\.

⚠️ *SECURITY WARNING*
Anyone who has your seed phrase has *full, irreversible control* over any wallet derived from it\\.
• Never share your seed phrase with anyone, including people claiming to be "support"\\.
• Never type it into a website, app, or bot you have not personally verified\\.
• Write it down offline \\(paper or metal backup\\)\\. Avoid screenshots, cloud notes, or chat apps\\.
• Prefer generating seeds for real funds on an offline / air\\-gapped device\\.
• Review this bot's source code yourself before trusting it with anything of value\\.`;

export const groupChatWarning =
  '🚫 For your security, seed phrases can only be generated in a *private chat* with this bot — not in groups, supergroups, or channels.\n\nOpen a direct chat with the bot and try again.';

/**
 * Standalone message containing ONLY the seed phrase in a code block.
 * Kept free of any other text so the tap-and-hold-to-copy target on
 * Telegram is unambiguous — surrounding text in the same bubble was
 * making it hard to tell what to press to copy.
 */
export function seedCodeBlockMessage(length: SeedLength, mnemonic: string): string {
  return [`✅ *${length}\\-word BIP\\-39 seed phrase*`, '👇 Tap and hold the box below, then choose *Copy*\\.', '```', mnemonic, '```'].join('\n');
}

export function seedInfoMessage(autoDeleteSeconds: number): string {
  const deleteNotice =
    autoDeleteSeconds > 0
      ? `⏱ Both messages above will self\\-destruct in *${autoDeleteSeconds}s* — record the phrase somewhere safe *right now*\\.`
      : '⏱ Auto\\-delete is disabled — delete both messages above yourself once you have recorded the phrase\\.';

  return [
    '⚠️ *SECURITY WARNING*',
    'Anyone with this phrase has *full control* of any wallet derived from it\\. Never share it, never type it into a website or another bot, and never store it digitally in plain text\\.',
    '',
    deleteNotice,
  ].join('\n');
}

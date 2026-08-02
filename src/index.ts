import { Context, Markup, Telegraf } from 'telegraf';
import { config } from './config';
import { groupChatWarning, helpText, seedCodeBlockMessage, seedInfoMessage, startText } from './messages';
import { generateSeedPhrase, SeedLength } from './seed';

const bot = new Telegraf(config.botToken);

function isPrivateChat(ctx: Context): boolean {
  return ctx.chat?.type === 'private';
}

async function handleGenerate(ctx: Context, length: SeedLength): Promise<void> {
  if (!isPrivateChat(ctx)) {
    await ctx.reply(groupChatWarning, { parse_mode: 'Markdown' });
    return;
  }

  // Generated fresh for this request only; held in memory just long enough
  // to send once, then eligible for garbage collection. Never logged.
  const mnemonic = generateSeedPhrase(length);

  // Sent as two messages on purpose: the code block stays alone in its own
  // bubble so the tap-and-hold-to-copy target isn't surrounded by other text.
  const seedMsg = await ctx.reply(seedCodeBlockMessage(length, mnemonic), {
    parse_mode: 'MarkdownV2',
  });
  const infoMsg = await ctx.reply(seedInfoMessage(config.autoDeleteSeconds), {
    parse_mode: 'MarkdownV2',
  });

  if (config.autoDeleteSeconds > 0) {
    setTimeout(() => {
      ctx.telegram.deleteMessage(seedMsg.chat.id, seedMsg.message_id).catch(() => {
        // Message may already be gone, or the bot may lack delete rights — safe to ignore.
      });
      ctx.telegram.deleteMessage(infoMsg.chat.id, infoMsg.message_id).catch(() => {
        // Same as above.
      });
    }, config.autoDeleteSeconds * 1000);
  }
}

bot.start(async (ctx) => {
  await ctx.reply(startText, {
    parse_mode: 'MarkdownV2',
    ...Markup.inlineKeyboard([
      [Markup.button.callback('🔑 Generate 12-word seed', 'gen_12')],
      [Markup.button.callback('🔑 Generate 18-word seed', 'gen_18')],
      [Markup.button.callback('🔑 Generate 24-word seed', 'gen_24')],
    ]),
  });
});

bot.help(async (ctx) => {
  await ctx.reply(helpText, { parse_mode: 'MarkdownV2' });
});

bot.command('12', (ctx) => handleGenerate(ctx, 12));
bot.command('18', (ctx) => handleGenerate(ctx, 18));
bot.command('24', (ctx) => handleGenerate(ctx, 24));

bot.action('gen_12', async (ctx) => {
  await ctx.answerCbQuery();
  await handleGenerate(ctx, 12);
});
bot.action('gen_18', async (ctx) => {
  await ctx.answerCbQuery();
  await handleGenerate(ctx, 18);
});
bot.action('gen_24', async (ctx) => {
  await ctx.answerCbQuery();
  await handleGenerate(ctx, 24);
});

// Deliberately generic: never include update contents (which could touch
// user-controlled text) in a way that risks echoing sensitive data back out.
bot.catch((err, ctx) => {
  console.error(`Unhandled error while processing "${ctx.updateType}" update:`, err instanceof Error ? err.message : err);
});

bot
  .launch()
  .then(() => console.log('Bot started successfully (long polling).'))
  .catch((err) => {
    console.error('Failed to start bot:', err instanceof Error ? err.message : err);
    process.exit(1);
  });

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));

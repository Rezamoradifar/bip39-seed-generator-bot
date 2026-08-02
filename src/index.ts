import { Context, Markup, Telegraf } from 'telegraf';
import { config } from './config';
import { groupChatWarning, helpText, seedMessage, startText } from './messages';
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

  const sent = await ctx.reply(seedMessage(length, mnemonic, config.autoDeleteSeconds), {
    parse_mode: 'MarkdownV2',
  });

  if (config.autoDeleteSeconds > 0) {
    setTimeout(() => {
      ctx.telegram.deleteMessage(sent.chat.id, sent.message_id).catch(() => {
        // Message may already be gone, or the bot may lack delete rights — safe to ignore.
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

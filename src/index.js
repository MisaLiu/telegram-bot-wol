import 'dotenv/config';
import { Telegraf } from 'telegraf';
import { code } from 'telegraf/format';
import { HttpsProxyAgent } from 'https-proxy-agent';
import wol from 'wol';

if (!process.env.TARGET_MAC_ADDR) throw new Error('Target Mac address not set!');
if (!process.env.TG_BOT_TOKEN) throw new Error('Telegram bot token not set!');

const WakeOptions = {};

if (!!process.env.TARGET_BROADCAST_ADDR) {
  WakeOptions['address'] = process.env.TARGET_BROADCAST_ADDR;
}

const BotOptions = {
  webhookReply: false,
};

if (!!process.env.TG_BOT_API) {
  BotOptions['apiRoot'] = process.env.TG_BOT_API;
}

if (!!process.env.TG_BOT_PROXY) {
  const agent = new HttpsProxyAgent(process.env.TG_BOT_PROXY, {
    keepAlive: true,
    keepAliveMsecs: 10000,
  });

  BotOptions['agent'] = agent;
  BotOptions['attachmentAgent'] = agent;
}

const bot = new Telegraf(process.env.TG_BOT_TOKEN, {
  telegram: BotOptions,
});

bot.use((ctx, next) => {
  if (!process.env.TG_BOT_TARGET) return next();

  const targetIdInt = parseInt(process.env.TG_BOT_TARGET);
  if (!isNaN(targetIdInt)) {
    if (ctx.from.id === targetIdInt) return next();
  }

  try {
    const targetArrStr = JSON.parse(process.env.TG_BOT_TARGET);
    const targetArr = targetArrStr.map((e) => parseInt(e)).filter((e) => !isNaN(e));
    if (targetArr.findIndex(e => e === ctx.from.id) !== -1) return next();
  } catch {}
});

bot.command('start', (ctx) => {
  ctx.reply('Hello world!');
});

bot.command('wol', (ctx) => {
  wol.wake(process.env.TARGET_MAC_ADDR, WakeOptions, (err) => {
    if (err) {
      return ctx.reply(code(err));
    }

    ctx.reply('Successfully sent WoL packages');
  });
});

bot.launch(() => {
  console.log('Service started');
});

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));

import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Telegraf } from 'telegraf';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AlertLog, AlertLogDocument, AlertStatus, AlertType } from '../alerts/alert-log.schema';
import { UsersService } from '../users/users.service';

@Injectable()
export class TelegramService implements OnModuleInit {
  private readonly logger = new Logger(TelegramService.name);
  private bot: Telegraf;

  constructor(
    @InjectModel(AlertLog.name)
    private readonly alertLogModel: Model<AlertLogDocument>,
    private readonly usersService: UsersService,
  ) {}

  onModuleInit() {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    if (!token || token === 'your-telegram-bot-token') {
      this.logger.warn('Telegram bot token not configured — bot disabled');
      return;
    }

    this.bot = new Telegraf(token);
    this.registerCommands();

    this.bot.launch().catch((err) => {
      this.logger.error('Failed to launch Telegram bot', err.message);
    });

    process.once('SIGINT', () => this.bot.stop('SIGINT'));
    process.once('SIGTERM', () => this.bot.stop('SIGTERM'));
    this.logger.log('Telegram bot started');
  }

  private registerCommands() {
    this.bot.start(async (ctx) => {
      const chatId = ctx.chat.id.toString();
      const username = ctx.from.username;

      await ctx.reply(
        `👋 Welcome to WeatherGuard!\n\nYour Chat ID is: \`${chatId}\`\n\nCopy this ID and paste it in the WeatherGuard web app to link your Telegram account and receive weather alerts.`,
        { parse_mode: 'Markdown' },
      );

      this.logger.log(`New bot user: chatId=${chatId}, username=${username}`);
    });

    this.bot.command('status', async (ctx) => {
      const chatId = ctx.chat.id.toString();
      const users = await this.usersService.getApprovedUsersWithTelegram();
      const linked = users.find((u) => u.telegramChatId === chatId);

      if (linked) {
        await ctx.reply(
          `✅ Your account (${linked.name}) is approved and active.\n🌤️ You will receive weather alerts automatically.`,
        );
      } else {
        await ctx.reply(
          `⏳ Your Telegram is not linked to an approved WeatherGuard account.\n\nVisit the web app to link your account.`,
        );
      }
    });

    this.bot.command('help', async (ctx) => {
      await ctx.reply(
        `🌦️ *WeatherGuard Bot Help*\n\n/start - Get your Chat ID\n/status - Check your account status\n/help - Show this help\n\nYou'll receive automatic weather alerts once your account is approved.`,
        { parse_mode: 'Markdown' },
      );
    });
  }

  async sendMessage(chatId: string, message: string): Promise<boolean> {
    if (!this.bot) {
      this.logger.warn(`Bot not initialized, skipping message to ${chatId}`);
      return false;
    }

    try {
      await this.bot.telegram.sendMessage(chatId, message, {
        parse_mode: 'Markdown',
      });
      return true;
    } catch (err: any) {
      this.logger.error(`Failed to send message to ${chatId}: ${err?.message}`);
      return false;
    }
  }

  async sendApprovalNotification(
    userId: string,
    chatId: string,
    userName: string,
  ): Promise<void> {
    const message =
      `🎉 *Congratulations, ${userName}!*\n\n` +
      `Your WeatherGuard account has been *approved* by an admin.\n\n` +
      `You will now receive automated weather alerts. ` +
      `Stay safe and prepared! 🌤️`;

    const success = await this.sendMessage(chatId, message);

    await this.alertLogModel.create({
      userId: new Types.ObjectId(userId),
      type: AlertType.APPROVAL,
      message,
      status: success ? AlertStatus.SENT : AlertStatus.FAILED,
      sentAt: success ? new Date() : undefined,
    });
  }

  async sendWeatherAlert(
    userId: string,
    chatId: string,
    weatherData: {
      location: string;
      condition: string;
      temp: number;
      humidity: number;
      wind: number;
      description: string;
      icon: string;
      alert?: string;
    },
  ): Promise<void> {
    const { location, condition, temp, humidity, wind, description, icon, alert } =
      weatherData;

    let message =
      `${icon} *Weather Alert — ${location}*\n\n` +
      `🌡️ Temperature: ${temp}°C\n` +
      `☁️ Condition: ${condition}\n` +
      `💧 Humidity: ${humidity}%\n` +
      `🌬️ Wind: ${wind} km/h\n` +
      `📝 ${description}`;

    if (alert) {
      message += `\n\n⚠️ *Severe Alert:* ${alert}`;
    }

    message += `\n\n_WeatherGuard • ${new Date().toLocaleString()}_`;

    const success = await this.sendMessage(chatId, message);

    await this.alertLogModel.create({
      userId: new Types.ObjectId(userId),
      type: alert ? AlertType.SEVERE : AlertType.WEATHER,
      message,
      status: success ? AlertStatus.SENT : AlertStatus.FAILED,
      sentAt: success ? new Date() : undefined,
      weatherData,
    });
  }

  async getAlertHistory(userId: string, limit = 20): Promise<AlertLogDocument[]> {
    return this.alertLogModel
      .find({ userId: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .limit(limit);
  }

  async getRecentAlerts(limit = 50): Promise<AlertLogDocument[]> {
    return this.alertLogModel
      .find()
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .limit(limit);
  }
}

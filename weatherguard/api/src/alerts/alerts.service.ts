import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AlertLog, AlertLogDocument, AlertStatus } from './alert-log.schema';
import { UsersService } from '../users/users.service';
import { TelegramService } from '../telegram/telegram.service';
import { WeatherService } from '../weather/weather.service';

@Injectable()
export class AlertsService {
  private readonly logger = new Logger(AlertsService.name);

  constructor(
    @InjectModel(AlertLog.name)
    private readonly alertLogModel: Model<AlertLogDocument>,
    private readonly usersService: UsersService,
    private readonly telegramService: TelegramService,
    private readonly weatherService: WeatherService,
  ) {}

  /**
   * Scheduled job: Runs every 6 hours, 8am and 6pm.
   * Only approved users with a linked Telegram and a set location receive alerts.
   */
  @Cron('0 8,14,20 * * *', { name: 'weather-alerts' })
  async dispatchScheduledAlerts(): Promise<void> {
    this.logger.log('🕐 Running scheduled weather alert dispatch…');

    const recipients = await this.usersService.getApprovedUsersWithTelegram();

    if (recipients.length === 0) {
      this.logger.log('No eligible recipients found');
      return;
    }

    this.logger.log(`Dispatching alerts to ${recipients.length} users`);

    const results = await Promise.allSettled(
      recipients.map((user) => this.sendAlertToUser(user)),
    );

    const sent = results.filter((r) => r.status === 'fulfilled').length;
    const failed = results.filter((r) => r.status === 'rejected').length;

    this.logger.log(`Alert dispatch complete: ${sent} sent, ${failed} failed`);
  }

  async sendAlertToUser(user: any): Promise<void> {
    const location = user.location || 'New Delhi';
    const weather = await this.weatherService.getWeather(location);

    await this.telegramService.sendWeatherAlert(
      user._id.toString(),
      user.telegramChatId,
      weather,
    );
  }

  async triggerManualAlert(userId?: string): Promise<{
    sent: number;
    failed: number;
  }> {
    let recipients: any[];

    if (userId) {
      const user = await this.usersService.findById(userId);
      recipients = user.telegramChatId ? [user] : [];
    } else {
      recipients = await this.usersService.getApprovedUsersWithTelegram();
    }

    const results = await Promise.allSettled(
      recipients.map((user) => this.sendAlertToUser(user)),
    );

    return {
      sent: results.filter((r) => r.status === 'fulfilled').length,
      failed: results.filter((r) => r.status === 'rejected').length,
    };
  }

  async getStats(): Promise<{
    totalSent: number;
    totalFailed: number;
    last24h: number;
  }> {
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const [totalSent, totalFailed, last24h] = await Promise.all([
      this.alertLogModel.countDocuments({ status: AlertStatus.SENT }),
      this.alertLogModel.countDocuments({ status: AlertStatus.FAILED }),
      this.alertLogModel.countDocuments({ createdAt: { $gte: yesterday } }),
    ]);
    return { totalSent, totalFailed, last24h };
  }
}

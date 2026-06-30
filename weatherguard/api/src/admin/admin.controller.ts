import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  UseGuards,
  Req,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard, AdminGuard } from '../common/guards/auth.guard';
import { UsersService } from '../users/users.service';
import { TelegramService } from '../telegram/telegram.service';
import { AlertsService } from '../alerts/alerts.service';
import { UserDocument } from '../users/user.schema';

@Controller('admin')
@UseGuards(JwtAuthGuard, AdminGuard)
export class AdminController {
  constructor(
    private readonly usersService: UsersService,
    private readonly telegramService: TelegramService,
    private readonly alertsService: AlertsService,
  ) {}

  @Get('dashboard')
  async getDashboard() {
    const [stats, alertStats, recentAlerts] = await Promise.all([
      this.usersService.getDashboardStats(),
      this.alertsService.getStats(),
      this.telegramService.getRecentAlerts(10),
    ]);

    return { stats, alertStats, recentAlerts };
  }

  @Get('users')
  async getAllUsers() {
    return this.usersService.getAllUsers();
  }

  @Get('users/pending')
  async getPendingUsers() {
    return this.usersService.getPendingUsers();
  }

  @Get('users/approved')
  async getApprovedUsers() {
    return this.usersService.getApprovedUsers();
  }

  @Post('users/:id/approve')
  @HttpCode(HttpStatus.OK)
  async approveUser(@Param('id') id: string, @Req() req: Request) {
    const admin = req.user as UserDocument;
    const user = await this.usersService.approveUser(id, admin._id.toString());

    // Notify on Telegram if linked
    if (user.telegramChatId) {
      await this.telegramService.sendApprovalNotification(
        user._id.toString(),
        user.telegramChatId,
        user.name,
      );
    }

    return {
      message: `User ${user.name} approved`,
      user,
      telegramNotified: !!user.telegramChatId,
    };
  }

  @Post('users/:id/reject')
  @HttpCode(HttpStatus.OK)
  async rejectUser(@Param('id') id: string) {
    const user = await this.usersService.rejectUser(id);
    return { message: `User ${user.name} rejected`, user };
  }

  @Post('alerts/trigger')
  @HttpCode(HttpStatus.OK)
  async triggerAlert(@Body() body: { userId?: string }) {
    const result = await this.alertsService.triggerManualAlert(body.userId);
    return { message: 'Alert dispatched', ...result };
  }

  @Get('alerts/recent')
  async getRecentAlerts() {
    return this.telegramService.getRecentAlerts(50);
  }
}

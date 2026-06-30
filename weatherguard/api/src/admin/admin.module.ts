import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { UsersModule } from '../users/users.module';
import { TelegramModule } from '../telegram/telegram.module';
import { AlertsModule } from '../alerts/alerts.module';

@Module({
  imports: [UsersModule, TelegramModule, AlertsModule],
  controllers: [AdminController],
})
export class AdminModule {}

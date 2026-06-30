import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AlertLog, AlertLogSchema } from './alert-log.schema';
import { AlertsService } from './alerts.service';
import { UsersModule } from '../users/users.module';
import { TelegramModule } from '../telegram/telegram.module';
import { WeatherModule } from '../weather/weather.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: AlertLog.name, schema: AlertLogSchema },
    ]),
    UsersModule,
    TelegramModule,
    WeatherModule,
  ],
  providers: [AlertsService],
  exports: [AlertsService],
})
export class AlertsModule {}

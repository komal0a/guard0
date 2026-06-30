import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { WeatherService } from './weather.service';
import { JwtAuthGuard } from '../common/guards/auth.guard';

@Controller('weather')
@UseGuards(JwtAuthGuard)
export class WeatherController {
  constructor(private readonly weatherService: WeatherService) {}

  @Get('current')
  getCurrent(@Query('location') location = 'New Delhi') {
    return this.weatherService.getWeather(location);
  }

  @Get('forecast')
  getForecast(@Query('location') location = 'New Delhi') {
    return this.weatherService.getForecast(location);
  }
}

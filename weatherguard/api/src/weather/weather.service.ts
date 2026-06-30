import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';

export interface WeatherData {
  location: string;
  condition: string;
  temp: number;
  feelsLike: number;
  humidity: number;
  wind: number;
  description: string;
  icon: string;
  alert?: string;
  visibility: number;
  pressure: number;
}

// Emoji icon map for OpenWeatherMap icon codes
const WEATHER_ICONS: Record<string, string> = {
  '01d': '☀️', '01n': '🌙',
  '02d': '⛅', '02n': '🌤️',
  '03d': '☁️', '03n': '☁️',
  '04d': '☁️', '04n': '☁️',
  '09d': '🌧️', '09n': '🌧️',
  '10d': '🌦️', '10n': '🌧️',
  '11d': '⛈️', '11n': '⛈️',
  '13d': '❄️', '13n': '❄️',
  '50d': '🌫️', '50n': '🌫️',
};

@Injectable()
export class WeatherService {
  private readonly logger = new Logger(WeatherService.name);
  private readonly apiKey = process.env.OPENWEATHER_API_KEY;
  private readonly baseUrl = 'https://api.openweathermap.org/data/2.5';

  async getWeather(location: string): Promise<WeatherData> {
    if (!this.apiKey || this.apiKey === 'your-openweather-key') {
      return this.getMockWeather(location);
    }

    try {
      const res = await axios.get(`${this.baseUrl}/weather`, {
        params: {
          q: location,
          appid: this.apiKey,
          units: 'metric',
        },
      });

      const d = res.data;
      return {
        location: `${d.name}, ${d.sys.country}`,
        condition: d.weather[0].main,
        temp: Math.round(d.main.temp),
        feelsLike: Math.round(d.main.feels_like),
        humidity: d.main.humidity,
        wind: Math.round(d.wind.speed * 3.6), // m/s -> km/h
        description: d.weather[0].description,
        icon: WEATHER_ICONS[d.weather[0].icon] || '🌡️',
        visibility: Math.round((d.visibility || 10000) / 1000),
        pressure: d.main.pressure,
        alert: this.detectSevereConditions(d),
      };
    } catch (err) {
      this.logger.warn(`Weather fetch failed for "${location}", using mock`);
      return this.getMockWeather(location);
    }
  }

  private detectSevereConditions(data: any): string | undefined {
    const { weather, wind, main } = data;
    const id = weather[0].id;

    if (id >= 200 && id < 300) return 'Thunderstorm warning — seek shelter';
    if (id >= 600 && id < 700) return 'Heavy snow — travel disruption likely';
    if (wind.speed > 20) return `High wind warning — ${Math.round(wind.speed * 3.6)} km/h`;
    if (main.temp > 40) return 'Extreme heat warning — stay hydrated';
    if (main.temp < -10) return 'Extreme cold warning — limit outdoor exposure';
    return undefined;
  }

  getMockWeather(location = 'Demo City'): WeatherData {
    const conditions = [
      { condition: 'Clear', icon: '☀️', temp: 28, description: 'clear sky' },
      { condition: 'Clouds', icon: '⛅', temp: 22, description: 'partly cloudy' },
      { condition: 'Rain', icon: '🌦️', temp: 18, description: 'light rain' },
      { condition: 'Thunderstorm', icon: '⛈️', temp: 16, description: 'thunderstorm', alert: 'Thunderstorm warning — seek shelter' },
    ];
    const pick = conditions[Math.floor(Math.random() * conditions.length)];
    return {
      location,
      ...pick,
      feelsLike: pick.temp - 2,
      humidity: Math.floor(Math.random() * 40) + 40,
      wind: Math.floor(Math.random() * 30) + 5,
      visibility: 10,
      pressure: 1013,
    };
  }

  async getForecast(location: string): Promise<any[]> {
    if (!this.apiKey || this.apiKey === 'your-openweather-key') {
      return this.getMockForecast(location);
    }

    try {
      const res = await axios.get(`${this.baseUrl}/forecast`, {
        params: { q: location, appid: this.apiKey, units: 'metric', cnt: 5 },
      });
      return res.data.list.map((item: any) => ({
        time: item.dt_txt,
        temp: Math.round(item.main.temp),
        condition: item.weather[0].main,
        icon: WEATHER_ICONS[item.weather[0].icon] || '🌡️',
        humidity: item.main.humidity,
      }));
    } catch {
      return this.getMockForecast(location);
    }
  }

  private getMockForecast(location: string): any[] {
    return Array.from({ length: 5 }, (_, i) => ({
      time: new Date(Date.now() + i * 3 * 3600000).toISOString(),
      temp: Math.round(20 + Math.random() * 10),
      condition: ['Clear', 'Clouds', 'Rain'][Math.floor(Math.random() * 3)],
      icon: ['☀️', '⛅', '🌧️'][Math.floor(Math.random() * 3)],
      humidity: Math.floor(Math.random() * 40) + 40,
    }));
  }
}

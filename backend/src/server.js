import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { weatherInfo } from './weatherCodes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

app.use(helmet());
app.use(cors({ origin: CLIENT_URL }));
app.use(express.json());
app.use(morgan('dev'));

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

function getDateLabel(isoDate) {
  return new Intl.DateTimeFormat('en', {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  }).format(new Date(`${isoDate}T00:00:00`));
}

function getTimeLabel(isoDateTime, timezone) {
  return new Intl.DateTimeFormat('en', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: timezone || 'UTC'
  }).format(new Date(isoDateTime));
}

function formatLocation(place) {
  const parts = [place.name, place.admin1, place.country].filter(Boolean);
  return [...new Set(parts)].join(', ');
}

async function fetchJson(url) {
  const response = await fetch(url);
  const data = await response.json();

  if (!response.ok || data.error) {
    throw new Error(data.reason || `Request failed with status ${response.status}`);
  }

  return data;
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'Weather Forecast Pro API' });
});

app.get('/api/weather', async (req, res) => {
  try {
    const city = String(req.query.city || '').trim();

    if (city.length < 2) {
      return res.status(400).json({ message: 'Please enter a valid city name.' });
    }

    const geoParams = new URLSearchParams({
      name: city,
      count: '5',
      language: 'en',
      format: 'json'
    });

    const geoData = await fetchJson(`${GEOCODING_URL}?${geoParams.toString()}`);
    const place = geoData.results?.[0];

    if (!place) {
      return res.status(404).json({ message: `No matching location found for "${city}".` });
    }

    const forecastParams = new URLSearchParams({
      latitude: String(place.latitude),
      longitude: String(place.longitude),
      timezone: 'auto',
      forecast_days: '7',
      current: [
        'temperature_2m',
        'relative_humidity_2m',
        'apparent_temperature',
        'is_day',
        'precipitation',
        'rain',
        'weather_code',
        'cloud_cover',
        'pressure_msl',
        'surface_pressure',
        'wind_speed_10m',
        'wind_direction_10m',
        'wind_gusts_10m'
      ].join(','),
      hourly: [
        'temperature_2m',
        'relative_humidity_2m',
        'apparent_temperature',
        'precipitation_probability',
        'weather_code',
        'wind_speed_10m'
      ].join(','),
      daily: [
        'weather_code',
        'temperature_2m_max',
        'temperature_2m_min',
        'apparent_temperature_max',
        'apparent_temperature_min',
        'sunrise',
        'sunset',
        'uv_index_max',
        'precipitation_sum',
        'precipitation_probability_max',
        'wind_speed_10m_max'
      ].join(',')
    });

    const forecast = await fetchJson(`${FORECAST_URL}?${forecastParams.toString()}`);
    const timezone = forecast.timezone;
    const currentInfo = weatherInfo(forecast.current.weather_code);

    const now = new Date(forecast.current.time);
    const hourly = forecast.hourly.time
      .map((time, index) => ({
        time,
        label: getTimeLabel(time, timezone),
        temperature: Math.round(forecast.hourly.temperature_2m[index]),
        feelsLike: Math.round(forecast.hourly.apparent_temperature[index]),
        humidity: forecast.hourly.relative_humidity_2m[index],
        precipitationProbability: forecast.hourly.precipitation_probability[index],
        windSpeed: Math.round(forecast.hourly.wind_speed_10m[index]),
        code: forecast.hourly.weather_code[index],
        ...weatherInfo(forecast.hourly.weather_code[index])
      }))
      .filter(item => new Date(item.time) >= now)
      .slice(0, 24);

    const daily = forecast.daily.time.map((date, index) => ({
      date,
      dayName: index === 0 ? 'Today' : getDateLabel(date),
      code: forecast.daily.weather_code[index],
      condition: weatherInfo(forecast.daily.weather_code[index]).label,
      icon: weatherInfo(forecast.daily.weather_code[index]).icon,
      max: Math.round(forecast.daily.temperature_2m_max[index]),
      min: Math.round(forecast.daily.temperature_2m_min[index]),
      feelsMax: Math.round(forecast.daily.apparent_temperature_max[index]),
      feelsMin: Math.round(forecast.daily.apparent_temperature_min[index]),
      sunrise: getTimeLabel(forecast.daily.sunrise[index], timezone),
      sunset: getTimeLabel(forecast.daily.sunset[index], timezone),
      uvIndex: Math.round(forecast.daily.uv_index_max[index]),
      precipitationSum: forecast.daily.precipitation_sum[index],
      precipitationProbability: forecast.daily.precipitation_probability_max[index],
      windSpeed: Math.round(forecast.daily.wind_speed_10m_max[index])
    }));

    res.json({
      location: {
        name: formatLocation(place),
        city: place.name,
        country: place.country,
        admin1: place.admin1,
        latitude: place.latitude,
        longitude: place.longitude,
        timezone
      },
      units: {
        temperature: forecast.current_units.temperature_2m,
        windSpeed: forecast.current_units.wind_speed_10m,
        precipitation: forecast.current_units.precipitation,
        pressure: forecast.current_units.pressure_msl
      },
      current: {
        time: forecast.current.time,
        temperature: Math.round(forecast.current.temperature_2m),
        feelsLike: Math.round(forecast.current.apparent_temperature),
        humidity: forecast.current.relative_humidity_2m,
        precipitation: forecast.current.precipitation,
        rain: forecast.current.rain,
        cloudCover: forecast.current.cloud_cover,
        pressure: Math.round(forecast.current.pressure_msl),
        surfacePressure: Math.round(forecast.current.surface_pressure),
        windSpeed: Math.round(forecast.current.wind_speed_10m),
        windDirection: forecast.current.wind_direction_10m,
        windGusts: Math.round(forecast.current.wind_gusts_10m),
        isDay: Boolean(forecast.current.is_day),
        code: forecast.current.weather_code,
        ...currentInfo
      },
      hourly,
      daily,
      source: 'Open-Meteo Forecast and Geocoding APIs'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message || 'Unable to fetch weather data right now.' });
  }
});

app.listen(PORT, () => {
  console.log(`Weather Forecast Pro API running on http://localhost:${PORT}`);
});

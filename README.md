# Weather Forecast Pro

A professional fullstack weather forecasting web app built with:

- React + Vite frontend
- Node.js + Express backend
- Open-Meteo Forecast API
- Open-Meteo Geocoding API
- No API key required for non-commercial use

## Features

- Search weather by city name
- Current temperature, wind, humidity, pressure, visibility and condition
- Hourly forecast cards
- 7-day forecast
- Professional glassmorphism UI
- Responsive design
- Backend API proxy to keep frontend clean and avoid API logic duplication

## Run locally

```bash
npm run install:all
npm run dev
```

Frontend: http://localhost:5173
Backend: http://localhost:5000

## API routes

```bash
GET /api/weather?city=Delhi
GET /api/health
```

## Notes

Open-Meteo is free for non-commercial usage. For commercial or high-volume use, check Open-Meteo licensing and pricing.

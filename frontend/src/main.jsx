import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  CloudSun,
  Droplets,
  Gauge,
  MapPin,
  Navigation,
  Search,
  Sunrise,
  Sunset,
  Thermometer,
  Umbrella,
  Wind
} from 'lucide-react';
import './styles.css';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';
const DEFAULT_CITY = 'Delhi';

function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <div className="stat-card">
      <div className="stat-icon"><Icon size={21} /></div>
      <div>
        <p>{label}</p>
        <strong>{value}</strong>
        {hint && <span>{hint}</span>}
      </div>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="skeleton-wrap">
      <div className="skeleton hero-skeleton" />
      <div className="skeleton-grid">
        {Array.from({ length: 8 }).map((_, index) => <div className="skeleton" key={index} />)}
      </div>
    </div>
  );
}

function App() {
  const [city, setCity] = useState(DEFAULT_CITY);
  const [query, setQuery] = useState(DEFAULT_CITY);
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const currentDate = useMemo(() => new Intl.DateTimeFormat('en', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  }).format(new Date()), []);

  async function loadWeather(cityName) {
    const cleanCity = cityName.trim();
    if (cleanCity.length < 2) {
      setError('Please enter a valid city name.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${API_BASE_URL}/api/weather?city=${encodeURIComponent(cleanCity)}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Weather data could not be loaded.');
      }

      setWeather(data);
      setCity(cleanCity);
    } catch (err) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadWeather(DEFAULT_CITY);
  }, []);

  function handleSubmit(event) {
    event.preventDefault();
    loadWeather(query);
  }

  return (
    <main className="app-shell">
      <div className="background-orb orb-one" />
      <div className="background-orb orb-two" />
      <section className="topbar">
        <div>
          <div className="brand">
            <CloudSun size={30} />
            <span>Weather Forecast Pro</span>
          </div>
          <p>Accurate live weather insights powered by Open-Meteo.</p>
        </div>
        <form className="search-box" onSubmit={handleSubmit}>
          <Search size={19} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search city e.g. Mumbai, London, Tokyo"
            aria-label="Search city"
          />
          <button type="submit">Search</button>
        </form>
      </section>

      {error && <div className="error-box">{error}</div>}
      {loading && <Skeleton />}

      {!loading && weather && (
        <>
          <section className="hero-card">
            <div className="hero-left">
              <div className="location-pill">
                <MapPin size={17} />
                <span>{weather.location.name}</span>
              </div>
              <p className="date-text">{currentDate}</p>
              <div className="temperature-row">
                <h1>{weather.current.temperature}°</h1>
                <div>
                  <div className="weather-icon">{weather.current.icon}</div>
                  <h2>{weather.current.label}</h2>
                  <p>Feels like {weather.current.feelsLike}°C</p>
                </div>
              </div>
              <p className="summary-text">
                Current wind is {weather.current.windSpeed} km/h with {weather.current.humidity}% humidity and {weather.current.cloudCover}% cloud cover.
              </p>
            </div>
            <div className="hero-right">
              <StatCard icon={Thermometer} label="Feels Like" value={`${weather.current.feelsLike}°C`} />
              <StatCard icon={Droplets} label="Humidity" value={`${weather.current.humidity}%`} />
              <StatCard icon={Wind} label="Wind" value={`${weather.current.windSpeed} km/h`} hint={`Gusts ${weather.current.windGusts} km/h`} />
              <StatCard icon={Gauge} label="Pressure" value={`${weather.current.pressure} hPa`} />
              <StatCard icon={Umbrella} label="Rain" value={`${weather.current.rain} mm`} />
              <StatCard icon={Navigation} label="Direction" value={`${weather.current.windDirection}°`} />
            </div>
          </section>

          <section className="content-grid">
            <div className="panel wide-panel">
              <div className="section-title">
                <h3>Next 24 Hours</h3>
                <p>Temperature, rain chance and wind trend</p>
              </div>
              <div className="hourly-scroll">
                {weather.hourly.map((hour) => (
                  <article className="hour-card" key={hour.time}>
                    <span>{hour.label}</span>
                    <div>{hour.icon}</div>
                    <strong>{hour.temperature}°</strong>
                    <small>{hour.precipitationProbability}% rain</small>
                    <small>{hour.windSpeed} km/h</small>
                  </article>
                ))}
              </div>
            </div>

            <div className="panel sun-panel">
              <div className="section-title">
                <h3>Today Details</h3>
                <p>Sun and UV conditions</p>
              </div>
              <div className="sun-row">
                <Sunrise />
                <div><span>Sunrise</span><strong>{weather.daily[0].sunrise}</strong></div>
              </div>
              <div className="sun-row">
                <Sunset />
                <div><span>Sunset</span><strong>{weather.daily[0].sunset}</strong></div>
              </div>
              <div className="uv-box">
                <span>UV Index</span>
                <strong>{weather.daily[0].uvIndex}</strong>
              </div>
            </div>
          </section>

          <section className="panel forecast-panel">
            <div className="section-title">
              <h3>7-Day Forecast</h3>
              <p>Daily high, low, rain probability and wind speed</p>
            </div>
            <div className="daily-list">
              {weather.daily.map((day) => (
                <article className="daily-row" key={day.date}>
                  <div className="day-name">
                    <span>{day.dayName}</span>
                    <small>{day.date}</small>
                  </div>
                  <div className="condition">
                    <span className="mini-icon">{day.icon}</span>
                    <strong>{day.condition}</strong>
                    <small>{day.precipitationProbability}% rain</small>
                  </div>
                  <div className="temp-range">
                    <strong>{day.max}°</strong>
                    <span>/ {day.min}°C</span>
                  </div>
                  <div className="wind-chip"><Wind size={16} /> {day.windSpeed} km/h</div>
                </article>
              ))}
            </div>
          </section>

          <footer>
            Data source: {weather.source}. Forecast accuracy depends on available weather models for the selected location.
          </footer>
        </>
      )}
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);

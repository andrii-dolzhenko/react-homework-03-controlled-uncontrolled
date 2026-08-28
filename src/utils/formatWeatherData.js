import { getWeatherDescription } from './weatherCodes'

function numberOrNull(value) {
  return Number.isFinite(value) ? Math.round(value) : null
}
function findCurrentHourIndex(hourlyTimes, currentTime) {
  const index = hourlyTimes.findIndex((time) => time >= currentTime)
  return index === -1 ? 0 : index
}

export function formatWeatherData(data) {
  const currentHourIndex = findCurrentHourIndex(data.hourly.time, data.current.time)
  const hourly = Array.from({ length: 6 }, (_, index) => {
    const sourceIndex = currentHourIndex + index * 3
    return {
      time: data.hourly.time[sourceIndex],
      temperature: numberOrNull(data.hourly.temperature_2m[sourceIndex]),
      precipitation: numberOrNull(data.hourly.precipitation_probability[sourceIndex]),
      weather: getWeatherDescription(data.hourly.weather_code[sourceIndex]),
    }
  }).filter((entry) => entry.time)

  const daily = data.daily.time.map((date, index) => ({
    date,
    weather: getWeatherDescription(data.daily.weather_code[index]),
    high: numberOrNull(data.daily.temperature_2m_max[index]),
    low: numberOrNull(data.daily.temperature_2m_min[index]),
    precipitation: numberOrNull(data.daily.precipitation_probability_max[index]),
  }))

  return {
    timezone: data.timezone,
    current: {
      time: data.current.time,
      temperature: numberOrNull(data.current.temperature_2m),
      feelsLike: numberOrNull(data.current.apparent_temperature),
      humidity: numberOrNull(data.current.relative_humidity_2m),
      precipitation: data.current.precipitation,
      pressure: numberOrNull(data.current.surface_pressure),
      windSpeed: numberOrNull(data.current.wind_speed_10m),
      windDirection: numberOrNull(data.current.wind_direction_10m),
      isDay: Boolean(data.current.is_day),
      weather: getWeatherDescription(data.current.weather_code),
      high: daily[0]?.high ?? null,
      low: daily[0]?.low ?? null,
    },
    hourly,
    daily,
  }
}

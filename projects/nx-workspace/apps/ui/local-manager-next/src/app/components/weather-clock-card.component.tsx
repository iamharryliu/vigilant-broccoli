'use client';

import { useEffect, useState } from 'react';
import {
  WEATHER_CONDITION_LABEL,
  getWeatherIcon,
  type WeatherSnapshot,
} from '@vigilant-broccoli/common-js';
import { VB_APP_URL } from '@vigilant-broccoli/infrastructure';
import { Text } from '@vigilant-broccoli/react-lib';
import { WeatherEmbedCard } from '@vigilant-broccoli/react-lib-higher-level';
import { authFetch } from '../../../libs/auth';
import { IS_DEMO } from '../../../libs/demo/demo-mode';
import { API_ENDPOINTS } from '../constants/api-endpoints';

// NEXT_PUBLIC_* must be read directly here for build-time inlining.
const WEATHER_URL =
  process.env.NEXT_PUBLIC_WEATHER_URL || VB_APP_URL.WEATHER.URL;
const DEMO_COORDINATES = 'lat=55.6&lon=13';

// The weather frame is a live app, so the demo shows the seeded snapshot.
const DemoWeatherCard = () => {
  const [weather, setWeather] = useState<WeatherSnapshot | null>(null);

  useEffect(() => {
    authFetch(`${API_ENDPOINTS.WEATHER}?${DEMO_COORDINATES}`)
      .then(response => (response.ok ? response.json() : null))
      .then(data => data && setWeather(data.weather))
      .catch(() => undefined);
  }, []);

  if (!weather) return null;
  const { current } = weather;
  return (
    <div className="flex items-center gap-4 rounded-lg border border-gray-300 p-4 dark:border-gray-700">
      <span className="text-4xl">
        {getWeatherIcon(current.condition, current.isDay)}
      </span>
      <div>
        <Text as="p" size="6" weight="bold">
          {Math.round(current.temperatureC)}°C
        </Text>
        <Text as="p" size="2" color="gray">
          Sample city · {WEATHER_CONDITION_LABEL[current.condition]}
        </Text>
      </div>
    </div>
  );
};

export const WeatherClockCard = () =>
  IS_DEMO ? <DemoWeatherCard /> : <WeatherEmbedCard weatherUrl={WEATHER_URL} />;

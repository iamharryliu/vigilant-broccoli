'use client';

import { VB_APP_URL } from '@vigilant-broccoli/infrastructure';
import { WeatherEmbedCard } from '@vigilant-broccoli/react-lib-higher-level';
import { IS_DEMO } from '../../../libs/demo/demo-mode';

// NEXT_PUBLIC_* must be read directly here for build-time inlining.
const WEATHER_URL =
  process.env.NEXT_PUBLIC_WEATHER_URL || VB_APP_URL.WEATHER.URL;

const DEMO_WEATHER_NOTICE =
  'Weather frames the live Weather app, so it is not loaded in the demo.';

export const WeatherView = () => (
  <div className="mx-auto w-full max-w-xl">
    {IS_DEMO ? (
      <p className="rounded-lg border border-gray-200 bg-white p-4 text-sm text-gray-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300">
        {DEMO_WEATHER_NOTICE}
      </p>
    ) : (
      <WeatherEmbedCard weatherUrl={WEATHER_URL} />
    )}
  </div>
);

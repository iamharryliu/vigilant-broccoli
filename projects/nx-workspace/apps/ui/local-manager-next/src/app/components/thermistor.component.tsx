import { CardContainer } from '@vigilant-broccoli/react-lib';
import { SensorChart } from './sensor-chart.component';

const ADC_MAX = 1023;
// 100kΩ NTC thermistor (B=3950) on the 5V side of a divider with a 10kΩ resistor to GND.
// A 100kΩ part read at ~108kΩ at room temperature (ADC ~87), which is how it was identified.
const SERIES_RESISTOR_OHMS = 10_000;
const NOMINAL_RESISTANCE_OHMS = 100_000;
const NOMINAL_TEMPERATURE_K = 298.15;
const BETA = 3950;
const KELVIN_OFFSET = 273.15;
const CHART_MIN_C = 0;
const CHART_MAX_C = 50;

// Beta equation; the open or shorted ADC extremes have no finite resistance.
const adcToCelsius = (adc: number) => {
  if (adc <= 0 || adc >= ADC_MAX) return undefined;
  const resistance = SERIES_RESISTOR_OHMS * (ADC_MAX / adc - 1);
  const kelvin =
    1 /
    (1 / NOMINAL_TEMPERATURE_K +
      Math.log(resistance / NOMINAL_RESISTANCE_OHMS) / BETA);
  return kelvin - KELVIN_OFFSET;
};

const formatCelsius = (value: number) => `${Math.round(value)}°C`;

export const ThermistorComponent = ({ samples }: { samples: number[] }) => {
  const celsius = samples.map(adcToCelsius);
  const latest = celsius.at(-1);

  return (
    <CardContainer title="Thermistor (A1)">
      <div className="text-base font-bold tabular-nums">
        {latest === undefined ? '—' : `${latest.toFixed(1)}°C`}
        {latest !== undefined && (
          <span className="ml-2 font-normal">
            {((latest * 9) / 5 + 32).toFixed(1)}°F
          </span>
        )}
      </div>
      <SensorChart
        samples={celsius.filter((c): c is number => c !== undefined)}
        min={CHART_MIN_C}
        max={CHART_MAX_C}
        yLabel="Temperature (°C)"
        lineClassName="text-orange-500"
        formatTick={formatCelsius}
      />
    </CardContainer>
  );
};

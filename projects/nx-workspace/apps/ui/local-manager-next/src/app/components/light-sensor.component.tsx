import { CardContainer } from '@vigilant-broccoli/react-lib';
import { SensorChart } from './sensor-chart.component';

const ADC_MAX = 1023;

export const LightSensorComponent = ({ samples }: { samples: number[] }) => {
  const latest = samples.at(-1);
  const percent =
    latest === undefined ? undefined : Math.round((latest / ADC_MAX) * 100);

  return (
    <CardContainer title="Photoresistor (A0)">
      <div className="text-base font-bold tabular-nums">
        {latest ?? '—'}
        <span className="ml-2 font-normal">
          / {ADC_MAX}
          {percent !== undefined && ` (${percent}%)`}
        </span>
      </div>
      <div className="h-3 w-full overflow-hidden rounded bg-gray-200 dark:bg-gray-700">
        <div
          className="h-full bg-yellow-400 transition-all"
          style={{ width: `${percent ?? 0}%` }}
        />
      </div>
      <SensorChart
        samples={samples}
        min={0}
        max={ADC_MAX}
        yLabel="Light level (ADC)"
        lineClassName="text-yellow-500"
      />
    </CardContainer>
  );
};

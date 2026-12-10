'use client';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
} from '@vigilant-broccoli/react-lib';
import { Plug, Unplug } from 'lucide-react';
import { SIDEBAR_ROUTE } from '../../app.const';
import { LightSensorComponent } from '../../components/light-sensor.component';
import { ThermistorComponent } from '../../components/thermistor.component';
import { useArduinoSerial } from '../../hooks/useArduinoSerial';
import { usePageTitle } from '../../use-page-title';

const CHANNEL = { LIGHT: 0, THERMISTOR: 1 };

export default function Page() {
  usePageTitle(SIDEBAR_ROUTE.HARDWARE.title);
  const { supported, connected, error, rows, connect, disconnect, clearError } =
    useArduinoSerial();

  if (!supported) {
    return (
      <p>
        Web Serial is unavailable. Use Chrome or Edge on localhost or HTTPS.
      </p>
    );
  }

  const channel = (index: number) =>
    rows.filter(row => index < row.length).map(row => row[index]);

  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <div className="flex items-center gap-4">
        <Button
          variant={connected ? 'secondary' : undefined}
          className="gap-2"
          // connect() only resolves when the read loop ends, so returning it would keep Button's async spinner on while connected.
          onClick={() => {
            void (connected ? disconnect() : connect());
          }}
        >
          {connected ? <Unplug size={16} /> : <Plug size={16} />}
          {connected ? 'Disconnect' : 'Connect Arduino'}
        </Button>
      </div>
      <LightSensorComponent samples={channel(CHANNEL.LIGHT)} />
      <ThermistorComponent samples={channel(CHANNEL.THERMISTOR)} />
      <AlertDialog
        open={Boolean(error)}
        onOpenChange={open => {
          if (!open) clearError();
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Arduino connection error</AlertDialogTitle>
            <AlertDialogDescription>{error}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction>OK</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

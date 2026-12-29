import { useCallback, useEffect, useRef, useState } from 'react';

const BAUD_RATE = 9600;
export const MAX_SAMPLES = 200;

// Web Serial is not in TypeScript's DOM lib yet.
type SerialPortLike = {
  open: (options: { baudRate: number }) => Promise<void>;
  close: () => Promise<void>;
  readable: ReadableStream<BufferSource> | null;
};
type SerialLike = { requestPort: () => Promise<SerialPortLike> };

const getSerial = () =>
  (navigator as Navigator & { serial?: SerialLike }).serial;

// One reading per line, comma-separated channel values (e.g. `512,640`).
const parseLine = (line: string) => line.trim().split(',').map(Number);

export const useArduinoSerial = () => {
  const [supported, setSupported] = useState(true);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string>();
  const [rows, setRows] = useState<number[][]>([]);
  const portRef = useRef<SerialPortLike | undefined>(undefined);
  const readerRef = useRef<ReadableStreamDefaultReader<string> | undefined>(
    undefined,
  );

  useEffect(() => {
    setSupported(Boolean(getSerial()));
  }, []);

  const disconnect = useCallback(async () => {
    // Cancelling the reader ends the read loop, which releases the stream lock before close().
    await readerRef.current?.cancel().catch(() => undefined);
    await portRef.current?.close().catch(() => undefined);
    readerRef.current = undefined;
    portRef.current = undefined;
    setConnected(false);
  }, []);

  useEffect(() => {
    return () => {
      void disconnect();
    };
  }, [disconnect]);

  const connect = async () => {
    setError(undefined);
    try {
      const port = await getSerial()!.requestPort();
      await port.open({ baudRate: BAUD_RATE });
      portRef.current = port;
      setConnected(true);

      const reader = port
        .readable!.pipeThrough(new TextDecoderStream())
        .getReader();
      readerRef.current = reader;

      let buffer = '';
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        const parsed = lines
          .filter(line => line.trim())
          .map(parseLine)
          .filter(row => row.every(Number.isFinite));
        if (parsed.length) {
          setRows(prev => [...prev, ...parsed].slice(-MAX_SAMPLES));
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      await disconnect();
    }
  };

  const clearError = useCallback(() => setError(undefined), []);

  return {
    supported,
    connected,
    error,
    rows,
    connect,
    disconnect,
    clearError,
  };
};

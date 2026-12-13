import { createInFlightGuard } from './in-flight-guard';

const deferred = () => {
  let resolve!: () => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

describe('createInFlightGuard', () => {
  it('drops a second call for the same key while the first is pending', async () => {
    const guard = createInFlightGuard();
    const first = deferred();
    const run = vi.fn(() => first.promise);

    const firstCall = guard('task-1', run);
    await guard('task-1', run);
    first.resolve();
    await firstCall;

    expect(run).toHaveBeenCalledTimes(1);
  });

  it('runs different keys independently', async () => {
    const guard = createInFlightGuard();
    const run = vi.fn(() => deferred().promise);

    guard('task-1', run);
    guard('task-2', run);

    expect(run).toHaveBeenCalledTimes(2);
  });

  it('accepts the key again once the first call settles', async () => {
    const guard = createInFlightGuard();
    const run = vi.fn(async () => undefined);

    await guard('task-1', run);
    await guard('task-1', run);

    expect(run).toHaveBeenCalledTimes(2);
  });

  it('frees the key when the first call fails', async () => {
    const guard = createInFlightGuard();
    const first = deferred();
    const failing = guard('task-1', () => first.promise);
    first.reject(new Error('boom'));
    await expect(failing).rejects.toThrow('boom');

    const run = vi.fn(async () => undefined);
    await guard('task-1', run);

    expect(run).toHaveBeenCalledTimes(1);
  });
});

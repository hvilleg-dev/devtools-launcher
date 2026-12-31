import { createConnection } from 'node:net';

export interface PortStatus {
  port: number;
  open: boolean;
  /** Address that answered, when the port is open. */
  host?: string;
}

function tryConnect(port: number, host: string, timeoutMs: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = createConnection({ port, host });
    const done = (open: boolean) => {
      socket.removeAllListeners();
      socket.destroy();
      resolve(open);
    };
    socket.setTimeout(timeoutMs, () => done(false));
    socket.once('connect', () => done(true));
    socket.once('error', () => done(false));
  });
}

/** Check whether something on this machine is listening on a TCP port. */
export async function checkPort(port: number, { timeoutMs = 500, hosts = ['127.0.0.1', '::1'] } = {}): Promise<PortStatus> {
  if (!Number.isInteger(port) || port <= 0 || port >= 65536) throw new Error(`Invalid port: ${port}`);
  for (const host of hosts) {
    if (await tryConnect(port, host, timeoutMs)) return { port, open: true, host };
  }
  return { port, open: false };
}

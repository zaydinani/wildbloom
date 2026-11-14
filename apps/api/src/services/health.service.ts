export type Health = {
  status: 'ok';
  /** Seconds since the API process started. */
  uptime: number;
  timestamp: string;
};

/** The API's own state. The database check joins this once there is a database. */
export function getHealth(): Health {
  return {
    status: 'ok',
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  };
}

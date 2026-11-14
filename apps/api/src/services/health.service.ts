import { checkDatabase, type DatabaseStatus } from './database.service';

export type Health = {
  /** "degraded" when the API runs but cannot reach the database. */
  status: 'ok' | 'degraded';
  /** Seconds since the API process started. */
  uptime: number;
  timestamp: string;
  database: DatabaseStatus;
};

export async function getHealth(): Promise<Health> {
  const database = await checkDatabase();
  return {
    status: database === 'connected' ? 'ok' : 'degraded',
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    database,
  };
}

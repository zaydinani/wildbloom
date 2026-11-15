import { resetDatabase } from '../../scripts/resetDatabase';
import { testEnv } from './testEnv';

/** Every integration run starts from a freshly migrated and seeded <db>_test. */
export default async function setup() {
  await resetDatabase(testEnv);
}

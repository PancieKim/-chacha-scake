import { loadConfig, loadDotEnv } from '../config/app-config';
import { createDb } from './db';

async function main() {
  loadDotEnv();
  const cfg = loadConfig();
  const handle = await createDb(cfg.databaseUrl);
  await handle.migrate();
  await handle.close();
  console.log('Migrations applied.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

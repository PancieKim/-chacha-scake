import { loadConfig, loadDotEnv } from '../config/app-config';
import { NotifierService } from '../notifications/notifier.service';

async function main() {
  loadDotEnv();
  const to = await new NotifierService(loadConfig()).sendTest();
  console.log(`Test email sent to ${to}. Check that inbox (and the spam folder).`);
}

main().catch((err) => {
  console.error(`Test email failed: ${err.message}`);
  process.exit(1);
});

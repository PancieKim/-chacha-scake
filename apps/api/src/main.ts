import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { configureApp } from './bootstrap';
import { loadConfig, loadDotEnv } from './config/app-config';
import { describeConfig } from './config/startup-summary';

async function main() {
  loadDotEnv();
  const cfg = loadConfig();
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  configureApp(app, cfg);
  await app.listen(cfg.port);
  const log = new Logger('Bootstrap');
  const { lines, warnings } = describeConfig(cfg);
  log.log(`Listening on :${cfg.port}. ${lines.join('; ')}`);
  for (const w of warnings) log.warn(w);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { AppModule } from './app.module';
import { config } from './config';
import { configure } from './setup';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  configure(app);
  // the React frontend (web/), when built, is served by the same process
  const web = join(__dirname, '..', 'web', 'dist');
  if (existsSync(web)) app.useStaticAssets(web);
  await app.listen(config.port);
  Logger.log(`API pe http://localhost:${config.port}/api, documentație pe /docs`, 'Bootstrap');
}

void bootstrap();

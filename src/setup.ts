import { INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

/** Shared by main.ts and the tests, so the tests run the app exactly as in production. */
export function configure(app: INestApplication): INestApplication {
  app.setGlobalPrefix('api');
  // unknown fields are refused, types are converted, so a request either matches the contract or gets 400
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.enableShutdownHooks();
  const docs = new DocumentBuilder()
    .setTitle('Shop API')
    .setDescription('Catalog, coș și comenzi pentru un magazin online')
    .setVersion('1.0')
    .addApiKey({ type: 'apiKey', in: 'header', name: 'X-API-Key' }, 'api-key')
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, docs));
  return app;
}

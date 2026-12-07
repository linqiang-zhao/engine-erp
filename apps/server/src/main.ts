import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  const config = app.get(ConfigService);

  app.setGlobalPrefix(config.get<string>('apiPrefix') ?? '/api');
  app.enableCors({
    origin: config.get<string[]>('corsOrigins') ?? [],
    credentials: true
  });
  app.enableShutdownHooks();

  await app.listen(config.get<number>('port') ?? 3000, '0.0.0.0');
}

void bootstrap();

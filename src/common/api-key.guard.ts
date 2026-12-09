import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { timingSafeEqual } from 'node:crypto';
import { config } from '../config';

/** Admin endpoints need the X-API-Key header. Compared in constant time; with no key configured, admin is closed. */
@Injectable()
export class ApiKeyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const given = Buffer.from(String(context.switchToHttp().getRequest().headers['x-api-key'] ?? ''));
    const expected = Buffer.from(config.adminApiKey);
    if (!expected.length || given.length !== expected.length || !timingSafeEqual(given, expected)) {
      throw new UnauthorizedException('Cheie API lipsă sau greșită.');
    }
    return true;
  }
}

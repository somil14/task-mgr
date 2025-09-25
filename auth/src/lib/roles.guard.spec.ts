import { RolesGuard } from './roles.guard';
import { Reflector } from '@nestjs/core';

function makeCtx(roles: string[] = []) {
  return {
    switchToHttp: () => ({
      getRequest: () => ({ user: { roles } }),
    }),
    getHandler: () => ({}),
    getClass: () => ({}),
  } as any;
}

describe('RolesGuard', () => {
  it('allows when no roles required', () => {
    const reflector = { getAllAndOverride: () => undefined } as unknown as Reflector;
    const g = new RolesGuard(reflector);
    expect(g.canActivate(makeCtx())).toBe(true);
  });

  it('denies when roles required but user lacks', () => {
    const reflector = { getAllAndOverride: () => ['ADMIN'] } as unknown as Reflector;
    const g = new RolesGuard(reflector);
    expect(g.canActivate(makeCtx(['USER']))).toBe(false);
  });

  it('allows when user has required role', () => {
    const reflector = { getAllAndOverride: () => ['ADMIN'] } as unknown as Reflector;
    const g = new RolesGuard(reflector);
    expect(g.canActivate(makeCtx(['ADMIN']))).toBe(true);
  });
});

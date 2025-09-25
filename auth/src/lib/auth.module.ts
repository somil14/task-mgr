import { Module } from '@nestjs/common';
import { JwtModule, JwtModuleOptions } from '@nestjs/jwt';
import { JwtStrategy } from './jwt.strategy';

const jwtOptions: JwtModuleOptions = {
  secret: (process.env as { [key: string]: string })['JWT_SECRET'] || 'default-test-secret',
  signOptions: { expiresIn: '1h' },
};

@Module({
  imports: [
    JwtModule.register(jwtOptions),
  ],
  providers: [JwtStrategy],
  exports: [JwtModule],
})
export class AuthModule {}
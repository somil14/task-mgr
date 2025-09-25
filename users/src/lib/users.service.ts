import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@task-mgr/models';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel('User') private readonly userModel: Model<any>,
    private readonly jwt: JwtService
  ) {}

  async register(email: string, password: string) {
    const exists = await this.userModel.findOne({ email });
    if (exists) throw new BadRequestException('Email already in use');
    const passwordHash = await bcrypt.hash(password, Number(process.env['BCRYPT_SALT_ROUNDS']) || 10);
    const user = await this.userModel.create({ email, passwordHash, roles: [Role.USER] });
    return { id: user._id.toString(), email: user.email };
  }

  async validate(email: string, password: string) {
    const user = await this.userModel.findOne({ email });
    if (!user) return null;
    const ok = await bcrypt.compare(password, user.passwordHash);
    return ok ? user : null;
  }

  async login(email: string, password: string) {
    const user = await this.validate(email, password);
    if (!user) throw new BadRequestException('Invalid credentials');
    const payload = { sub: user._id.toString(), email: user.email, roles: user.roles };
    return { access_token: await this.jwt.signAsync(payload) };
  }
}

import { Body, Controller, Post } from '@nestjs/common';
import { UsersService } from './users.service';
import { RegisterDto, LoginDto } from '@task-mgr/models';

@Controller('auth')
export class UsersController {
  constructor(private readonly users: UsersService) {}
  @Post('register') register(@Body() dto: RegisterDto) { return this.users.register(dto.email, dto.password); }
  @Post('login')    login(@Body() dto: LoginDto)       { return this.users.login(dto.email, dto.password); }
}

import { Controller, Post, Body, HttpCode, HttpStatus, Get, Patch,UseGuards,Request } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from './roles.guard.js';
import { Roles } from './roles.decorator.js';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @HttpCode(HttpStatus.OK)
  @Post('login')
  signIn(@Body() signInDto: Record<string, any>) {
    return this.authService.login(signInDto.email, signInDto.password);
  }
   // Add these new routes:
  @UseGuards(AuthGuard('jwt'))
  @Get('me')
  getProfile(@Request() req: any) {
    return this.authService.getMyProfile(req.user.userId);
  }

  @UseGuards(AuthGuard('jwt'))
  @Patch('me')
  updateProfile(@Request() req: any, @Body() body: any) {
    return this.authService.updateMyProfile(req.user.userId, body);
  }

  // --- TEST ROUTES ---
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('admin')
  @Get('admin-only')
  adminOnlyTest() {
    return { message: 'Welcome Admin! You can see this.' };
  }
  @UseGuards(AuthGuard('jwt'))
  @Patch('change-password')
  changePassword(@Request() req: any, @Body() body: any) {
    return this.authService.changePassword(req.user.userId, body.oldPassword, body.newPassword);
  }
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('employee')
  @Get('employee-only')
  employeeOnlyTest() {
    return { message: 'Welcome Employee! You can see this.' };
  }
}
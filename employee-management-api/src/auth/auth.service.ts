import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async login(email: string, pass: string) {
    let user = null;

    // RETRY LOGIC: Try up to 2 times in case the Neon connection was asleep
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        user = await this.prisma.user.findUnique({
          where: { email: email.toLowerCase() },
          include: { employee: true },
        });
        break; // Success! Exit the loop.
      } catch (error: any) {
        const isDroppedConnection = 
          error.code === 'P1017' || 
          (error.message && error.message.includes('Connection terminated')) ||
          (error.message && error.message.includes('Server has closed'));

        if (isDroppedConnection && attempt === 1) {
          console.warn('⚠️ Neon database connection dropped (likely asleep). Retrying connection...');
          continue; // The pool will open a fresh connection on the next loop
        }
        
        // If it's a different error, or we already retried, throw it
        console.error('Login error:', error.message);
        throw error;
      }
    }

    // 1. Validate User
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // 2. Validate Password
    const isMatch = await bcrypt.compare(pass, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // 3. Generate Token
    const payload = { sub: user.id, email: user.email, role: user.role };

    return {
      message: 'Login successful',
      access_token: await this.jwtService.signAsync(payload),
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        name: user.employee ? user.employee.fullName : 'CEO',
      },
    };
  }

  // --- Keep your existing password and profile methods below ---

  async getMyProfile(userId: string) {
    return this.prisma.employee.findUnique({
      where: { userId: userId },
    });
  }

  async updateMyProfile(userId: string, data: any) {
    return this.prisma.employee.update({
      where: { userId: userId },
      data: {
        personalEmail: data.personalEmail,
        phone: data.phone,
        photoUrl: data.photoUrl,
      },
    });
  }

  async changePassword(userId: string, oldPass: string, newPass: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('User not found');

    const isMatch = await bcrypt.compare(oldPass, user.passwordHash);
    if (!isMatch) throw new UnauthorizedException('Incorrect current password');

    const newHash = await bcrypt.hash(newPass, 10);

    return this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newHash },
    });
  }
}
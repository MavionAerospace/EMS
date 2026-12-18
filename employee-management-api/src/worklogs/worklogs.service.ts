import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class WorklogsService {
  constructor(private prisma: PrismaService) {}

  // SAFE DATE: 12:00 UTC of the local calendar day
  private localDateAsUtcNoon(d: Date = new Date()): Date {
    return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0));
  }

  async submitLog(userId: string, description: string) {
    const employee = await this.prisma.employee.findUnique({ where: { userId } });
    if (!employee) throw new BadRequestException('Employee not found');

    const today = this.localDateAsUtcNoon();

    // 1. Create the Work Log for today
    const log = await this.prisma.workLog.create({
      data: {
        employeeId: employee.id,
        description,
        status: 'pending',
        date: today,
      },
    });

    // 2. Ensure today's attendance is pending_approval
    await this.prisma.attendance.upsert({
      where: { employeeId_date: { employeeId: employee.id, date: today } },
      update: { status: 'pending_approval' },
      create: {
        employeeId: employee.id,
        date: today,
        status: 'pending_approval',
        markedById: userId,
      },
    });

    return log;
  }

  async getMyLogs(userId: string) {
    const employee = await this.prisma.employee.findUnique({ where: { userId } });
    return this.prisma.workLog.findMany({
      where: { employeeId: employee?.id },
      orderBy: { date: 'desc' },
    });
  }

  async getAllLogs() {
    return this.prisma.workLog.findMany({
      include: { employee: { select: { fullName: true, roleTitle: true } } },
      orderBy: { date: 'desc' },
    });
  }

  async checkTodayLog(userId: string) {
    const employee = await this.prisma.employee.findUnique({ where: { userId } });
    if (!employee) return { submitted: false };

    const today = this.localDateAsUtcNoon();

    const log = await this.prisma.workLog.findFirst({
      where: { employeeId: employee.id, date: today },
    });

    return { submitted: !!log };
  }

  async reviewWorkLog(logId: string, status: 'approved' | 'rejected') {
    const log = await this.prisma.workLog.update({
      where: { id: logId },
      data: { status },
      include: { employee: true },
    });

    // Use the EOD report's OWN date (not today)
    const logDate = this.localDateAsUtcNoon(new Date(log.date));

    if (status === 'approved') {
      // Only update the existing attendance row for that date — no phantom rows
      await this.prisma.attendance.updateMany({
        where: { employeeId: log.employeeId, date: logDate },
        data: { status: 'present' },
      });
    } else if (status === 'rejected') {
      await this.prisma.attendance.updateMany({
        where: { employeeId: log.employeeId, date: logDate },
        data: { status: 'absent' },
      });
    }

    return log;
  }
}
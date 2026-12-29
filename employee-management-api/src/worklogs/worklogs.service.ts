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

    return this.prisma.workLog.create({
      data: {
        employeeId: employee.id,
        description,
        status: 'pending',
        date: today,
      },
    });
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
    return this.prisma.workLog.update({
      where: { id: logId },
      data: { status },
      include: { employee: true },
    });
  }

  // NEW: fetch all employees + their EOD for a given date (empty if none submitted)
  async getLogsByDate(dateStr: string) {
    const date = new Date(dateStr);
    date.setHours(0, 0, 0, 0);
    const next = new Date(date);
    next.setDate(date.getDate() + 1);

    // Fetch all 13 employees (CEO/MD are not in Employee table anyway)
    const employees = await this.prisma.employee.findMany({
      select: {
        id: true,
        employeeCode: true,
        fullName: true,
        roleTitle: true,
        department: true,
        isIntern: true,
      },
      orderBy: { employeeCode: 'asc' },
    });

    // Fetch worklogs for that date
    const logs = await this.prisma.workLog.findMany({
      where: {
        date: { gte: date, lt: next },
      },
    });

    // Map employeeId → log
    const logByEmployee = new Map<string, any>();
    for (const l of logs) {
      logByEmployee.set(l.employeeId, l);
    }

    // Build the combined array (all employees, EOD null if not submitted)
    return employees.map(emp => {
      const log = logByEmployee.get(emp.id);
      return {
        employeeId: emp.id,
        employeeCode: emp.employeeCode,
        fullName: emp.fullName,
        roleTitle: emp.roleTitle,
        department: emp.department,
        isIntern: emp.isIntern,
        submitted: !!log,
        logId: log?.id || null,
        description: log?.description || null,
        submittedAt: log?.createdAt || null,
        status: log?.status || null,
      };
    });
  }
}

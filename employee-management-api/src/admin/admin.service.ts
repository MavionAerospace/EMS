import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  private localDateAsUtcNoon(d: Date = new Date()): Date {
    return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0));
  }

  private localDateStr(d: Date): string {
    const dt = new Date(d);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  }

  async getAllEmployees() {
    return this.prisma.employee.findMany({
      select: {
        id: true,
        employeeCode: true,
        userId: true,
        fullName: true,
        roleTitle: true,
        email: true,
        isIntern: true,
        department: true,
      },
      orderBy: { employeeCode: 'asc' },
    });
  }

  async resetEmployeePassword(userId: string) {
    const passwordHash = await bcrypt.hash('Password123!', 10);
    return this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });
  }

  async deleteEmployee(userId: string) {
    return this.prisma.user.delete({ where: { id: userId } });
  }

  async createEmployee(data: {
    fullName: string;
    email: string;
    roleTitle: string;
    department: string;
    isIntern: boolean;
    mentorId?: string;
  }) {
    const passwordHash = await bcrypt.hash('Password123!', 10);

    const lastEmployee = await this.prisma.employee.findFirst({
      orderBy: { employeeCode: 'desc' },
      select: { employeeCode: true },
    });

    let nextNumber = 1;
    if (lastEmployee?.employeeCode) {
      const match = lastEmployee.employeeCode.match(/(\d+)$/);
      if (match) {
        nextNumber = parseInt(match[1], 10) + 1;
      }
    }

    const newCode = `EMP-${String(nextNumber).padStart(3, '0')}`;

    return this.prisma.user.create({
      data: {
        email: data.email.toLowerCase(),
        passwordHash,
        role: data.isIntern ? 'intern' : 'employee',
        employee: {
          create: {
            employeeCode: newCode,
            fullName: data.fullName.trim(),
            roleTitle: data.roleTitle,
            department: data.department,
            email: data.email.trim(),
            isIntern: data.isIntern,
            mentorId: data.mentorId || null,
          },
        },
      },
      include: { employee: true },
    });
  }

  async getEmployeePerformance(employeeId: string, timeframe: string = 'month', selectedMonth?: string) {
    const employee = await this.prisma.employee.findUnique({ where: { id: employeeId } });
    if (!employee) throw new NotFoundException('Employee not found');

    let startDate = new Date();
    let endDate = new Date();

    if (selectedMonth) {
      const [year, month] = selectedMonth.split('-');
      startDate = new Date(parseInt(year), parseInt(month) - 1, 1);
      endDate = new Date(parseInt(year), parseInt(month), 0, 23, 59, 59);
    } else {
      startDate.setMonth(startDate.getMonth() - 1);
      startDate.setHours(0, 0, 0, 0);
    }

    const holidays = await this.prisma.announcement.findMany({ where: { type: 'holiday' } });
    const holidayDates = holidays.map((h) => this.localDateStr(h.date));

    const dbAttendance = await this.prisma.attendance.findMany({
      where: { employeeId, date: { gte: startDate, lte: endDate } },
    });

    const workLogs = await this.prisma.workLog.findMany({
      where: { employeeId, date: { gte: startDate, lte: endDate } },
      orderBy: { date: 'desc' },
    });

    const attByDate = new Map<string, any>();
    for (const a of dbAttendance) {
      const key = this.localDateStr(a.date);
      const existing = attByDate.get(key);
      if (!existing || (a.checkIn && !existing.checkIn)) {
        attByDate.set(key, a);
      }
    }

    const fullMonthAttendance: any[] = [];
    const today = new Date();
    today.setHours(23, 59, 59, 999);

    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      const currentDate = new Date(d);
      currentDate.setHours(0, 0, 0, 0);
      if (currentDate > today) break;

      const dateStr = this.localDateStr(currentDate);
      const realRecord = attByDate.get(dateStr);

      if (realRecord) {
        fullMonthAttendance.push(realRecord);
      } else {
        const isHoliday = holidayDates.includes(dateStr);
        fullMonthAttendance.push({
          id: `virtual-${dateStr}`,
          employeeId,
          date: this.localDateAsUtcNoon(currentDate),
          status: isHoliday ? 'holiday' : 'absent',
          checkIn: null,
          notes: isHoliday ? 'Public Holiday' : null,
        });
      }
    }

    fullMonthAttendance.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const stats = {
      present: fullMonthAttendance.filter((a) => a.status === 'present').length,
      absent: fullMonthAttendance.filter((a) => a.status === 'absent').length,
      leave: fullMonthAttendance.filter((a) => a.status === 'leave').length,
      wfh: fullMonthAttendance.filter((a) => a.status === 'wfh').length,
    };

    return {
      profile: {
        fullName: employee.fullName,
        roleTitle: employee.roleTitle,
        department: employee.department,
        email: employee.email,
      },
      attendance: fullMonthAttendance,
      workLogs,
      stats,
    };
  }

  async getDashboardStats() {
    const totalEmployees = await this.prisma.employee.count();
    const totalInterns = await this.prisma.employee.count({ where: { isIntern: true } });
    const totalTasks = await this.prisma.task.count();

    const tasksByStatus = await this.prisma.task.groupBy({ by: ['status'], _count: true });

    const workload = await this.prisma.employee.findMany({
      select: {
        fullName: true,
        roleTitle: true,
        _count: { select: { assignedTasks: true } },
      },
      orderBy: { assignedTasks: { _count: 'desc' } },
    });

    const today = this.localDateAsUtcNoon();
    const tomorrow = new Date(today);
    tomorrow.setUTCDate(today.getUTCDate() + 1);

    const presentToday = await this.prisma.attendance.count({
      where: {
        date: { gte: today, lt: tomorrow },
        status: { in: ['present', 'wfh'] },
      },
    });

    const pendingAttendanceToday = await this.prisma.attendance.count({
      where: {
        date: { gte: today, lt: tomorrow },
        status: 'pending_approval',
      },
    });

    return {
      totalEmployees,
      totalInterns,
      totalTasks,
      presentToday,
      pendingAttendanceToday,
      tasksByStatus,
      workload,
    };
  }
}

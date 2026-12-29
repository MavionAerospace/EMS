import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class AttendanceService {
  constructor(private prisma: PrismaService) {}

  private localDateAsUtcNoon(d: Date = new Date()): Date {
    return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0));
  }

  async selfClockIn(userId: string, locationData?: string) {
    const employee = await this.prisma.employee.findUnique({ where: { userId } });
    if (!employee) throw new BadRequestException('Employee profile not found');

    const today = this.localDateAsUtcNoon();

    const existingRecord = await this.prisma.attendance.findUnique({
      where: { employeeId_date: { employeeId: employee.id, date: today } },
    });

    if (existingRecord) {
      // WFH day approved → allow the employee to attach check-in time + location
      if (existingRecord.status === 'wfh') {
        return this.prisma.attendance.update({
          where: { id: existingRecord.id },
          data: {
            checkIn: new Date(),
            notes: locationData ? `Location: ${locationData}` : 'Self Marked',
          },
        });
      }

      throw new BadRequestException('You have already requested attendance for today.');
    }

    return this.prisma.attendance.create({
      data: {
        employeeId: employee.id,
        date: today,
        status: 'present',
        checkIn: new Date(),
        notes: locationData ? `Location: ${locationData}` : 'Self Marked',
        markedById: userId,
      },
    });
  }

  async checkTodayStatus(userId: string) {
    const employee = await this.prisma.employee.findUnique({ where: { userId } });
    if (!employee) return { status: null, checkIn: null };

    const today = this.localDateAsUtcNoon();

    const record = await this.prisma.attendance.findUnique({
      where: { employeeId_date: { employeeId: employee.id, date: today } },
    });

    return {
      status: record ? record.status : null,
      checkIn: record ? record.checkIn : null,
    };
  }

  async markAsPresentAfterApproval(employeeId: string, date: Date) {
    const targetDate = this.localDateAsUtcNoon(new Date(date));
    return this.prisma.attendance.upsert({
      where: { employeeId_date: { employeeId, date: targetDate } },
      update: { status: 'present' },
      create: {
        employeeId,
        date: targetDate,
        status: 'present',
        markedById: 'system',
      },
    });
  }

  async markAttendance(data: { employeeEmail: string, status: string, markedById: string, checkIn?: string, checkOut?: string }) {
    const employee = await this.prisma.employee.findFirst({
      where: { email: data.employeeEmail },
    });
    if (!employee) throw new BadRequestException('Employee not found');

    const today = this.localDateAsUtcNoon();

    const existingRecord = await this.prisma.attendance.findUnique({
      where: { employeeId_date: { employeeId: employee.id, date: today } },
    });

    if (existingRecord) {
      return this.prisma.attendance.update({
        where: { id: existingRecord.id },
        data: {
          status: data.status || existingRecord.status,
          checkIn: data.checkIn ? new Date(data.checkIn) : existingRecord.checkIn,
          checkOut: data.checkOut ? new Date(data.checkOut) : existingRecord.checkOut,
        },
      });
    }

    return this.prisma.attendance.create({
      data: {
        employeeId: employee.id,
        date: today,
        status: data.status || 'present',
        checkIn: data.checkIn ? new Date(data.checkIn) : null,
        checkOut: data.checkOut ? new Date(data.checkOut) : null,
        markedById: data.markedById,
      },
    });
  }

  async getDailyAttendance(dateString: string) {
    const date = this.localDateAsUtcNoon(new Date(dateString));
    return this.prisma.attendance.findMany({
      where: { date },
      include: {
        employee: { select: { fullName: true, roleTitle: true, email: true } },
      },
    });
  }

  async getAttendanceRange(startDate: string, endDate: string) {
    const start = new Date(startDate);
    start.setUTCHours(0, 0, 0, 0);
    const end = new Date(endDate);
    end.setUTCHours(23, 59, 59, 999);

    return this.prisma.attendance.findMany({
      where: { date: { gte: start, lte: end } },
      include: {
        employee: { select: { fullName: true, roleTitle: true, email: true } },
      },
      orderBy: [{ date: 'desc' }, { employee: { fullName: 'asc' } }],
    });
  }

  async getAllEmployeesForAttendance() {
    return this.prisma.employee.findMany({
      select: { id: true, fullName: true, roleTitle: true, email: true },
      orderBy: { fullName: 'asc' },
    });
  }

  async getPendingAttendance() {
    return this.prisma.attendance.findMany({
      where: { status: 'pending_approval' },
      include: { employee: { select: { fullName: true, roleTitle: true } } },
    });
  }

  async reviewAttendanceRequest(attendanceId: string, action: 'approve' | 'reject', adminId: string) {
    return this.prisma.attendance.update({
      where: { id: attendanceId },
      data: {
        status: action === 'approve' ? 'present' : 'absent',
        markedById: adminId,
      },
    });
  }
}

import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class WorklogsService {
  constructor(private prisma: PrismaService) {}

  private localDateAsUtcNoon(d: Date = new Date()): Date {
    return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0));
  }
async updateWorkLogDetails(
  id: string,
  data: {
    taskTitle?: string;
    assignedBy?: string;
    description?: string;
    remarks?: string;
  },
) {
  const existing = await this.prisma.workLog.findUnique({ where: { id } });
  if (!existing) throw new BadRequestException('Work log not found');

  return this.prisma.workLog.update({
    where: { id },
    data: {
      taskTitle: data.taskTitle !== undefined ? data.taskTitle.trim() : existing.taskTitle,
      assignedBy: data.assignedBy !== undefined ? data.assignedBy.trim() : existing.assignedBy,
      description: data.description !== undefined ? data.description.trim() : existing.description,
      remarks: data.remarks !== undefined ? data.remarks.trim() : existing.remarks,
    },
  });
}
  async submitLog(
    userId: string,
    desc: string,
    taskTitle?: string,
    assignedBy?: string,
    remarks?: string,
  ) {
    if (!taskTitle?.trim()) {
      throw new BadRequestException('Task Title is required');
    }
    if (!assignedBy?.trim()) {
      throw new BadRequestException('Assigned By is required');
    }
    if (!desc?.trim()) {
      throw new BadRequestException('Description is required');
    }
    if (!remarks?.trim()) {
      throw new BadRequestException('Remarks is required');
    }

    const employee = await this.prisma.employee.findUnique({ where: { userId } });
    if (!employee) throw new BadRequestException('Employee profile not found');

    const today = this.localDateAsUtcNoon();

    const existing = await this.prisma.workLog.findFirst({
      where: { employeeId: employee.id, date: today },
    });

    if (existing) {
      return this.prisma.workLog.update({
        where: { id: existing.id },
        data: {
          description: desc.trim(),
          taskTitle: taskTitle.trim(),
          assignedBy: assignedBy.trim(),
          remarks: remarks.trim(),
          status: 'submitted',
        },
      });
    }

    return this.prisma.workLog.create({
      data: {
        employeeId: employee.id,
        date: today,
        description: desc.trim(),
        taskTitle: taskTitle.trim(),
        assignedBy: assignedBy.trim(),
        remarks: remarks.trim(),
        status: 'submitted',
      },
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

  async getMyLogs(userId: string) {
    const employee = await this.prisma.employee.findUnique({ where: { userId } });
    if (!employee) return [];

    return this.prisma.workLog.findMany({
      where: { employeeId: employee.id },
      orderBy: { date: 'desc' },
    });
  }

  async getAllLogs() {
    return this.prisma.workLog.findMany({
      include: {
        employee: { select: { fullName: true, roleTitle: true, email: true } },
      },
      orderBy: { date: 'desc' },
    });
  }

  async reviewWorkLog(id: string, status: 'approved' | 'rejected') {
    return this.prisma.workLog.update({
      where: { id },
      data: { status },
    });
  }

  async getLogsByDate(dateString: string) {
    const start = new Date(dateString);
    start.setUTCHours(0, 0, 0, 0);
    const end = new Date(dateString);
    end.setUTCHours(23, 59, 59, 999);

    const employees = await this.prisma.employee.findMany({
      include: {
        workLogs: {
          where: { date: { gte: start, lte: end } },
        },
      },
      orderBy: { fullName: 'asc' },
    });

    return employees.map((emp) => {
      const log = emp.workLogs[0];
      return {
        employeeId: emp.id,
        employeeCode: emp.employeeCode,
        fullName: emp.fullName,
        roleTitle: emp.roleTitle,
        department: emp.department,
        isIntern: emp.isIntern,
        submitted: !!log,
        logId: log?.id || null,
        taskTitle: log?.taskTitle || null,
        description: log?.description || null,
        assignedBy: log?.assignedBy || null,
        remarks: log?.remarks || null,
        submittedAt: log?.date || null,
        status: log ? 'Submitted' : null,
      };
    });
  }
}

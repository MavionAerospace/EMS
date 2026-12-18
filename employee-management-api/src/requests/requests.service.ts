import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class RequestsService {
  constructor(private prisma: PrismaService) {}

  // Employee submits a request
  async createRequest(userId: string, data: any) {
    const employee = await this.prisma.employee.findUnique({ where: { userId } });
    if (!employee) throw new BadRequestException('Employee not found');

    return this.prisma.employeeRequest.create({
      data: {
        employeeId: employee.id,
        type: data.type, // 'leave' or 'wfh'
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        reason: data.reason,
      },
    });
  }

  // Admin gets all pending requests
  async getPendingRequests() {
    return this.prisma.employeeRequest.findMany({
      where: { status: 'pending' },
      include: { employee: { select: { fullName: true, roleTitle: true } } },
    });
  }

  // Admin approves/rejects
    async reviewRequest(requestId: string, action: 'approve' | 'reject', adminId: string) {
    const request = await this.prisma.employeeRequest.update({
      where: { id: requestId },
      data: { status: action === 'approve' ? 'approved' : 'rejected' },
      include: { employee: true },
    });

    if (action === 'approve') {
      const start = new Date(request.startDate);
      const end = new Date(request.endDate);
      
      // Loop through every day in the requested range
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        const currentDate = new Date(d);
        currentDate.setHours(0, 0, 0, 0);

        // Create or Update attendance record for that day
        await this.prisma.attendance.upsert({
          where: { employeeId_date: { employeeId: request.employeeId, date: currentDate } },
          update: { status: request.type }, 
          create: {
            employeeId: request.employeeId,
            date: currentDate,
            status: request.type, // 'leave' or 'wfh'
            notes: 'Approved Leave/WFH',
            markedById: adminId, // Use the actual Admin's User ID
          },
        });
      }
    }
    return request;
  } 
    async checkPendingRequest(userId: string) {
    const employee = await this.prisma.employee.findUnique({ where: { userId } });
    if (!employee) return { hasPending: false };

    const pending = await this.prisma.employeeRequest.findFirst({
      where: { employeeId: employee.id, status: 'pending' }
    });

    return { hasPending: !!pending };
  }
}
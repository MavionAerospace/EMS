import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class TasksService {
  constructor(private prisma: PrismaService) {}

  // Helper: local YYYY-MM-DD
  private localDateStr(d: Date): string {
    const dt = new Date(d);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  }

  async createTask(data: {
    title: string;
    description?: string;
    assigneeEmails: string[];   // NEW: multiple employees
    leadEmail: string;          // NEW: one lead
    priority?: string;
    dueDate?: string;
    assignedById: string;
  }) {
    if (!data.assigneeEmails || data.assigneeEmails.length === 0) {
      throw new BadRequestException('At least one assignee is required');
    }

    // Find all assignees
    const employees = await this.prisma.employee.findMany({
      where: { email: { in: data.assigneeEmails } },
    });

    if (employees.length !== data.assigneeEmails.length) {
      throw new NotFoundException('One or more employees not found');
    }

    // Find the lead
    const lead = employees.find(e => e.email === data.leadEmail);
    if (!lead) {
      throw new BadRequestException('Lead must be one of the selected assignees');
    }

    return this.prisma.task.create({
      data: {
        title: data.title,
        description: data.description,
        priority: data.priority || 'medium',
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
        assignedToId: lead.id,     // backward compatibility: lead is the "assignedTo"
        leadId: lead.id,
        assignedById: data.assignedById,
        assignees: {
          create: employees.map(e => ({
            employeeId: e.id,
            isLead: e.id === lead.id,
          })),
        },
      },
      include: {
        assignees: { include: { employee: true } },
        lead: true,
        assignedBy: { select: { email: true } },
      },
    });
  }

  async getMyTasks(userId: string) {
    const employee = await this.prisma.employee.findUnique({ where: { userId } });
    if (!employee) throw new NotFoundException('Employee profile not found');

    return this.prisma.task.findMany({
      where: {
        OR: [
          { assignedToId: employee.id },
          { leadId: employee.id },
          { assignees: { some: { employeeId: employee.id } } },
        ],
      },
      include: {
        assignees: { include: { employee: true } },
        lead: true,
        assignedBy: { select: { email: true } },
        updates: { orderBy: { createdAt: 'desc' } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getAllTasks() {
    return this.prisma.task.findMany({
      include: {
        assignedTo: { select: { fullName: true, roleTitle: true } },
        lead: { select: { fullName: true, roleTitle: true, email: true } },
        assignees: { include: { employee: { select: { fullName: true, email: true } } } },
        assignedBy: { select: { email: true } },
        updates: { orderBy: { createdAt: 'desc' } },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  // Employee (lead) submits the task for approval
  async submitTask(taskId: string, userId: string) {
    const employee = await this.prisma.employee.findUnique({ where: { userId } });
    if (!employee) throw new BadRequestException('Employee not found');

    const task = await this.prisma.task.findFirst({
      where: { id: taskId, leadId: employee.id },
    });

    if (!task) throw new BadRequestException('Task not found or you are not the lead');

    return this.prisma.task.update({
      where: { id: taskId },
      data: { status: 'pending_approval' },
    });
  }

  // Lead sends an update (for "ask update" flow or general progress)
  async leadSendUpdate(taskId: string, userId: string, message: string) {
    const employee = await this.prisma.employee.findUnique({ where: { userId } });
    if (!employee) throw new BadRequestException('Employee not found');

    const task = await this.prisma.task.findFirst({
      where: { id: taskId, leadId: employee.id },
    });
    if (!task) throw new BadRequestException('Task not found or you are not the lead');

    return this.prisma.taskUpdate.create({
      data: {
        taskId,
        employeeId: employee.id,
        message,
        type: 'update',
      },
      
    });
  }

  // Admin requests an update
  async requestUpdate(taskId: string) {
    return this.prisma.task.update({
      where: { id: taskId },
      data: { updateRequested: true },
    });
  }

  // Admin reviews the submission (approve/reject + feedback)
  async reviewSubmission(taskId: string, action: 'approve' | 'reject', feedback?: string) {
    return this.prisma.task.update({
      where: { id: taskId },
      data: {
        status: action === 'approve' ? 'completed' : 'in_progress',
        feedback: action === 'reject' ? feedback : null,
      },
    });
  }

  async reviewTask(taskId: string, reviewerUserId: string, reviewNote: string, rating: number) {
    const reviewer = await this.prisma.employee.findUnique({ where: { userId: reviewerUserId } });
    if (!reviewer) throw new NotFoundException('Reviewer profile not found');

    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
      include: { assignedTo: true },
    });
    if (!task) throw new NotFoundException('Task not found');
    if (task.assignedTo.mentorId !== reviewer.id) {
      throw new BadRequestException('You are not the mentor for this intern');
    }

    return this.prisma.taskReview.create({
      data: { taskId: task.id, reviewedById: reviewer.id, reviewNote, rating },
    });
  }
}
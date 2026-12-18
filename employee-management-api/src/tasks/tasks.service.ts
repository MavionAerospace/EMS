import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class TasksService {
  constructor(private prisma: PrismaService) {}

  async createTask(data: { title: string; description?: string; assignedToEmail: string; priority?: string; dueDate?: string; assignedById: string }) {
    const employee = await this.prisma.employee.findFirst({
      where: { email: data.assignedToEmail },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found with that email');
    }

    return this.prisma.task.create({
      data: {
        title: data.title,
        description: data.description,
        priority: data.priority || 'medium',
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
        assignedToId: employee.id,
        assignedById: data.assignedById, 
      },
    });
  }

  async getMyTasks(userId: string) {
    const employee = await this.prisma.employee.findUnique({
      where: { userId: userId },
    });

    if (!employee) {
      throw new NotFoundException('Employee profile not found');
    }

    return this.prisma.task.findMany({
      where: { assignedToId: employee.id },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getAllTasks() {
    return this.prisma.task.findMany({
      include: { 
        assignedTo: { select: { fullName: true, roleTitle: true } },
        assignedBy: { select: { email: true } }
      },
      orderBy: { updatedAt: 'desc' }
    });
  }

  async submitTask(taskId: string, userId: string) {
    const employee = await this.prisma.employee.findUnique({ where: { userId } });
    
    const task = await this.prisma.task.findFirst({
      where: { id: taskId, assignedToId: employee?.id }
    });

    if (!task) throw new BadRequestException('Task not found or not assigned to you');

    return this.prisma.task.update({
      where: { id: taskId },
      data: { status: 'pending_approval' }
    });
  }

  async reviewSubmission(taskId: string, action: 'approve' | 'reject') {
    return this.prisma.task.update({
      where: { id: taskId },
      data: { 
        status: action === 'approve' ? 'completed' : 'in_progress' 
      }
    });
  }

  async reviewTask(taskId: string, reviewerUserId: string, reviewNote: string, rating: number) {
    const reviewer = await this.prisma.employee.findUnique({
      where: { userId: reviewerUserId },
    });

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
      data: {
        taskId: task.id,
        reviewedById: reviewer.id,
        reviewNote: reviewNote,
        rating: rating,
      },
    });
  }
}
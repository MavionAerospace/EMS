import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class ProjectsService {
  constructor(private prisma: PrismaService) {}

  async create(data: {
    name: string;
    description?: string;
    startDate?: string;
    endDate?: string;
    status?: string;
    managerId?: string;
    memberIds?: string[];
  }) {
    if (!data.name?.trim()) throw new BadRequestException('Project name is required');

    return this.prisma.project.create({
      data: {
        name: data.name.trim(),
        description: data.description || null,
        startDate: data.startDate ? new Date(data.startDate) : null,
        endDate: data.endDate ? new Date(data.endDate) : null,
        status: data.status || 'active',
        managerId: data.managerId || null,
        members: data.memberIds?.length
          ? {
              create: data.memberIds.map((employeeId) => ({ employeeId })),
            }
          : undefined,
      },
      include: {
        manager: { select: { id: true, fullName: true, roleTitle: true } },
        members: {
          include: {
            employee: { select: { id: true, fullName: true, roleTitle: true, email: true } },
          },
        },
      },
    });
  }

  async findAll(userId: string, role: string) {
    if (role === 'admin') {
      return this.prisma.project.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          manager: { select: { id: true, fullName: true, roleTitle: true } },
          members: {
            include: {
              employee: { select: { id: true, fullName: true, roleTitle: true } },
            },
          },
          tasks: { select: { id: true, status: true } },
        },
      });
    }

    // Employee: only projects where they are a member
    const employee = await this.prisma.employee.findUnique({ where: { userId } });
    if (!employee) return [];

    return this.prisma.project.findMany({
      where: {
        members: { some: { employeeId: employee.id } },
      },
      orderBy: { createdAt: 'desc' },
      include: {
        manager: { select: { id: true, fullName: true, roleTitle: true } },
        members: {
          include: {
            employee: { select: { id: true, fullName: true, roleTitle: true } },
          },
        },
        tasks: { select: { id: true, status: true } },
      },
    });
  }

  async findOne(id: string, userId: string, role: string) {
    const project = await this.prisma.project.findUnique({
      where: { id },
      include: {
        manager: { select: { id: true, fullName: true, roleTitle: true } },
        members: {
          include: {
            employee: { select: { id: true, fullName: true, roleTitle: true, email: true } },
          },
        },
        tasks: {
          orderBy: { createdAt: 'desc' },
          include: {
            assignees: {
              include: { employee: { select: { fullName: true } } },
            },
          },
        },
      },
    });

    if (!project) throw new NotFoundException('Project not found');

    if (role !== 'admin') {
      const employee = await this.prisma.employee.findUnique({ where: { userId } });
      if (!employee) throw new NotFoundException('Project not found');

      const isMember = project.members.some((m) => m.employeeId === employee.id);
      if (!isMember) throw new NotFoundException('Project not found');
    }

    return project;
  }

  async update(
    id: string,
    data: {
      name?: string;
      description?: string;
      startDate?: string;
      endDate?: string;
      status?: string;
      managerId?: string;
    },
  ) {
    const existing = await this.prisma.project.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Project not found');

    return this.prisma.project.update({
      where: { id },
      data: {
        name: data.name?.trim() || existing.name,
        description: data.description !== undefined ? data.description : existing.description,
        startDate: data.startDate ? new Date(data.startDate) : existing.startDate,
        endDate: data.endDate ? new Date(data.endDate) : existing.endDate,
        status: data.status || existing.status,
        managerId: data.managerId !== undefined ? data.managerId || null : existing.managerId,
      },
      include: {
        manager: { select: { id: true, fullName: true, roleTitle: true } },
        members: {
          include: {
            employee: { select: { id: true, fullName: true, roleTitle: true } },
          },
        },
      },
    });
  }

  async addMember(projectId: string, employeeId: string, role?: string) {
    return this.prisma.projectMember.upsert({
      where: { projectId_employeeId: { projectId, employeeId } },
      update: { role: role || null },
      create: { projectId, employeeId, role: role || null },
      include: {
        employee: { select: { id: true, fullName: true, roleTitle: true } },
      },
    });
  }

  async removeMember(projectId: string, employeeId: string) {
    return this.prisma.projectMember.deleteMany({
      where: { projectId, employeeId },
    });
  }

  async remove(id: string) {
    const existing = await this.prisma.project.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Project not found');
    return this.prisma.project.delete({ where: { id } });
  }
}

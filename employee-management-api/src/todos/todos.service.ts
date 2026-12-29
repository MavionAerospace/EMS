import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class TodosService {
  constructor(private prisma: PrismaService) {}

  async findAll(userId: string) {
    return this.prisma.todo.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(userId: string, text: string) {
    return this.prisma.todo.create({
      data: { text, userId },
    });
  }

  async update(userId: string, id: string, data: { text?: string; completed?: boolean }) {
    const todo = await this.prisma.todo.findFirst({
      where: { id, userId },
    });
    if (!todo) throw new NotFoundException('Todo not found');

    return this.prisma.todo.update({
      where: { id },
      data,
    });
  }

  async remove(userId: string, id: string) {
    const todo = await this.prisma.todo.findFirst({
      where: { id, userId },
    });
    if (!todo) throw new NotFoundException('Todo not found');

    return this.prisma.todo.delete({ where: { id } });
  }
}

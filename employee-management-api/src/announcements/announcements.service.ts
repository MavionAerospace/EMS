import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class AnnouncementsService {
  constructor(private prisma: PrismaService) {}

  async create(data: { title: string; content: string; date: string; time?: string; type: string }) {
    return this.prisma.announcement.create({
      data: {
        title: data.title,
        content: data.content,
        date: new Date(data.date),
        time: data.time,
        type: data.type,
      },
    });
  }

  async findAll() {
    return this.prisma.announcement.findMany({
      orderBy: { date: 'desc' },
    });
  }

  async remove(id: string) {
    return this.prisma.announcement.delete({ where: { id } });
  }

  // NEW: Check if today is a holiday
  async checkTodayHoliday() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    const holiday = await this.prisma.announcement.findFirst({
      where: {
        type: 'holiday',
        date: {
          gte: today,
          lt: tomorrow,
        },
      },
    });

    return { isHoliday: !!holiday, holidayTitle: holiday?.title || null };
  }

  async getUnreadCount(userId: string) {
    const total = await this.prisma.announcement.count();
    const read = await this.prisma.announcementRead.count({
      where: { userId }
    });
    return { count: total - read };
  }

  async markAllAsRead(userId: string) {
    const announcements = await this.prisma.announcement.findMany();
    const data = announcements.map(a => ({ announcementId: a.id, userId }));
    
    return this.prisma.announcementRead.createMany({
      data,
      skipDuplicates: true,
    });
  }
}
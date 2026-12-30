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

  // Count unread announcements + active/pending tasks assigned to this user
  async getUnreadCount(userId: string) {
    const totalAnnouncements = await this.prisma.announcement.count();
    const readAnnouncements = await this.prisma.announcementRead.count({
      where: { userId },
    });
    const unreadAnnouncements = Math.max(0, totalAnnouncements - readAnnouncements);

    // Count tasks assigned to this employee that are still pending/in_progress
    let unreadTasks = 0;
    const employee = await this.prisma.employee.findUnique({ where: { userId } });
    if (employee) {
      unreadTasks = await this.prisma.task.count({
        where: {
          status: { in: ['pending', 'in_progress'] },
          OR: [
            { assignedToId: employee.id },
            { assignees: { some: { employeeId: employee.id } } },
          ],
        },
      });
    }

    return { count: unreadAnnouncements + unreadTasks };
  }

  // Return recent announcements + recently assigned tasks for the notification dropdown
  async getRecentNotifications(userId: string) {
    const announcements = await this.prisma.announcement.findMany({
      orderBy: { date: 'desc' },
      take: 3,
    });

    let tasks: any[] = [];
    const employee = await this.prisma.employee.findUnique({ where: { userId } });
    if (employee) {
      tasks = await this.prisma.task.findMany({
        where: {
          status: { in: ['pending', 'in_progress'] },
          OR: [
            { assignedToId: employee.id },
            { assignees: { some: { employeeId: employee.id } } },
          ],
        },
        orderBy: { createdAt: 'desc' },
        take: 3,
      });
    }

    const items = [
      ...announcements.map((a) => ({
        id: a.id,
        kind: 'announcement',
        title: a.title,
        content: a.content,
        date: a.date,
      })),
      ...tasks.map((t) => ({
        id: t.id,
        kind: 'task',
        title: `New Task: ${t.title}`,
        content: t.description,
        date: t.createdAt || t.dueDate,
      })),
    ];

    items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    return items.slice(0, 6);
  }

  async markAllAsRead(userId: string) {
    const announcements = await this.prisma.announcement.findMany();
    const data = announcements.map((a) => ({ announcementId: a.id, userId }));

    return this.prisma.announcementRead.createMany({
      data,
      skipDuplicates: true,
    });
  }
}

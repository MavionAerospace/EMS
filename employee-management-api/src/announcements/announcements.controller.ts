import { Controller, Post, Body, Get, Delete, Param, UseGuards, Request } from '@nestjs/common';
import { AnnouncementsService } from './announcements.service.js';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';

@Controller('announcements')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class AnnouncementsController {
  constructor(private readonly announcementsService: AnnouncementsService) {}

  @Post()
  @Roles('admin')
  create(@Body() body: any) {
    return this.announcementsService.create(body);
  }

  @Get()
  @Roles('admin', 'employee', 'intern', 'special_employee')
  findAll() {
    return this.announcementsService.findAll();
  }

  @Get('today-holiday')
  @Roles('admin', 'employee', 'intern', 'special_employee')
  checkTodayHoliday() {
    return this.announcementsService.checkTodayHoliday();
  }

  @Get('unread-count')
  @Roles('admin', 'employee', 'intern', 'special_employee')
  getUnreadCount(@Request() req: any) {
    return this.announcementsService.getUnreadCount(req.user.userId);
  }

  @Get('recent')
  @Roles('admin', 'employee', 'intern', 'special_employee')
  getRecent(@Request() req: any) {
    return this.announcementsService.getRecentNotifications(req.user.userId);
  }

  @Post('mark-read')
  @Roles('admin', 'employee', 'intern', 'special_employee')
  markAllAsRead(@Request() req: any) {
    return this.announcementsService.markAllAsRead(req.user.userId);
  }

  @Delete(':id')
  @Roles('admin')
  remove(@Param('id') id: string) {
    return this.announcementsService.remove(id);
  }
}

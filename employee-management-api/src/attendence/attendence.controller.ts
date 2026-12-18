import { Controller, Post, Body, Get, Query, UseGuards, Request, Param } from '@nestjs/common';
import { AttendanceService } from './attendence.service.js'; // Make sure spelling matches your file
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';

@Controller('attendance')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  // 1. Updated route to accept the Location!
  @Post('self-clock-in')
  @Roles('employee', 'intern', 'special_employee', 'admin')
  selfClockIn(@Body('location') location: string, @Request() req: any) {
    return this.attendanceService.selfClockIn(req.user.userId, location);
  }
  @Get('today-status')
  @Roles('employee', 'intern', 'special_employee', 'admin')
  checkTodayStatus(@Request() req: any) {
    return this.attendanceService.checkTodayStatus(req.user.userId);
  }
    @Get('range')
  @Roles('special_employee', 'admin')
  getAttendanceRange(
    @Query('start') start: string,
    @Query('end') end: string
  ) {
    return this.attendanceService.getAttendanceRange(start, end);
  }
  @Get('pending-requests')
  @Roles('admin')
  getPendingAttendance() {
    return this.attendanceService.getPendingAttendance();
  }

  @Post(':id/review-attendance')
  @Roles('admin')
  reviewAttendance(
    @Param('id') id: string, 
    @Body('action') action: 'approve' | 'reject',
    @Request() req: any
  ) {
    return this.attendanceService.reviewAttendanceRequest(id, action, req.user.userId);
  }

  @Post('mark')
  @Roles('special_employee', 'admin')
  markAttendance(@Body() body: any, @Request() req: any) {
    return this.attendanceService.markAttendance({
      ...body,
      markedById: req.user.userId,
    });
  }

  @Get('daily')
  @Roles('special_employee', 'admin')
  getDailyAttendance(@Query('date') date: string) {
    const targetDate = date || new Date().toISOString().split('T')[0];
    return this.attendanceService.getDailyAttendance(targetDate);
  }

  @Get('employees')
  @Roles('special_employee', 'admin')
  async getAllEmployees() {
    return this.attendanceService.getAllEmployeesForAttendance();
  }
}
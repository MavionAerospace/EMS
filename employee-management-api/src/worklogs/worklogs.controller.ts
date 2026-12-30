import { Controller, Post, Body, Get, UseGuards, Request, Param, Patch, Query } from '@nestjs/common';
import { WorklogsService } from './worklogs.service.js';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';

@Controller('worklogs')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class WorklogsController {
  constructor(private readonly worklogsService: WorklogsService) {}

  @Post('submit')
  @Roles('employee', 'intern', 'special_employee', 'admin')
  submitLog(
    @Body('description') desc: string,
    @Body('taskTitle') taskTitle?: string,
    @Body('assignedBy') assignedBy?: string,
    @Body('remarks') remarks?: string,
    @Request() req?: any,
  ) {
    return this.worklogsService.submitLog(
      req.user.userId,
      desc,
      taskTitle,
      assignedBy,
      remarks,
    );
  }

  @Get('today-status')
  @Roles('employee', 'intern', 'special_employee', 'admin')
  checkTodayLog(@Request() req: any) {
    return this.worklogsService.checkTodayLog(req.user.userId);
  }

  @Patch(':id/review')
  @Roles('admin')
  reviewLog(@Param('id') id: string, @Body('status') status: 'approved' | 'rejected') {
    return this.worklogsService.reviewWorkLog(id, status);
  }

  @Get('my-logs')
  @Roles('employee', 'intern', 'special_employee', 'admin')
  getMyLogs(@Request() req: any) {
    return this.worklogsService.getMyLogs(req.user.userId);
  }

  @Get('all')
  @Roles('admin')
  getAllLogs() {
    return this.worklogsService.getAllLogs();
  }

  @Get('by-date')
  @Roles('admin', 'employee', 'intern', 'special_employee')
  getByDate(@Query('date') date: string) {
    const targetDate = date || new Date().toISOString().split('T')[0];
    return this.worklogsService.getLogsByDate(targetDate);
  }
}

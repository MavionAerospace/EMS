import {
  Controller, Post, Body, Get, UseGuards, Request, Param, Patch, Query,
  ForbiddenException, BadRequestException,
} from '@nestjs/common';
import { WorklogsService } from './worklogs.service.js';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';

const ALLOWED_EOD_EDITORS = ['accounts@mavionaerospace.com'];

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

  @Patch(':id')
  @Roles('admin', 'employee', 'intern', 'special_employee')
  async updateLogDetails(
    @Param('id') id: string,
    @Body() body: { taskTitle?: string; assignedBy?: string; description?: string; remarks?: string },
    @Request() req: any,
  ) {
    const email = (req.user.email || '').toLowerCase();
    const isAdmin = req.user.role === 'admin';
    const isAllowedEditor = ALLOWED_EOD_EDITORS.includes(email);

    if (!isAdmin && !isAllowedEditor) {
      throw new ForbiddenException('Not allowed to edit EOD reports');
    }

    if (
      body.taskTitle !== undefined && !body.taskTitle.trim() ||
      body.assignedBy !== undefined && !body.assignedBy.trim() ||
      body.description !== undefined && !body.description.trim() ||
      body.remarks !== undefined && !body.remarks.trim()
    ) {
      throw new BadRequestException('Fields cannot be empty');
    }

    return this.worklogsService.updateWorkLogDetails(id, body);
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

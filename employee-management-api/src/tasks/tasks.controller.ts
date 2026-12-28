import {
  Controller,
  Post,
  Body,
  Get,
  UseGuards,
  Request,
  Param,
} from '@nestjs/common';

import { TasksService } from './tasks.service.js';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';

@Controller('tasks')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post()
  @Roles('admin')
  createTask(@Body() body: any, @Request() req: any) {
    return this.tasksService.createTask({
      ...body,
      assignedById: req.user.userId,
    });
  }

  @Get('my-tasks')
  @Roles('employee', 'intern', 'special_employee', 'admin')
  getMyTasks(@Request() req: any) {
    return this.tasksService.getMyTasks(req.user.userId);
  }

  @Get('all')
  @Roles('admin')
  getAllTasks() {
    return this.tasksService.getAllTasks();
  }

  @Post(':id/submit')
  @Roles('employee', 'intern', 'special_employee', 'admin')
  submitTask(@Param('id') taskId: string, @Body() body: any, @Request() req: any) {
    return this.tasksService.submitTask(taskId, req.user.userId, body);
  }

  @Post(':id/update')
  @Roles('employee', 'intern', 'special_employee', 'admin')
  sendUpdate(
    @Param('id') taskId: string,
    @Body('message') message: string,
    @Request() req: any,
  ) {
    return this.tasksService.leadSendUpdate(taskId, req.user.userId, message);
  }

  @Post(':id/request-update')
  @Roles('admin')
  requestUpdate(@Param('id') taskId: string, @Request() req: any) {
    return this.tasksService.requestUpdate(taskId, req.user.userId);
  }

  @Post(':id/review')
  @Roles('admin')
  reviewTask(
    @Param('id') taskId: string,
    @Body('action') action: 'approve' | 'reject',
    @Body('feedback') feedback: string,
    @Request() req: any,
  ) {
    return this.tasksService.reviewSubmission(taskId, req.user.userId, action, feedback);
  }

  @Post(':id/mentor-review')
  @Roles('employee', 'admin')
  reviewInternTask(
    @Param('id') taskId: string,
    @Body('reviewNote') reviewNote: string,
    @Body('rating') rating: number,
    @Request() req: any,
  ) {
    return this.tasksService.reviewTask(taskId, req.user.userId, reviewNote, rating);
  }
}

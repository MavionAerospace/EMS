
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

  // CREATE TASK
  @Post()
  @Roles('admin')
  createTask(@Body() body: any, @Request() req: any) {
    return this.tasksService.createTask({
      ...body,
      assignedById: req.user.userId,
    });
  }

  // GET MY TASKS
  @Get('my-tasks')
  @Roles('employee', 'intern', 'special_employee', 'admin')
  getMyTasks(@Request() req: any) {
    return this.tasksService.getMyTasks(req.user.userId);
  }

  // GET ALL TASKS
  @Get('all')
  @Roles('admin')
  getAllTasks() {
    return this.tasksService.getAllTasks();
  }

  // SUBMIT TASK WITH COMPLETION DETAILS
  @Post(':id/submit')
  @Roles('employee', 'intern', 'special_employee', 'admin')
  submitTask(
    @Param('id') taskId: string,
    @Body() body: any,
    @Request() req: any,
  ) {
    return this.tasksService.submitTask(
      taskId,
      req.user.userId,
      body,
    );
  }

  // SEND PROGRESS UPDATE
  @Post(':id/update')
  @Roles('employee', 'intern', 'special_employee', 'admin')
  sendUpdate(
    @Param('id') taskId: string,
    @Body('message') message: string,
    @Request() req: any,
  ) {
    return this.tasksService.leadSendUpdate(
      taskId,
      req.user.userId,
      message,
    );
  }

  // REQUEST PROGRESS UPDATE
  @Post(':id/request-update')
  @Roles('admin')
  requestUpdate(
    @Param('id') taskId: string,
    @Request() req: any,
  ) {
    return this.tasksService.requestUpdate(
      taskId,
      req.user.userId,
    );
  }

  // APPROVE OR REJECT TASK
  @Post(':id/review')
  @Roles('admin')
  reviewTask(
    @Param('id') taskId: string,
    @Body('action') action: 'approve' | 'reject',
    @Body('feedback') feedback: string,
    @Request() req: any,
  ) {
    return this.tasksService.reviewSubmission(
      taskId,
      req.user.userId,
      action,
      feedback,
    );
  }

  // MENTOR REVIEW
  @Post(':id/mentor-review')
  @Roles('employee', 'admin')
  reviewInternTask(
    @Param('id') taskId: string,
    @Body('reviewNote') reviewNote: string,
    @Body('rating') rating: number,
    @Request() req: any,
  ) {
    return this.tasksService.reviewTask(
      taskId,
      req.user.userId,
      reviewNote,
      rating,
    );
  }
}

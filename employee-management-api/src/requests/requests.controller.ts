import { Controller, Post, Body, Get, Param, UseGuards, Request } from '@nestjs/common';
import { RequestsService } from './requests.service.js';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';

@Controller('requests')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class RequestsController {
  constructor(private readonly requestsService: RequestsService) {}

  @Post()
  @Roles('employee', 'intern', 'special_employee')
  createRequest(@Body() body: any, @Request() req: any) {
    return this.requestsService.createRequest(req.user.userId, body);
  }

  @Get('pending')
  @Roles('admin')
  getPending() {
    return this.requestsService.getPendingRequests();
  }

    @Post(':id/review')
  @Roles('admin')
  review(
    @Param('id') id: string, 
    @Body('action') action: 'approve' | 'reject',
    @Request() req: any
  ) {
    // Pass req.user.userId to the service
    return this.requestsService.reviewRequest(id, action, req.user.userId);
  }
    @Get('status')
  @Roles('employee', 'intern', 'special_employee')
  getStatus(@Request() req: any) {
    return this.requestsService.checkPendingRequest(req.user.userId);
  }
}
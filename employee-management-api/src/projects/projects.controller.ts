import {
  Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Request,
} from '@nestjs/common';
import { ProjectsService } from './projects.service.js';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';

@Controller('projects')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Post()
  @Roles('admin')
  create(@Body() body: any) {
    return this.projectsService.create(body);
  }

  @Get()
  @Roles('admin', 'employee', 'intern', 'special_employee')
  findAll(@Request() req: any) {
    return this.projectsService.findAll(req.user.userId, req.user.role);
  }

  @Get(':id')
  @Roles('admin', 'employee', 'intern', 'special_employee')
  findOne(@Param('id') id: string, @Request() req: any) {
    return this.projectsService.findOne(id, req.user.userId, req.user.role);
  }

  @Patch(':id')
  @Roles('admin')
  update(@Param('id') id: string, @Body() body: any) {
    return this.projectsService.update(id, body);
  }

  @Post(':id/updates')
  @Roles('admin', 'employee', 'intern', 'special_employee')
  addUpdate(@Param('id') id: string, @Body() body: any, @Request() req: any) {
    return this.projectsService.addUpdate(id, req.user.userId, req.user.role, body);
  }

  @Post(':id/members')
  @Roles('admin')
  addMember(@Param('id') id: string, @Body() body: { employeeId: string; role?: string }) {
    return this.projectsService.addMember(id, body.employeeId, body.role);
  }

  @Delete(':id/members/:employeeId')
  @Roles('admin')
  removeMember(@Param('id') id: string, @Param('employeeId') employeeId: string) {
    return this.projectsService.removeMember(id, employeeId);
  }

  @Delete(':id')
  @Roles('admin')
  remove(@Param('id') id: string) {
    return this.projectsService.remove(id);
  }
}

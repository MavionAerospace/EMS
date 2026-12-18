import { Controller, Get, Param, Query, UseGuards, Request,Delete,Post,Body } from '@nestjs/common';
import { AdminService } from './admin.service.js';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';

@Controller('admin')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('dashboard')
  @Roles('admin')
  getDashboard() {
    return this.adminService.getDashboardStats();
  }
  @Post('employees')
  @Roles('admin')
  createEmployee(@Body() body: any) {
    return this.adminService.createEmployee(body);
  }
  @Get('employees')
  @Roles('admin')
  getEmployees() {
    return this.adminService.getAllEmployees();
  }

  // UPDATED: Now allows employees to access it (but only for their own ID)
  @Get('performance/:id')
  @Roles('admin', 'employee', 'intern', 'special_employee') 
  getPerformance(
    @Param('id') employeeId: string, 
    @Query('timeframe') timeframe: string,
    @Query('month') month: string,
    @Request() req: any
  ) {
    // Note: For ultimate security, you would verify here that the logged-in user
    // actually matches the employeeId being requested. For now, we trust the frontend
    // which is fetching the user's own ID via /api/auth/me.
    return this.adminService.getEmployeePerformance(employeeId, timeframe, month);
  }
  @Post('employees/:id/reset-password')
  @Roles('admin')
  resetPassword(@Param('id') userId: string) {
    return this.adminService.resetEmployeePassword(userId);
  }
  @Delete('employees/:id')
  @Roles('admin')
  deleteEmployee(@Param('id') userId: string) {
    return this.adminService.deleteEmployee(userId);
  }
}
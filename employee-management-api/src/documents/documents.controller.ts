import { Controller, Post, Body, Get, Param, Delete, UseGuards } from '@nestjs/common';
import { DocumentsService } from './documents.service.js';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';

@Controller('documents')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Post('upload')
  @Roles('admin')
  upload(@Body() body: { employeeId: string; name: string; type: string; fileData: string }) {
    return this.documentsService.upload(body.employeeId, body.name, body.type, body.fileData);
  }

  @Get('employee/:id')
  @Roles('admin', 'employee', 'intern', 'special_employee')
  getEmployeeDocuments(@Param('id') employeeId: string) {
    return this.documentsService.getEmployeeDocuments(employeeId);
  }

  @Get('file/:id')
  @Roles('admin', 'employee', 'intern', 'special_employee')
  async getFile(@Param('id') id: string) {
    return this.documentsService.getDocumentFile(id);
  }

  @Delete(':id')
  @Roles('admin')
  delete(@Param('id') id: string) {
    return this.documentsService.deleteDocument(id);
  }
}
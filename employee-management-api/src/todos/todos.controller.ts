import {
  Controller, Get, Post, Patch, Delete, Param, Body, UseGuards, Req,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { TodosService } from './todos.service.js';

@Controller('todos')
@UseGuards(AuthGuard('jwt'))
export class TodosController {
  constructor(private todosService: TodosService) {}

  @Get()
  findAll(@Req() req: any) {
    return this.todosService.findAll(req.user.userId);
  }

  @Post()
  create(@Req() req: any, @Body() body: { text: string }) {
    return this.todosService.create(req.user.userId, body.text);
  }

  @Patch(':id')
  update(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.todosService.update(req.user.userId, id, body);
  }

  @Delete(':id')
  remove(@Req() req: any, @Param('id') id: string) {
    return this.todosService.remove(req.user.userId, id);
  }
}

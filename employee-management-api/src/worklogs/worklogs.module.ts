import { Module } from '@nestjs/common';
import { WorklogsService } from './worklogs.service.js';
import { WorklogsController } from './worklogs.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AttendenceModule } from '../attendence/attendence.module.js';
@Module({
  imports: [PrismaModule, AttendenceModule],
  controllers: [WorklogsController],
  providers: [WorklogsService],
})
export class WorklogsModule {}
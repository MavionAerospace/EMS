import { Module } from '@nestjs/common';
import { AttendanceController } from './attendence.controller.js';
import { AttendanceService } from './attendence.service.js';
import { PrismaModule } from '../prisma/prisma.module.js';
@Module({
  imports: [PrismaModule],
  controllers: [AttendanceController],
  providers: [AttendanceService],
   exports: [AttendanceService]
})
export class AttendenceModule {}

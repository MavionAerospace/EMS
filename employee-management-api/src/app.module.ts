import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { ConfigModule } from '@nestjs/config'; // <-- Add this
import {RequestsModule} from './requests/requests.module.js';
import { TodosModule } from './todos/todos.module.js';
import { AdminModule } from './admin/admin.module.js';
import { TasksModule } from './tasks/tasks.module.js';
import { AttendenceModule } from './attendence/attendence.module.js';
import { WorklogsModule } from './worklogs/worklogs.module.js';
import { AnnouncementsModule } from './announcements/announcements.module.js';
import { DocumentsModule } from './documents/documents.module.js';
import { ProjectsModule } from './projects/projects.module.js';
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }), // <-- Add this line!
    PrismaModule, 
    AuthModule,
     AdminModule,
     TasksModule,
     AttendenceModule,
     RequestsModule,
     WorklogsModule,
      TodosModule,
     AnnouncementsModule,
     DocumentsModule,
      ProjectsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

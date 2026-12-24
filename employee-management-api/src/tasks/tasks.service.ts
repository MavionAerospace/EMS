
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class TasksService {
  constructor(private prisma: PrismaService) {}

  // --------------------------------------------------
  // CREATE TASK
  // --------------------------------------------------

  async createTask(data: {
    title: string;
    description?: string;
    assigneeEmails: string[];
    leadEmail?: string;
    priority?: string;
    dueDate?: string;
    assignedById: string;
  }) {
    const emails = [...new Set(data.assigneeEmails || [])];

    if (!emails.length) {
      throw new BadRequestException('Select at least one employee');
    }

    const employees = await this.prisma.employee.findMany({
      where: { email: { in: emails } },
    });

    if (employees.length !== emails.length) {
      throw new NotFoundException('One or more employees not found');
    }

    const isGroupTask = employees.length > 1;

    let lead = null;

    if (isGroupTask) {
      if (!data.leadEmail) {
        throw new BadRequestException(
          'A team lead is required for group tasks',
        );
      }

      lead = employees.find(e => e.email === data.leadEmail);

      if (!lead) {
        throw new BadRequestException(
          'Team lead must be one of the selected employees',
        );
      }
       } else {
      // For an individual task, the assigned employee is also the lead.
      lead = employees[0];
    }

    const assignedTo = lead;
    return this.prisma.task.create({
      data: {
        title: data.title,
        description: data.description,
        priority: data.priority || 'medium',
        dueDate: data.dueDate ? new Date(data.dueDate) : null,

        assignedToId: assignedTo.id,
        leadId: lead?.id || null,

        assignedById: data.assignedById,

        assignees: {
          create: employees.map(employee => ({
            employeeId: employee.id,
            isLead: lead?.id === employee.id,
          })),
        },
      },

      include: {
        assignees: {
          include: {
            employee: true,
          },
        },
        lead: true,
        assignedBy: {
          include: {
            employee: {
              select: {
                fullName: true,
                roleTitle: true,
              },
            },
          },
        },
      },
    });
  }

  // --------------------------------------------------
  // ASSIGNER INFORMATION
  // --------------------------------------------------

  private getAssignerInclude() {
    return {
      assignedBy: {
        select: {
          id: true,
          email: true,
          employee: {
            select: {
              fullName: true,
              roleTitle: true,
              department: true,
            },
          },
        },
      },
    };
  }

  // --------------------------------------------------
  // GET MY TASKS
  // --------------------------------------------------

  async getMyTasks(userId: string) {
    const employee = await this.prisma.employee.findUnique({
      where: { userId },
    });

    if (!employee) {
      throw new NotFoundException('Employee profile not found');
    }

    return this.prisma.task.findMany({
      where: {
        assignees: {
          some: {
            employeeId: employee.id,
          },
        },
      },

      include: {
        assignees: {
          include: {
            employee: {
              select: {
                id: true,
                fullName: true,
                roleTitle: true,
                email: true,
              },
            },
          },
        },

        lead: true,

        ...this.getAssignerInclude(),

        updates: {
          orderBy: { createdAt: 'desc' },
          include: {
            employee: {
              select: {
                fullName: true,
                roleTitle: true,
              },
            },
          },
        },

        submissions: {
          orderBy: { createdAt: 'desc' },
          include: {
            submittedBy: {
              select: {
                fullName: true,
                roleTitle: true,
              },
            },
          },
        },
      },

      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  // --------------------------------------------------
  // GET ALL TASKS
  // --------------------------------------------------

  async getAllTasks() {
    return this.prisma.task.findMany({
      include: {
        assignedTo: {
          select: {
            fullName: true,
            roleTitle: true,
          },
        },

        lead: {
          select: {
            id: true,
            fullName: true,
            roleTitle: true,
            email: true,
          },
        },

        assignees: {
          include: {
            employee: {
              select: {
                id: true,
                fullName: true,
                email: true,
                roleTitle: true,
              },
            },
          },
        },

        ...this.getAssignerInclude(),

        updates: {
          orderBy: { createdAt: 'desc' },
          include: {
            employee: {
              select: {
                fullName: true,
                roleTitle: true,
              },
            },
          },
        },

        submissions: {
          orderBy: { createdAt: 'desc' },
          include: {
            submittedBy: {
              select: {
                fullName: true,
                roleTitle: true,
              },
            },
          },
        },
      },

      orderBy: {
        updatedAt: 'desc',
      },
    });
  }

  // --------------------------------------------------
  // SUBMIT TASK
  // --------------------------------------------------

  
async submitTask(
  taskId: string,
  userId: string,
  data: {
    summary: string;
    workCompleted: string;
    challenges?: string;
    contributions?: {
      employeeId: string;
      work: string;
    }[];
  },
) {
  const employee = await this.prisma.employee.findUnique({
    where: { userId },
  });

  if (!employee) {
    throw new NotFoundException('Employee profile not found');
  }

  const task = await this.prisma.task.findUnique({
    where: { id: taskId },
    include: {
      assignees: {
        include: {
          employee: {
            select: {
              id: true,
              fullName: true,
            },
          },
        },
      },
    },
  });

  if (!task) {
    throw new NotFoundException('Task not found');
  }

  const isAssigned = task.assignees.some(
    (a) => a.employeeId === employee.id,
  );

  if (!isAssigned) {
    throw new ForbiddenException('You are not assigned to this task');
  }

  const isGroupTask = task.assignees.length > 1;

  if (isGroupTask && task.leadId !== employee.id) {
    throw new ForbiddenException(
      'Only the team lead can submit the group task',
    );
  }

  if (task.status === 'completed') {
    throw new BadRequestException('This task is already completed');
  }

  if (task.status === 'pending_approval') {
    throw new BadRequestException(
      'This task is already awaiting approval',
    );
  }

  if (!data.summary?.trim() || !data.workCompleted?.trim()) {
    throw new BadRequestException(
      'Summary and completed work are required',
    );
  }

  let verifiedContributions: {
    employeeId: string;
    employeeName: string;
    work: string;
  }[] = [];

  if (isGroupTask) {
    if (!Array.isArray(data.contributions)) {
      throw new BadRequestException(
        'Every group member must provide their contribution',
      );
    }

    const submittedIds = data.contributions.map(
      (item) => item.employeeId,
    );

    const assignedIds = task.assignees.map(
      (item) => item.employeeId,
    );

    if (
      submittedIds.length !== assignedIds.length ||
      new Set(submittedIds).size !== assignedIds.length ||
      !assignedIds.every((id) => submittedIds.includes(id))
    ) {
      throw new BadRequestException(
        'Contributions must be provided for every assigned member',
      );
    }

    verifiedContributions = task.assignees.map((assignee) => {
      const contribution = data.contributions!.find(
        (item) => item.employeeId === assignee.employeeId,
      );

      if (!contribution?.work?.trim()) {
        throw new BadRequestException(
          `Contribution is required for ${assignee.employee.fullName}`,
        );
      }

      return {
        employeeId: assignee.employeeId,
        employeeName: assignee.employee.fullName,
        work: contribution.work.trim(),
      };
    });
  }

  return this.prisma.$transaction([
    this.prisma.taskSubmission.create({
      data: {
        taskId,
        submittedById: employee.id,
        summary: data.summary.trim(),
        workCompleted: data.workCompleted.trim(),
        challenges: data.challenges?.trim() || null,
        contributions: isGroupTask
          ? verifiedContributions
          : undefined,
      },
    }),

    this.prisma.task.update({
      where: { id: taskId },
      data: {
        status: 'pending_approval',
        updateRequested: false,
        feedback: null,
      },
    }),
  ]);
}

  // --------------------------------------------------
  // SEND PROGRESS UPDATE
  // --------------------------------------------------

  async leadSendUpdate(
    taskId: string,
    userId: string,
    message: string,
  ) {
    const employee = await this.prisma.employee.findUnique({
      where: { userId },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    if (!message?.trim()) {
      throw new BadRequestException('Update message is required');
    }

    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
      include: {
        assignees: true,
      },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    const isAssigned = task.assignees.some(
      a => a.employeeId === employee.id,
    );

    const isGroupTask = task.assignees.length > 1;

    if (!isAssigned || (isGroupTask && task.leadId !== employee.id)) {
      throw new ForbiddenException(
        'Only the assigned employee or group lead can send updates',
      );
    }

    return this.prisma.taskUpdate.create({
      data: {
        taskId,
        employeeId: employee.id,
        message,
        type: 'update',
      },
    });
  }

  // --------------------------------------------------
  // ADMIN REQUESTS UPDATE
  // --------------------------------------------------

  async requestUpdate(taskId: string, userId: string) {
    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    if (task.assignedById !== userId) {
      throw new ForbiddenException(
        'Only the original task assigner can request updates',
      );
    }

    if (task.status === 'completed') {
      throw new BadRequestException('Task is already completed');
    }

    return this.prisma.task.update({
      where: { id: taskId },
      data: {
        updateRequested: true,
      },
    });
  }

  // --------------------------------------------------
  // ADMIN APPROVES OR REJECTS SUBMISSION
  // --------------------------------------------------

 
async reviewSubmission(
  taskId: string,
  reviewerId: string,
  action: 'approve' | 'reject',
  feedback?: string,
) {
  if (!['approve', 'reject'].includes(action)) {
    throw new BadRequestException('Invalid review action');
  }

  if (action === 'reject' && !feedback?.trim()) {
    throw new BadRequestException(
      'Feedback is required when sending back a task',
    );
  }

  const task = await this.prisma.task.findUnique({
    where: { id: taskId },
    include: {
      submissions: {
        orderBy: {
          createdAt: 'desc',
        },
        include: {
          submittedBy: {
            select: {
              id: true,
              fullName: true,
              roleTitle: true,
            },
          },
        },
      },
    },
  });

  if (!task) {
    throw new NotFoundException('Task not found');
  }

  if (task.assignedById !== reviewerId) {
    throw new ForbiddenException(
      'Only the original task assigner can review this submission',
    );
  }

  if (task.status !== 'pending_approval') {
    throw new BadRequestException(
      'This task is not awaiting approval',
    );
  }

  if (!task.submissions.length) {
    throw new BadRequestException(
      'No task submission details were found',
    );
  }

  const updatedTask = await this.prisma.task.update({
    where: { id: taskId },
    data: {
      status: action === 'approve' ? 'completed' : 'in_progress',
      feedback: action === 'reject' ? feedback!.trim() : null,
      updateRequested: false,
    },
    include: {
      submissions: {
        orderBy: {
          createdAt: 'desc',
        },
        include: {
          submittedBy: {
            select: {
              id: true,
              fullName: true,
              roleTitle: true,
            },
          },
        },
      },
      assignees: {
        include: {
          employee: {
            select: {
              id: true,
              fullName: true,
              roleTitle: true,
            },
          },
        },
      },
    },
  });

  return updatedTask;
}

  // --------------------------------------------------
  // MENTOR REVIEW
  // --------------------------------------------------

  async reviewTask(
    taskId: string,
    reviewerUserId: string,
    reviewNote: string,
    rating: number,
  ) {
    const reviewer = await this.prisma.employee.findUnique({
      where: { userId: reviewerUserId },
    });

    if (!reviewer) {
      throw new NotFoundException('Reviewer profile not found');
    }

    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
      include: { assignedTo: true },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    if (task.assignedTo.mentorId !== reviewer.id) {
      throw new ForbiddenException(
        'You are not the mentor for this intern',
      );
    }

    return this.prisma.taskReview.create({
      data: {
        taskId: task.id,
        reviewedById: reviewer.id,
        reviewNote,
        rating,
      },
    });
  }
}

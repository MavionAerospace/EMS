import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class DocumentsService {
  constructor(private prisma: PrismaService) {}

  async upload(employeeId: string, name: string, type: string, fileData: string) {
    return this.prisma.document.create({
      data: { employeeId, name, type, fileData },
    });
  }

  async getEmployeeDocuments(employeeId: string) {
    return this.prisma.document.findMany({
      where: { employeeId },
      select: {
        id: true,
        name: true,
        type: true,
        uploadedAt: true,
      },
    });
  }

  async getDocumentFile(id: string) {
    const doc = await this.prisma.document.findUnique({ where: { id } });
    if (!doc) throw new NotFoundException('Document not found');
    return doc;
  }

  async deleteDocument(id: string) {
    return this.prisma.document.delete({ where: { id } });
  }
}
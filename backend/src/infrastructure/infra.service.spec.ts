import { Test, TestingModule } from '@nestjs/testing'
import { InfrastructureService } from './infrastructure.service'
import { PrismaService } from '../prisma/prisma.service'
import { AuditService } from '../audit/audit.service'
import { BadRequestException } from '@nestjs/common'

describe('InfrastructureService', () => {
  let service: InfrastructureService
  let auditService: AuditService

  const mockPrisma = {
    server: {
      findMany: jest.fn().mockResolvedValue([]),
    },
  }

  const mockAudit = {
    logAction: jest.fn().mockResolvedValue({}),
  }

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InfrastructureService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: AuditService, useValue: mockAudit },
      ],
    }).compile()

    service = module.get<InfrastructureService>(InfrastructureService)
    auditService = module.get<AuditService>(AuditService)
  })

  it('should be defined', () => {
    expect(service).toBeDefined()
  })

  it('should throw BadRequestException for command injection patterns in restartContainer', async () => {
    await expect(service.restartContainer('nginx; rm -rf /')).rejects.toThrow(BadRequestException)
    await expect(service.restartContainer('api-server && whoami')).rejects.toThrow(BadRequestException)
  })

  it('should accept secure container IDs/names in restartContainer', async () => {
    const res = await service.restartContainer('opspilot-api')
    expect(res.success).toBe(true)
  })
})

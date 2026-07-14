import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import * as bcrypt from 'bcryptjs'
import { PrismaService } from '../prisma/prisma.service'
import { AuditService } from '../audit/audit.service'

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService, private jwt: JwtService, private audit: AuditService) {}

  async register(email: string, name: string, password: string, orgName: string) {
    const existing = await this.prisma.user.findUnique({ where: { email } })
    if (existing) throw new ConflictException('Email already in use')

    const hash = await bcrypt.hash(password, 12)
    const slug = orgName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')

    const org = await this.prisma.organization.create({ data: { name: orgName, slug } })
    const user = await this.prisma.user.create({
      data: {
        email, name, passwordHash: hash,
        memberships: { create: { organizationId: org.id, role: 'ORG_ADMIN' } }
      }
    })

    return this.generateTokens(user.id, org.id)
  }

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email }, include: { memberships: { include: { organization: true } } } })
    if (!user || !user.passwordHash) throw new UnauthorizedException('Invalid credentials')

    const valid = await bcrypt.compare(password, user.passwordHash)
    if (!valid) throw new UnauthorizedException('Invalid credentials')

    const membership = user.memberships[0]
    return this.generateTokens(user.id, membership?.organizationId)
  }

  async logout(userId: string, orgId: string, ipAddress?: string) {
    if (orgId) {
      await this.audit.logAction(orgId, userId, 'auth.logout', 'session', undefined, ipAddress)
    }
    return { success: true }
  }

  private generateTokens(userId: string, orgId?: string) {
    const payload = { sub: userId, orgId }
    return {
      accessToken: this.jwt.sign(payload),
      refreshToken: this.jwt.sign(payload, { expiresIn: '7d', secret: process.env.JWT_REFRESH_SECRET }),
    }
  }
}

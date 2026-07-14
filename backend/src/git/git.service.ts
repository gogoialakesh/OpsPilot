import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import axios from 'axios'
import { AuditService } from '../audit/audit.service'

@Injectable()
export class GitService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  async getGitIntegration(orgId: string) {
    return this.prisma.gitIntegration.findFirst({
      where: { organizationId: orgId },
    })
  }

  async connectGit(orgId: string, username: string) {
    if (!username || !username.trim()) {
      throw new BadRequestException('GitHub username is required')
    }

    try {
      // 1. Verify user exists on GitHub by fetching public profile details
      const profileRes = await axios.get(`https://api.github.com/users/${username}`, {
        headers: { 'User-Agent': 'OpsPilot-App' }
      })
      const profile = profileRes.data

      // 2. Fetch public repositories
      const reposRes = await axios.get(`https://api.github.com/users/${username}/repos?sort=updated&per_page=10`, {
        headers: { 'User-Agent': 'OpsPilot-App' }
      })
      const githubRepos = reposRes.data

      // 3. Find or create the GitIntegration
      // Wait, in schema, GitIntegration does not have a unique index on organizationId_provider,
      // but let's check if there is an existing one for this org.
      let integration = await this.prisma.gitIntegration.findFirst({
        where: { organizationId: orgId, provider: 'GITHUB' }
      })

      if (integration) {
        integration = await this.prisma.gitIntegration.update({
          where: { id: integration.id },
          data: { accessToken: username } // Save username in accessToken field
        })
      } else {
        integration = await this.prisma.gitIntegration.create({
          data: {
            provider: 'GITHUB',
            accessToken: username,
            organizationId: orgId,
          }
        })
      }

      // 4. Update the repositories stored in database
      // Delete old repository records first
      await this.prisma.repository.deleteMany({
        where: { gitIntegrationId: integration.id }
      })

      // Create new repository snapshots from GitHub API
      const createdRepos = []
      for (const r of githubRepos) {
        const repo = await this.prisma.repository.create({
          data: {
            externalId: String(r.id),
            name: r.name,
            fullName: r.full_name,
            url: r.html_url,
            isPrivate: r.private,
            defaultBranch: r.default_branch || 'main',
            stars: r.stargazers_count || 0,
            language: r.language || 'TypeScript',
            gitIntegrationId: integration.id,
          }
        })
        createdRepos.push(repo)
      }

      return {
        success: true,
        username: profile.login,
        avatar: profile.avatar_url,
        reposCount: createdRepos.length,
        repositories: createdRepos,
      }
    } catch (err: any) {
      throw new BadRequestException(err.response?.data?.message || 'GitHub user not found or rate limit exceeded.')
    }
  }

  async getRepositories(orgId: string) {
    const integration = await this.getGitIntegration(orgId)
    if (!integration) {
      return []
    }

    const repos = await this.prisma.repository.findMany({
      where: { gitIntegrationId: integration.id },
      include: { deployments: { orderBy: { createdAt: 'desc' }, take: 5 } }
    })

    return repos
  }

  async triggerDeployment(repoId: string, branch: string, userId: string, orgId: string) {
    const repo = await this.prisma.repository.findFirst({
      where: {
        id: repoId,
        gitIntegration: {
          organizationId: orgId,
        },
      },
    })
    if (!repo) throw new NotFoundException('Repository not found')

    const user = await this.prisma.user.findUnique({ where: { id: userId } })
    const userEmail = user?.email || 'admin@acme.com'

    const sha = Math.random().toString(36).substring(2, 9) + Math.random().toString(36).substring(2, 9)
    const deployment = await this.prisma.deployment.create({
      data: {
        environment: 'Production',
        status: 'SUCCESS',
        branch,
        commitSha: sha,
        commitMessage: `Manual build triggered via OpsPilot Console`,
        triggeredBy: userEmail,
        duration: Math.floor(Math.random() * 45) + 15,
        repositoryId: repoId,
      }
    })

    await this.audit.logAction(orgId, userId, 'DEPLOYMENT_TRIGGERED', 'repository', repoId)

    return deployment
  }
}

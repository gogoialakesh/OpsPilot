import { createParamDecorator, ExecutionContext } from '@nestjs/common'

export const OrgId = createParamDecorator((_: unknown, ctx: ExecutionContext) => {
  const req = ctx.switchToHttp().getRequest()
  return req.user?.organizationId
})

export const UserId = createParamDecorator((_: unknown, ctx: ExecutionContext) => {
  const req = ctx.switchToHttp().getRequest()
  return req.user?.userId
})

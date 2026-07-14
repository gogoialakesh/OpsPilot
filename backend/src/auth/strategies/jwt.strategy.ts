import { Injectable } from '@nestjs/common'
import { PassportStrategy } from '@nestjs/passport'
import { ExtractJwt, Strategy } from 'passport-jwt'

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: (() => {
        if (!process.env.JWT_SECRET) {
          if (process.env.NODE_ENV === 'production') {
            throw new Error('JWT_SECRET env variable is required in production mode!')
          }
          return 'dev-secret'
        }
        return process.env.JWT_SECRET
      })(),
    })
  }

  async validate(payload: { sub: string; orgId: string }) {
    return { userId: payload.sub, organizationId: payload.orgId }
  }
}

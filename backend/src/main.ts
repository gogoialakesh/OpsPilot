import helmet from 'helmet'
import { NestFactory } from '@nestjs/core'
import { ValidationPipe } from '@nestjs/common'
import { AppModule } from './app.module'

async function bootstrap() {
  const app = await NestFactory.create(AppModule)

  app.use(helmet())
  app.setGlobalPrefix('api')
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }))

  app.use((req: any, res: any, next: any) => {
    const start = Date.now()
    res.on('finish', () => {
      const duration = Date.now() - start
      console.log(JSON.stringify({
        level: 'info',
        message: `${req.method} ${req.originalUrl} - ${res.statusCode}`,
        context: 'HttpRequest',
        durationMs: duration,
        ip: req.ip,
        timestamp: new Date().toISOString(),
      }))
    })
    next()
  })

  const isProduction = process.env.NODE_ENV === 'production'
  app.enableCors({
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      const allowedOrigins = [
        process.env.FRONTEND_URL || 'http://localhost:3000',
      ]
      if (!origin || allowedOrigins.includes(origin) || (!isProduction && (origin.startsWith('http://localhost') || origin.startsWith('http://127.0.0.1')))) {
        callback(null, true)
      } else {
        callback(null, false)
      }
    },
    credentials: true,
  })



  const port = process.env.PORT || 3001
  await app.listen(port)
  console.log(`🚀 OpsPilot API running on http://localhost:${port}/api`)
}

bootstrap()

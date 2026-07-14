import { Injectable } from '@nestjs/common'
import { execSync } from 'child_process'

@Injectable()
export class IntegrationsService {
  getIntegrations() {
    const list: any[] = []

    // 1. Check Docker Containers
    let dockerContainers: { name: string; image: string; ports: string }[] = []
    try {
      const output = execSync('docker ps --format "{{.Names}}|{{.Image}}|{{.Ports}}"').toString()
      const lines = output.trim().split('\n').filter(Boolean)
      dockerContainers = lines.map(line => {
        const [name, image, ports] = line.split('|')
        return { name, image, ports }
      })
    } catch {
      // Docker daemon might be off
    }

    // 2. Check Native Processes (PS)
    let nativeProcessOutput = ''
    try {
      nativeProcessOutput = execSync('ps -A -o comm').toString()
    } catch {
      // ps command failed
    }

    // --- IDENTIFY POSTGRESQL ---
    const postgresDocker = dockerContainers.filter(c => c.image.includes('postgres'))
    const postgresNative = nativeProcessOutput.includes('postgres')
    const hasPostgres = postgresDocker.length > 0 || postgresNative

    list.push({
      id: 'postgres',
      name: 'PostgreSQL',
      status: hasPostgres ? 'CONNECTED' : 'DISCONNECTED',
      type: 'Database',
      icon: 'database',
      details: hasPostgres
        ? [
            postgresNative ? 'Native Instance: Running on port 5432 (PostgreSQL 18)' : null,
            postgresDocker.length > 0
              ? `Docker Instances (${postgresDocker.length}): ` + postgresDocker.map(c => `${c.name} (${c.ports.split(',')[0] || '5432'})`).join(', ')
              : null,
          ].filter(Boolean).join(' | ')
        : 'No active instances found on port 5432 or Docker.',
    })

    // --- IDENTIFY REDIS ---
    const redisDocker = dockerContainers.filter(c => c.image.includes('redis'))
    const redisNative = nativeProcessOutput.includes('redis-server')
    const hasRedis = redisDocker.length > 0 || redisNative

    list.push({
      id: 'redis',
      name: 'Redis',
      status: hasRedis ? 'CONNECTED' : 'DISCONNECTED',
      type: 'Database',
      icon: 'server',
      details: hasRedis
        ? [
            redisNative ? 'Native Instance: Running on port 6379' : null,
            redisDocker.length > 0
              ? `Docker Instances (${redisDocker.length}): ` + redisDocker.map(c => `${c.name} (${c.ports.split(',')[0] || '6379'})`).join(', ')
              : null,
          ].filter(Boolean).join(' | ')
        : 'No active Redis instances found.',
    })

    // --- IDENTIFY MONGODB ---
    const mongoDocker = dockerContainers.filter(c => c.image.includes('mongo'))
    const mongoNative = nativeProcessOutput.includes('mongod')
    const hasMongo = mongoDocker.length > 0 || mongoNative

    list.push({
      id: 'mongodb',
      name: 'MongoDB',
      status: hasMongo ? 'CONNECTED' : 'DISCONNECTED',
      type: 'Database',
      icon: 'database',
      details: hasMongo
        ? [
            mongoNative ? 'Native Instance: Running on port 27017 (Homebrew Community Server)' : null,
            mongoDocker.length > 0
              ? `Docker Instances (${mongoDocker.length}): ` + mongoDocker.map(c => `${c.name}`).join(', ')
              : null,
          ].filter(Boolean).join(' | ')
        : 'No active MongoDB instances found.',
    })

    // --- IDENTIFY QDRANT (VECTOR DB) ---
    const qdrantDocker = dockerContainers.filter(c => c.image.includes('qdrant'))
    const hasQdrant = qdrantDocker.length > 0

    list.push({
      id: 'qdrant',
      name: 'Qdrant Vector DB',
      status: hasQdrant ? 'CONNECTED' : 'DISCONNECTED',
      type: 'Database',
      icon: 'database',
      details: hasQdrant
        ? `Docker Instances (${qdrantDocker.length}): ` + qdrantDocker.map(c => `${c.name} (${c.ports.split(',')[0] || '6333'})`).join(', ')
        : 'No active Qdrant instances found.',
    })

    // --- IDENTIFY MINIO (S3 STORAGE) ---
    const minioDocker = dockerContainers.filter(c => c.image.includes('minio'))
    const hasMinio = minioDocker.length > 0

    list.push({
      id: 'minio',
      name: 'MinIO Object Storage',
      status: hasMinio ? 'CONNECTED' : 'DISCONNECTED',
      type: 'Storage',
      icon: 'hard-drive',
      details: hasMinio
        ? `Docker Instances (${minioDocker.length}): ` + minioDocker.map(c => `${c.name} (${c.ports.split(',')[0] || '9000'})`).join(', ')
        : 'No active MinIO instances found.',
    })

    // --- DOCKER DAEMON STATUS ---
    let dockerStatus = 'DISCONNECTED'
    try {
      execSync('docker info')
      dockerStatus = 'CONNECTED'
    } catch {}

    list.push({
      id: 'docker',
      name: 'Docker Daemon',
      status: dockerStatus,
      type: 'Platform',
      icon: 'layers',
      details: dockerStatus === 'CONNECTED'
        ? `Daemon is online. Detected ${dockerContainers.length} active running containers.`
        : 'Could not communicate with Docker desktop socket.',
    })

    return list
  }
}

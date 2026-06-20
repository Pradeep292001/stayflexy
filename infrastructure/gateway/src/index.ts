import dotenv from 'dotenv'
import path from 'path'
dotenv.config({ path: path.join(__dirname, '../../../.env') })

import http from 'http'
import { Server as SocketIOServer } from 'socket.io'
import { createGatewayApp } from './app'
import { loadGatewayConfig } from './config'
import Redis from 'ioredis'

async function main(): Promise<void> {
  const config = loadGatewayConfig()

  const redis = new Redis(process.env['REDIS_URL'] ?? 'redis://localhost:6379', {
    maxRetriesPerRequest: 3,
    lazyConnect: false,
  })

  await redis.ping()
  console.log('[api-gateway] Redis connection established')

  const app = createGatewayApp(config, redis)

  // Create HTTP server so Socket.IO can share the same port
  const server = http.createServer(app)

  // --- Socket.IO WebSocket Server ---
  const io = new SocketIOServer(server, {
    cors: {
      origin: config.cors.origins.includes('*') ? '*' : config.cors.origins,
      methods: ['GET', 'POST'],
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  })

  io.on('connection', (socket) => {
    const orgId = socket.handshake.query['organizationId'] as string | undefined
    const hotelId = socket.handshake.query['hotelId'] as string | undefined

    console.log(`[ws] Client connected: ${socket.id} (org=${orgId}, hotel=${hotelId})`)

    // Join a tenant-scoped room for targeted broadcasts
    if (orgId && hotelId) {
      const room = `tenant:${orgId}:${hotelId}`
      void socket.join(room)
    }

    // Handle channel subscriptions
    socket.on('subscribe', (data: { channel?: string }) => {
      if (data?.channel) {
        void socket.join(data.channel)
        console.log(`[ws] ${socket.id} subscribed to ${data.channel}`)
      }
    })

    socket.on('unsubscribe', (data: { channel?: string }) => {
      if (data?.channel) {
        void socket.leave(data.channel)
        console.log(`[ws] ${socket.id} unsubscribed from ${data.channel}`)
      }
    })

    // Relay events from client to tenant room
    socket.on('events', (event: any) => {
      if (orgId && hotelId) {
        const room = `tenant:${orgId}:${hotelId}`
        socket.to(room).emit('events', event)
      }
    })

    socket.on('disconnect', (reason) => {
      console.log(`[ws] Client disconnected: ${socket.id} (${reason})`)
    })
  })

  console.log('[api-gateway] Socket.IO WebSocket server attached')

  server.listen(config.port, () => {
    console.log(
      `[api-gateway] Listening on port ${config.port} in ${config.environment} mode`
    )
  })

  const shutdown = async (signal: string): Promise<void> => {
    console.log(`[api-gateway] Received ${signal}, shutting down gracefully`)
    server.close(() => {
      redis.disconnect()
      process.exit(0)
    })
    // Force exit after 10s if graceful shutdown stalls
    setTimeout(() => {
      console.error('[api-gateway] Forced shutdown after timeout')
      process.exit(1)
    }, 10000)
  }

  process.on('SIGTERM', () => {
    void shutdown('SIGTERM')
  })
  process.on('SIGINT', () => {
    void shutdown('SIGINT')
  })
}

main().catch((error) => {
  console.error('[api-gateway] Startup failed:', error)
  process.exit(1)
})

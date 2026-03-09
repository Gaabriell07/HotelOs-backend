import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

// WebSocket events emitted to clients
export const WS_EVENTS = {
  // Server → Clients
  ROOM_STATUS_CHANGED: 'room:status_changed',  // a room changed state
  ROOMS_UPDATED:       'rooms:updated',         // bulk room update
  STAY_STARTED:        'stay:started',          // check-in completed
  STAY_ENDED:          'stay:ended',            // check-out completed

  // Client → Server
  JOIN_DASHBOARD:      'dashboard:join',
};

@WebSocketGateway({
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    credentials: true,
  },
  namespace: '/hotel',
})
export class HotelGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private logger = new Logger('HotelGateway');
  private connectedClients = new Map<string, string>(); // socketId → userName

  constructor(private jwtService: JwtService) {}

  afterInit() {
    this.logger.log('🔌 WebSocket Gateway initialized');
  }

  // ──────────────────────────────────────────
  // Connection lifecycle
  // ──────────────────────────────────────────
  handleConnection(client: Socket) {
    try {
      const token =
        client.handshake.auth?.token ||
        client.handshake.headers?.authorization?.replace('Bearer ', '');

      if (!token) {
        client.disconnect();
        return;
      }

      const payload = this.jwtService.verify(token);
      this.connectedClients.set(client.id, payload.name);
      this.logger.log(`✅ Client connected: ${payload.name} (${client.id})`);

      // Put client into the main dashboard room
      client.join('dashboard');
    } catch {
      this.logger.warn(`❌ Unauthorized WS connection: ${client.id}`);
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    const name = this.connectedClients.get(client.id) || 'unknown';
    this.connectedClients.delete(client.id);
    this.logger.log(`🔴 Client disconnected: ${name} (${client.id})`);
  }

  // ──────────────────────────────────────────
  // Emit methods (called by services)
  // ──────────────────────────────────────────

  /**
   * Broadcast a room status change to all connected receptionists.
   * Called by StaysService after check-in, check-out, or cleaning done.
   */
  emitRoomStatusChange(payload: {
    roomId: string;
    roomNumber: string;
    status: string;
    stay: {
      id: string;
      guestName: string;
      checkInAt: Date;
      estimatedCheckOutAt: Date;
      reservedHours: number;
    } | null;
  }) {
    this.server
      .to('dashboard')
      .emit(WS_EVENTS.ROOM_STATUS_CHANGED, payload);

    this.logger.log(
      `📡 Emitted ${WS_EVENTS.ROOM_STATUS_CHANGED} — Room ${payload.roomNumber} → ${payload.status}`,
    );
  }

  // ──────────────────────────────────────────
  // Handlers (client → server)
  // ──────────────────────────────────────────
  @SubscribeMessage(WS_EVENTS.JOIN_DASHBOARD)
  handleJoinDashboard(client: Socket) {
    client.join('dashboard');
    return { event: 'joined', data: 'Connected to dashboard room' };
  }

  // Utility: how many receptionists are online
  getConnectedCount(): number {
    return this.connectedClients.size;
  }
}

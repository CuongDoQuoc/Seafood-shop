import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtPayload } from '../common/interfaces/jwt-payload.interface';

export const ADMIN_ROOM = 'admin';

/**
 * Socket.io gateway for real-time admin/staff notifications.
 *
 * Namespace: default "/" (documented in the final report for the frontend).
 * Auth: client passes a JWT in `socket.handshake.auth.token`. On connect we
 * verify it; if the role is "staff" or "admin" the socket joins the
 * "admin" room and receives `order:new` / `stock:low` events. Customer
 * sockets (or unauthenticated ones) connect fine but are not joined to
 * any room and receive nothing.
 */
@WebSocketGateway({
  cors: {
    origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : true,
    credentials: true,
  },
})
export class NotificationsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(NotificationsGateway.name);

  @WebSocketServer()
  server!: Server;

  constructor(private readonly jwtService: JwtService) {}

  handleConnection(client: Socket) {
    try {
      const token =
        client.handshake.auth?.token ||
        (client.handshake.headers?.authorization || '').replace('Bearer ', '');

      if (!token) {
        this.logger.debug(`Socket ${client.id} connected without token (customer/anonymous)`);
        return;
      }

      const payload = this.jwtService.verify<JwtPayload>(token);

      if (payload.role === 'staff' || payload.role === 'admin') {
        client.join(ADMIN_ROOM);
        this.logger.log(`Socket ${client.id} (${payload.role}) joined admin room`);
      }
    } catch (err) {
      this.logger.warn(`Socket ${client.id} sent an invalid token: ${(err as Error).message}`);
      // Do not throw - just leave the socket unauthenticated/unroomed.
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.debug(`Socket ${client.id} disconnected`);
  }

  emitNewOrder(payload: { orderId: string; code: string; total: number; createdAt: Date }) {
    this.server.to(ADMIN_ROOM).emit('order:new', payload);
  }

  emitLowStock(payload: {
    productId: string;
    productName: string;
    stock: number;
    message: string;
  }) {
    this.server.to(ADMIN_ROOM).emit('stock:low', payload);
  }
}

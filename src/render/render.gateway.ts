import { Logger } from '@nestjs/common';
import {
  OnGatewayConnection,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { CognitoTokenVerifier } from '@src/auth/services/cognito-token-verifier.service';
import {
  RENDER_SOCKET_NAMESPACE,
  RENDER_UPDATE_EVENT,
  renderSocketAllowedOrigins,
  userRoom,
} from '@src/render/consts/render-socket.const';
import { RenderEventDto } from '@src/render/dtos/render-event.dto';
import { UserService } from '@src/user/user.service';

/**
 * Authenticated Socket.IO channel for render status updates. Clients connect to
 * the `/renders` namespace with their Cognito access token and are joined to a
 * private per-user room; only the render's owner receives its updates.
 */
@WebSocketGateway({
  namespace: RENDER_SOCKET_NAMESPACE,
  // Auth is bearer-token based (handshake auth/header), never cookies, so
  // credentialed CORS is deliberately not enabled.
  cors: { origin: renderSocketAllowedOrigins },
})
export class RenderGateway implements OnGatewayConnection {
  private readonly logger = new Logger(RenderGateway.name);

  @WebSocketServer()
  private readonly server: Server;

  constructor(
    private readonly tokenVerifier: CognitoTokenVerifier,
    private readonly userService: UserService
  ) {}

  public async handleConnection(client: Socket): Promise<void> {
    try {
      const token = this.extractToken(client);

      if (!token) {
        throw new Error('missing access token');
      }

      const payload =
        await this.tokenVerifier.verifyAccessToken(token);
      const user = await this.userService.findAuthUserByCognitoId(
        payload.sub
      );

      client.data.userId = user.id;
      await client.join(userRoom(user.id));
    } catch (error) {
      this.logger.debug(
        `Rejected socket ${client.id}: ${(error as Error).message}`
      );
      client.disconnect(true);
    }
  }

  public emitRenderUpdate(
    userId: number,
    payload: RenderEventDto
  ): void {
    this.server
      .to(userRoom(userId))
      .emit(RENDER_UPDATE_EVENT, payload);
  }

  /**
   * Accepts the token from the Socket.IO `auth` payload or the Authorization
   * header only — never the query string, where tokens end up in proxy and
   * access logs.
   */
  private extractToken(client: Socket): string | undefined {
    const authToken = client.handshake.auth?.token;

    if (typeof authToken === 'string' && authToken) {
      return this.stripBearer(authToken);
    }

    const header = client.handshake.headers.authorization;

    if (typeof header === 'string' && header) {
      return this.stripBearer(header);
    }

    return undefined;
  }

  private stripBearer(value: string): string {
    return value.startsWith('Bearer ') ? value.slice(7) : value;
  }
}

import { ExecutionContext } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

export class CognitoJwtGuard extends AuthGuard('cognitoJwtStrategy') {
  public override getRequest(context: ExecutionContext) {
    return context.switchToHttp().getRequest();
  }
}

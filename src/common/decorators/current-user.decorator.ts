import { createParamDecorator, ExecutionContext } from '@nestjs/common';

// @CurrentUser() injects the authenticated user from the request
// Usage: someMethod(@CurrentUser() user: { id, email, name })
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);

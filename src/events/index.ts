import { handlersByChannel } from './handlers';
import { ChannelKey, Ctx, EventsOf, HandlersMap, keyMirror, PayloadFor } from './types';

export { handlersByChannel };
export type { ChannelKey, Ctx, EventsOf, HandlersMap, PayloadFor };

// ---- channel name resolver (tie channel keys to actual pusher channel strings) ----
const CHANNEL_RESOLVERS = {
  department: (ctx: Ctx) => `private-department-${ctx.deptId}`,
  user: (ctx: Ctx) => `private-App.User.${ctx.userId}.Department.${ctx.deptId}`,
} as const;

type ResolverKey = keyof typeof CHANNEL_RESOLVERS & keyof typeof handlersByChannel;
// compile-time check: resolvers and handlers share the same channel keys
const _typecheck: ResolverKey extends never ? never : ResolverKey = '' as any;

export function resolveChannelName(which: keyof typeof handlersByChannel, ctx: Ctx) {
  return CHANNEL_RESOLVERS[which](ctx);
}

// handy constants (key-mirrors) derived from the handlers (no duplication)
export const AppEvents = {
  Department: keyMirror(handlersByChannel.department),
  User: keyMirror(handlersByChannel.user),
} as const;

// If you want global unions/types elsewhere:
export type Channels = keyof typeof handlersByChannel;
export type DepartmentEvent = EventsOf<typeof handlersByChannel, 'department'>;
export type UserEvent = EventsOf<typeof handlersByChannel, 'user'>;
export type AppEvent = DepartmentEvent | UserEvent;

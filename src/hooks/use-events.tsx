import { usePusher } from '@/components/PusherProvider';
import type { Ctx } from '@/events';
import { handlersByChannel, resolveChannelName } from '@/events';
import type { Channel } from 'pusher-js';
import { useEffect, useRef } from 'react';

type Options = {
  userId?: number | string | null;
  activeDepartmentId?: number | string | null;
  dispatch: (action: any) => void;
};

export function useEvents({ userId, activeDepartmentId, dispatch }: Options) {
  const pusher = usePusher();
  const channelsRef = useRef<Record<string, Channel>>({});
  const boundHandlersRef = useRef<Record<string, Record<string, (p: any) => void>>>({});

  useEffect(() => {
    if (!pusher || !userId || !activeDepartmentId) return;

    // cleanup previous
    for (const [name, ch] of Object.entries(channelsRef.current)) {
      const bound = boundHandlersRef.current[name] || {};
      for (const [event, fn] of Object.entries(bound)) ch.unbind(event, fn);
      pusher.unsubscribe(name);
    }
    channelsRef.current = {};
    boundHandlersRef.current = {};

    const ctx: Ctx = { dispatch, userId, deptId: activeDepartmentId };

    (Object.keys(handlersByChannel) as Array<keyof typeof handlersByChannel>).forEach((group) => {
      const channelName = resolveChannelName(group, ctx);
      const ch = pusher.subscribe(channelName);
      channelsRef.current[channelName] = ch;
      boundHandlersRef.current[channelName] = {};

      const map = handlersByChannel[group];
      for (const [eventName, impl] of Object.entries(map)) {
        const fn = (payload: any) => impl(payload as never, ctx);
        ch.bind(eventName, fn);
        boundHandlersRef.current[channelName][eventName] = fn;
      }

      ch.bind('pusher:subscription_error', (status: any) =>
        console.warn(`[pusher] subscription error on ${channelName}`, status),
      );
    });

    return () => {
      for (const [name, ch] of Object.entries(channelsRef.current)) {
        const bound = boundHandlersRef.current[name] || {};
        for (const [event, fn] of Object.entries(bound)) ch.unbind(event, fn);
        pusher.unsubscribe(name);
      }
      channelsRef.current = {};
      boundHandlersRef.current = {};
    };
  }, [pusher, userId, activeDepartmentId, dispatch]);
}

// shared types + helpers

export type Ctx = {
  dispatch: (action: any) => void;
  userId?: number | string | null;
  deptId?: number | string | null;
};

export type Handler<P = unknown> = (payload: P, ctx: Ctx) => void;

// A map of channels -> events -> handler
export type HandlersMap = Record<string, Record<string, Handler<any>>>;

// Inference helpers
export type ChannelKey<H extends HandlersMap> = keyof H & string;
export type EventsOf<H extends HandlersMap, C extends ChannelKey<H>> = keyof H[C] & string;

// first param of a function
type FirstParam<F> = F extends (arg: infer P, ...rest: any[]) => any ? P : never;

export type PayloadFor<H extends HandlersMap, C extends ChannelKey<H>, E extends EventsOf<H, C>> = FirstParam<H[C][E]>;

// All event names across all channels (if you ever need it)
export type AnyEvent<H extends HandlersMap> = {
  [C in ChannelKey<H>]: EventsOf<H, C>;
}[ChannelKey<H>];

// define helper (keeps types narrow, no `satisfies` needed)
export function defineHandlers<H extends HandlersMap>(h: H) {
  return h;
}

// tiny key-mirror
export function keyMirror<T extends Record<PropertyKey, unknown>>(o: T): { [K in keyof T]: K } {
  const out = {} as { [K in keyof T]: K };
  for (const k of Object.keys(o) as Array<keyof T>) out[k] = k;
  return out;
}

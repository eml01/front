let bus: EventTarget;
if (typeof window !== 'undefined') {
  const w = window as any;
  if (!w.__APP_BUS__) w.__APP_BUS__ = new EventTarget();
  bus = w.__APP_BUS__;
} else {
  bus = new EventTarget();
}
export const appBus = bus;

export function emit<T = unknown>(type: string, detail?: T) {
  appBus.dispatchEvent(new CustomEvent(type, { detail }));
}

export function onEvent<T = unknown>(type: string, handler: (detail: T) => void) {
  const fn = (e: Event) => handler((e as CustomEvent<T>).detail);
  appBus.addEventListener(type, fn as EventListener);
  return () => appBus.removeEventListener(type, fn as EventListener);
}

export function on(map: Record<string, (detail: any) => void>) {
  const offs = Object.entries(map).map(([type, handler]) => onEvent(type, handler));
  return () => offs.forEach((off) => off());
}

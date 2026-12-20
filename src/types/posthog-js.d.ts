/**
 * Local typings for posthog-js.
 *
 * posthog-js ships its own declarations, but they use labelled tuple members (`[method: string,
 * ...args: any[]]`), a TypeScript 4.0 feature that the 3.9 compiler pinned in this repo cannot
 * parse, exactly like the declarations of antd, axios and laravel-echo already do. Declaring the
 * module here shadows the package declarations and keeps our own call sites typed.
 *
 * Only the surface used by `src/lib/posthog.ts` is described. Delete this file and fall back to
 * the shipped declarations once TypeScript is upgraded past 4.0.
 */
declare module 'posthog-js' {
  export interface PostHogConfig {
    api_host: string;
    autocapture: boolean;
    capture_pageview: boolean | 'history_change';
    capture_pageleave: boolean | 'if_capture_pageview';
    disable_session_recording: boolean;
    person_profiles: 'always' | 'never' | 'identified_only';
    mask_all_text: boolean;
    mask_all_element_attributes: boolean;
  }

  export type PostHogProperties = { [key: string]: string | number | boolean | null | undefined };

  export interface PostHog {
    init(token: string, config?: Partial<PostHogConfig>): void;
    capture(event: string, properties?: PostHogProperties): void;
    register(properties: PostHogProperties): void;
    identify(distinctId: string, properties?: PostHogProperties): void;
    group(groupType: string, groupKey: string, properties?: PostHogProperties): void;
    reset(): void;
  }

  const posthog: PostHog;
  export default posthog;
}

import api from '@/api';
import { useEffect, useState } from 'react';

/** Fired by Paramètres › Général › Assistant Shyftie once it saves: the roles may have moved. */
export const SHYFTIE_ACCESS_CHANGED = 'shyftie:access-changed';

/**
 * Whether the viewer's role may ask Shyftie in this department: Settings › IA (V4) lets each
 * manager switch the assistant off for the roles below theirs, and collaborators are off by
 * default. Read from V4 (`shyftie/access`), which refuses the question itself anyway; `true`
 * until it answers or when it fails, so a slow read never hides the assistant from everybody.
 */
export function useShyftieRoleAccess(departmentId: number | string | undefined, enabled: boolean): boolean {
  const [allowed, setAllowed] = useState(true);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const refresh = () => setVersion((current) => current + 1);
    window.addEventListener(SHYFTIE_ACCESS_CHANGED, refresh);

    return () => window.removeEventListener(SHYFTIE_ACCESS_CHANGED, refresh);
  }, []);

  useEffect(() => {
    if (!enabled || !departmentId) {
      return undefined;
    }

    let current = true;
    api<{ assistant?: boolean }>(`shyftie/access?departmentId=${departmentId}`)
      .then(({ response }) => {
        if (current) {
          setAllowed(response?.assistant !== false);
        }
      })
      .catch(() => {
        if (current) {
          setAllowed(true);
        }
      });

    return () => {
      current = false;
    };
  }, [departmentId, enabled, version]);

  return allowed;
}

import api from '@/api';

/*
 * Settings › Général › Assistant Shyftie, on V4 (`GET/PATCH shyftie/settings`): who may ask Shyftie,
 * role by role, and which managers get its legal and social mode. The same settings as the new
 * app's Paramètres › Intelligence artificielle. `editable` names the boxes the viewer may change:
 * the admin every one, HR the planners' and collaborators', a planner the collaborators'.
 */

export const SHYFTIE_BOXES = [
  'assistantAdmin',
  'assistantPlanner',
  'assistantHr',
  'assistantEmployee',
  'legalAdmin',
  'legalPlanner',
  'legalHr',
] as const;

export type ShyftieBox = typeof SHYFTIE_BOXES[number];

export type ShyftieSettings = Record<ShyftieBox, boolean> & {
  legalAvailable: boolean;
  editable: string[];
};

export const getShyftieSettings = async (): Promise<ShyftieSettings> => {
  const { response } = await api<ShyftieSettings>('shyftie/settings');

  return response;
};

export const updateShyftieSettings = async (patch: Partial<Record<ShyftieBox, boolean>>): Promise<ShyftieSettings> => {
  const { response } = await api<ShyftieSettings>('shyftie/settings', {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });

  return response;
};

/** The boxes whose value moved, as the PATCH takes them. */
export const changedBoxes = (
  saved: Record<ShyftieBox, boolean>,
  current: Record<ShyftieBox, boolean>,
): Partial<Record<ShyftieBox, boolean>> =>
  SHYFTIE_BOXES.reduce<Partial<Record<ShyftieBox, boolean>>>(
    (patch, box) => (saved[box] === current[box] ? patch : { ...patch, [box]: current[box] }),
    {},
  );

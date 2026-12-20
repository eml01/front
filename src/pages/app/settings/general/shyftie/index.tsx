import { SHYFTIE_ACCESS_CHANGED } from '@/components/ai-agent/useShyftieRoleAccess';
import { useAppState } from '@/hooks/use-app-state';
import colors from '@/styles/colors';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Checkbox, message, Spin } from 'antd';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import {
  changedBoxes,
  getShyftieSettings,
  ShyftieBox,
  ShyftieSettings,
  SHYFTIE_BOXES,
  updateShyftieSettings,
} from './api';

type Props = {
  className?: string;
};

const ROLE_LABELS: Record<'admin' | 'planner' | 'hr' | 'employee', string> = {
  admin: 'settings.shyftie.roles.admin',
  planner: 'settings.shyftie.roles.planning',
  hr: 'settings.shyftie.roles.hr',
  employee: 'settings.shyftie.roles.employee',
};

const ASSISTANT: [ShyftieBox, keyof typeof ROLE_LABELS][] = [
  ['assistantAdmin', 'admin'],
  ['assistantPlanner', 'planner'],
  ['assistantHr', 'hr'],
  ['assistantEmployee', 'employee'],
];

const LEGAL: [ShyftieBox, keyof typeof ROLE_LABELS][] = [
  ['legalAdmin', 'admin'],
  ['legalPlanner', 'planner'],
  ['legalHr', 'hr'],
];

const boxesOf = (settings: ShyftieSettings): Record<ShyftieBox, boolean> =>
  SHYFTIE_BOXES.reduce((boxes, box) => ({ ...boxes, [box]: !!settings[box] }), {} as Record<ShyftieBox, boolean>);

/**
 * Paramètres › Général › Assistant Shyftie (V4 `shyftie/settings`, the same settings as the new
 * app's Paramètres › Intelligence artificielle): who may ask Shyftie, here and in Shyfter Staff,
 * and which managers get its legal and social mode where the department has it. Each manager is
 * drawn only the boxes of the roles below theirs (the admin every one); V4 refuses any other.
 */
const ShyftieSettingsPage: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation();
  const { activeDepartmentId } = useAppState();
  const queryClient = useQueryClient();
  const queryKey = ['shyftie-settings', activeDepartmentId];
  const { data: settings, isLoading } = useQuery({
    queryKey,
    queryFn: getShyftieSettings,
    enabled: !!activeDepartmentId,
    retry: false,
  });
  const [boxes, setBoxes] = useState<Record<ShyftieBox, boolean> | null>(null);

  useEffect(() => {
    setBoxes(settings ? boxesOf(settings) : null);
  }, [settings]);

  const save = useMutation({
    mutationFn: updateShyftieSettings,
    onSuccess: (saved) => {
      queryClient.setQueryData(queryKey, saved);
      // the viewer's own role may have moved: the help drawer asks again whether they may ask
      window.dispatchEvent(new Event(SHYFTIE_ACCESS_CHANGED));
      message.success(t('settings.shyftie.saved'));
    },
    onError: () => {
      message.error(t('settings.shyftie.save-error'));
    },
  });

  const editable = settings?.editable ?? [];
  const patch = settings && boxes ? changedBoxes(boxesOf(settings), boxes) : {};
  const dirty = Object.keys(patch).length > 0;

  const renderBoxes = (rows: [ShyftieBox, keyof typeof ROLE_LABELS][]) => {
    const shown = rows.filter(([box]) => editable.includes(box));

    return shown.length === 0 ? null : (
      <div className="boxes">
        {shown.map(([box, role]) => (
          <Checkbox
            key={box}
            checked={!!boxes?.[box]}
            onChange={(event) =>
              setBoxes((current) => (current ? { ...current, [box]: event.target.checked } : current))
            }
          >
            {t(ROLE_LABELS[role])}
          </Checkbox>
        ))}
      </div>
    );
  };

  const assistantBoxes = renderBoxes(ASSISTANT);
  const legalBoxes = settings?.legalAvailable ? renderBoxes(LEGAL) : null;

  return (
    <div className={className}>
      <h2>{t('settings.shyftie.title')}</h2>
      <p className="description">{t('settings.shyftie.description')}</p>
      <Spin spinning={isLoading || save.isLoading}>
        {assistantBoxes && (
          <section className="content-wrapper">
            <h3>{t('settings.shyftie.assistant.title')}</h3>
            <p className="description">{t('settings.shyftie.assistant.description')}</p>
            {assistantBoxes}
            <p className="hint">{t('settings.shyftie.assistant.hint')}</p>
          </section>
        )}
        {legalBoxes && (
          <section className="content-wrapper">
            <h3>{t('settings.shyftie.legal.title')}</h3>
            <p className="description">{t('settings.shyftie.legal.description')}</p>
            {legalBoxes}
          </section>
        )}
        {settings && (
          <div className="actions">
            <Button type="primary" disabled={!dirty} loading={save.isLoading} onClick={() => save.mutate(patch)}>
              {t('GLOBAL.SAVE')}
            </Button>
          </div>
        )}
      </Spin>
    </div>
  );
};

export default styled(ShyftieSettingsPage)`
  .description {
    color: ${colors.grey};
    margin: 0;
  }

  .content-wrapper {
    background: white;
    padding: 25px;
    border-radius: 10px;
    margin-top: 25px;

    h3 {
      margin-bottom: 4px;
    }
  }

  .boxes {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 24px;
    margin-top: 16px;
  }

  .hint {
    color: ${colors.grey};
    font-size: 12px;
    margin: 12px 0 0;
  }

  .actions {
    margin-top: 25px;
  }
`;

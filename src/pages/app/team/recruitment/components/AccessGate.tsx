import Icon from '@/components/icon/Icon';
import { useAppState } from '@/hooks/use-app-state';
import RecruitmentUpsell from '@/pages/app/team/recruitment/components/RecruitmentUpsell';
import { RecruitmentAccess } from '@/pages/app/team/recruitment/types';
import colors from '@/styles/colors';
import { Button, Select, Spin } from 'antd';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

const Centered: React.FC<{ className?: string; children: React.ReactNode }> = ({ className, children }) => (
  <div className={className}>
    <div className="centered-inner">{children}</div>
  </div>
);

type Props = {
  access: RecruitmentAccess;
  children: React.ReactNode;
  className?: string;
};

const AccessGate: React.FC<Props> = ({ access, children, className }) => {
  const { t } = useTranslation('recruitment');
  const { departments, activeDepartment, activeDepartmentId, dispatch } = useAppState();
  const [target, setTarget] = useState<string | undefined>();

  if (access === 'loading') {
    return (
      <Centered className={className}>
        <Spin size="large" />
      </Centered>
    );
  }

  // The app thought the account had the module and the API says otherwise
  // (a pack changed since the page loaded, or a forced environment flag).
  if (access === 'pack_required') {
    return <RecruitmentUpsell />;
  }

  if (access === 'forbidden_platform') {
    return (
      <Centered className={className}>
        <div className="icon-circle">
          <Icon icon={['fas', 'lock']} />
        </div>
        <h2 className="title">{t('ACCESS.NO_PLATFORM_TITLE')}</h2>
        <div className="body">{t('ACCESS.NO_PLATFORM_BODY')}</div>
      </Centered>
    );
  }

  if (access === 'forbidden_department') {
    const options = (departments ?? [])
      .filter((d) => d.id && d.id !== activeDepartmentId)
      .map((d) => ({ value: d.id as string, label: d.company || (d.id as string) }));

    return (
      <Centered className={className}>
        <div className="icon-circle">
          <Icon icon={['fas', 'right-left']} />
        </div>
        <h2 className="title">{t('ACCESS.NO_DEPARTMENT_TITLE', { department: activeDepartment?.company || '' })}</h2>
        <div className="body body-with-gap">{t('ACCESS.NO_DEPARTMENT_BODY')}</div>
        {options.length > 0 ? (
          <div className="switch-row">
            <Select
              className="switch-select"
              showSearch
              optionFilterProp="label"
              placeholder={t('ACCESS.SWITCH_PLACEHOLDER')}
              value={target}
              onChange={(v) => setTarget(v as string)}
              options={options}
            />
            <Button
              type="primary"
              disabled={!target}
              onClick={() => target && dispatch({ type: 'SET_ACTIVE_DEPARTMENT', payload: target })}
            >
              {t('ACCESS.SWITCH')}
            </Button>
          </div>
        ) : (
          <div className="no-departments">{t('ACCESS.NO_OTHER_DEPARTMENTS')}</div>
        )}
      </Centered>
    );
  }

  return <>{children}</>;
};

const AccessGateStyled = styled(AccessGate)`
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: calc(100vh - 50px - var(--v4-banner, 0px));
  padding: 24px;

  .centered-inner {
    max-width: 420px;
    text-align: center;
  }

  .icon-circle {
    width: 52px;
    height: 52px;
    border-radius: 12px;
    background: ${colors.greenExtraLight};
    color: ${colors.green};
    font-size: 22px;
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0 auto 16px;
  }

  .title {
    font-size: 18px;
    font-weight: 700;
    margin: 0 0 8px;
  }

  .body {
    color: ${colors.grey};
    line-height: 1.6;
  }

  .body-with-gap {
    margin-bottom: 18px;
  }

  .switch-row {
    display: flex;
    gap: 8px;
    justify-content: center;
  }

  .switch-select {
    width: 240px;
  }

  .no-departments {
    color: ${colors.grey};
  }
`;

export default AccessGateStyled;

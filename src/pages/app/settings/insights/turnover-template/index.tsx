import React, { FC, useState } from 'react';
import styled from 'styled-components';
import { useTranslation } from 'react-i18next';
import { createNumberRangeArray } from '@/utils';
import { ComponentCreateTemplate } from './types';
import { InputTable, ListTable } from './components';
import { Route, Switch, useRouteMatch, useLocation } from 'react-router-dom';

type TurnoverTemplateProps = {
  sectionEnabled: boolean;
  manualStaffCalculation: boolean;
  settings: {
    start_hour: number;
    end_hour: number;
    dynamic_hour: boolean;
  };
  className?: string;
};

const TurnoverTemplate: FC<TurnoverTemplateProps> = ({
  sectionEnabled,
  manualStaffCalculation,
  className,
  settings,
}) => {
  const { t } = useTranslation();
  const { path } = useRouteMatch();
  const location = useLocation<{ templateId: string | null }>();
  const [createTemplate, setCreateTemplate] = useState<ComponentCreateTemplate | null>(null);

  const hours = createNumberRangeArray(
      settings.dynamic_hour ? 0 : settings.start_hour,
      settings.dynamic_hour ? 23 : settings.end_hour,
  );

  return (
    <div className={className}>
      <h2>{t('SETTINGS.MENU.INSIGHTS.TURNOVER_TEMPLATES')}</h2>
      <span className={'subTitleWrapper'}>
        {manualStaffCalculation ? (
          <p>{t('SETTINGS.INSIGHTS.TURNOVER_TEMPLATES.SUB_TITLE_QUOTA')}</p>
        ) : (
          <>
            <p>{t('SETTINGS.INSIGHTS.TURNOVER_TEMPLATES.SUB_TITLE')}</p>
            <p className={'example'}>{t('SETTINGS.INSIGHTS.TURNOVER_TEMPLATES.EXAMPLE')}</p>
          </>
        )}
      </span>
      <Switch>
        <Route exact path={`${path}`}>
          <ListTable
            hours={hours}
            onChangeCreateTemplate={(template) => setCreateTemplate(template)}
            sectionEnabled={sectionEnabled}
          />
        </Route>
        <Route exact path={`${path}create`}>
          <InputTable
            templateId={null}
            createMode
            hours={hours}
            sectionEnabled={sectionEnabled}
            settings={settings}
            createTemplateValues={createTemplate}
            manualStaffCalculation={manualStaffCalculation}
            onChangeCreateTemplate={(template) => setCreateTemplate(template)}
          />
        </Route>
        <Route exact path={`${path}edit`}>
          <InputTable
            templateId={location.state?.templateId}
            hours={hours}
            createMode={false}
            sectionEnabled={sectionEnabled}
            settings={settings}
            createTemplateValues={null}
            manualStaffCalculation={manualStaffCalculation}
            onChangeCreateTemplate={(template) => setCreateTemplate(template)}
          />
        </Route>
      </Switch>
    </div>
  );
};

const TurnoverTemplateStyled = styled(TurnoverTemplate)`
  .subTitleWrapper {
    display: inline-block;
    margin-bottom: 20px;
    
    p {
      margin-bottom: 0;
    }
    
    .example {
      font-size: 11px;
      color: gray;
    }
  }
`;

export default TurnoverTemplateStyled;

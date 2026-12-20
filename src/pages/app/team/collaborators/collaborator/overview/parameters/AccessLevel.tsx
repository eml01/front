import AppContext from '@/pages/app/context';
import { IDepartment } from '@/types/department.model';
import { FeatureGroup, FeatureSlug } from '@/types/feature-slugs.generated';
import { IUserParams } from '@/types/user-params.model';
import { USER_ROLES } from '@/types/user-role.model';
import { useRecruitmentEnabled } from '@/hooks/use-recruitment-enabled';
import { hasFeature, hasGroup } from '@/utils';
import { Checkbox, Form, Row } from 'antd';
import { FormInstance } from 'antd/lib/form';
import { isEqual } from 'lodash';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

interface Props {
  className?: string;
  department?: IDepartment;
  params?: IUserParams;
  form: FormInstance;
}

const AccessLevel: React.FC<Props> = ({ className, department, form, params }) => {
  const {
    state: { features, featuresContext },
  } = useContext(AppContext);
  const [hasReports, setHasReports] = useState<boolean>(false);
  const [hasShifts, setHasShifts] = useState<boolean>(false);
  const recruitmentEnabled = useRecruitmentEnabled();
  const { role } = department || {};
  const { t } = useTranslation(undefined, { useSuspense: false });

  useEffect(() => {
    if (params?.access?.reports === false || params?.access?.reports === true) {
      setHasReports(params?.access?.reports);
    }
    if (params?.access?.shifts === false || params?.access?.shifts === true) {
      setHasShifts(params?.access?.shifts);
    }
  }, [params]);

  const accessItems = [
    ...(hasGroup(features, FeatureGroup.PLANNING)
      ? [{ title: t('USERS.USER.SETTINGS.SHIFT_MANAGEMENT'), name: ['access', 'shifts'] }]
      : []),
    ...(hasFeature(features, FeatureSlug.DIMONA)
      ? [{ title: t('USERS.USER.SETTINGS.DIMONA_MANAGEMENT'), name: ['access', 'dimona'] }]
      : []),
    ...(hasFeature(features, FeatureSlug.CLOCKING)
      ? [{ title: t('USERS.USER.SETTINGS.CLOCKING_MANAGEMENT'), name: ['access', 'clockings'] }]
      : []),
    ...(hasFeature(features, FeatureSlug.CHANGE_REQUESTS) && hasShifts
      ? [{ title: t('USERS.USER.SETTINGS.SHIFT_REQUEST_MANAGEMENT'), name: ['access', 'requests'] }]
      : []),
    { title: t('USERS.USER.SETTINGS.REPORT_MANAGEMENT'), name: ['access', 'reports'] },
    ...(hasFeature(features, FeatureSlug.CONTRACTS_DOCUMENTS)
      ? [{ title: t('USERS.USER.SETTINGS.DOCUMENT_MANAGEMENT'), name: ['access', 'documents'] }]
      : []),
    ...(hasFeature(features, FeatureSlug.TIMESHEETS_REPORTS) && hasReports
      ? [{ title: t('USERS.USER.SETTINGS.TIMESHEET_MANAGEMENT'), name: ['access', 'timesheets'] }]
      : []),
    { title: t('USERS.USER.SETTINGS.SHOW_PRICES'), name: ['access', 'show_prices_info'] },
    ...(hasFeature(features, FeatureSlug.PERFORMANCE)
      ? [{ title: t('USERS.USER.SETTINGS.PRODUCTIVITY'), name: ['access', 'manage_productivity'] }]
      : []),
  ];

  const onChange = (e: any, item: string) => {
    if (item === 'reports') {
      setHasReports(e.target.checked);
    }
    if (item === 'shifts') {
      setHasShifts(e.target.checked);
    }
  };

  return (
    <div className={className}>
      <h4>{t('USERS.USER.SETTINGS.ACCESS_RIGHTS')}</h4>
      <Form.Item
        shouldUpdate={(prevValues, curValues) => {
          return (
            prevValues.params?.account_type !== curValues.params?.account_type ||
            !isEqual(prevValues.access, curValues.access)
          );
        }}
        style={{ margin: 0 }}
      >
        {() => {
          const disabled = role !== 'ADMIN';
          const accountType = form.getFieldValue(['params', 'account_type']);
          const items = [
            ...accessItems,
            ...(recruitmentEnabled && [USER_ROLES.ADMIN, USER_ROLES.HR].includes(accountType)
              ? [{ title: t('USERS.USER.SETTINGS.RECRUITMENT_MANAGEMENT'), name: ['access', 'manage_recruitment'] }]
              : []),
          ];
          return (
            <React.Fragment>
              <Row className="checkboxes-wrapper">
                {items?.map(({ name, title }) => {
                  const active = form.getFieldValue(name);
                  return (
                    <div key={name.join('.')} className={`checkbox-wrapper ${active ? 'active' : ''}`}>
                      <Form.Item name={name} className="one-line" valuePropName="checked" style={{ margin: 0 }}>
                        <Checkbox
                          disabled={disabled}
                          onChange={
                            name[1] === 'reports' || name[1] === 'shifts' ? (e) => onChange(e, name[1]) : () => {}
                          }
                        >
                          <span className={'checkbox-title'}>{title}</span>
                        </Checkbox>
                      </Form.Item>
                    </div>
                  );
                })}
              </Row>
            </React.Fragment>
          );
        }}
      </Form.Item>
    </div>
  );
};

const AccessLevelStyled = styled(AccessLevel)`
  .ant-form-item-control-input {
    min-height: auto;
  }

  .ant-row,
  .ant-col,
  .ant-form-item-control-input,
  .ant-form-item-control-input-content,
  .ant-checkbox-wrapper {
    height: 100%;
  }

  .checkboxes-wrapper {
    display: flex;
    gap: 10px;
    flex-wrap: nowrap;
    overflow-x: auto;
    overflow-y: hidden;
  }

  .checkbox-wrapper {
    border: 1px solid #9f9f9f;
    background-color: #f2f2f2;
    width: 150px;
    min-width: 100px;
    border-radius: 5px;

    .ant-checkbox-wrapper {
      color: #9f9f9f;
      justify-content: flex-start !important;
    }

    &.active {
      border: 1px solid #00a651;
      background-color: #f4faf6;

      .ant-checkbox-wrapper-checked {
        color: #00a651;

        .ant-checkbox-inner {
          background: #00a651;
          border-color: #00a651;

          &:after {
            border-right-color: white !important;
            border-bottom-color: white;
          }
        }
      }
    }

    .checkbox-title {
      line-height: 18px;
      display: inline-block;
    }

    .ant-checkbox-wrapper {
      display: flex;
      text-align: center;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 10px;
      margin-top: 10px;

      &:after {
        line-height: 0;
      }
    }

    .ant-checkbox-inner {
      border-radius: 50%;
    }
  }

  @media screen and (max-width: 900px) {
    .checkboxes  {
      width: 100%;
    }
  }
`;

export default AccessLevelStyled;

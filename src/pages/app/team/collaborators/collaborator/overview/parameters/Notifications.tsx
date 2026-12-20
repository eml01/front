import AppContext from '@/pages/app/context';
import { IDepartment } from '@/types/department.model';
import { FeatureGroup, FeatureSlug } from '@/types/feature-slugs.generated';
import { USER_ROLES } from '@/types/user-role.model';
import { hasFeature, hasGroup } from '@/utils';
import { Col, Form, FormInstance, Row, Switch } from 'antd';
import React, { Fragment, useContext } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

interface Props {
  form: FormInstance;
  department?: IDepartment;
  className?: string;
}

const Notifications: React.FC<Props> = ({ form, department, className }) => {
  const { t } = useTranslation(undefined, { useSuspense: true });
  const {
    state: { features, featuresContext },
  } = useContext(AppContext);

  const notificationOptions = [
    {
      name: ['notifications', 'email_active'],
      title: t('USERS.USER.SETTINGS.CAN_RECEIVE_EMAIL_NOTIF'),
      enabled: true,
    },
    {
      name: ['notifications', 'sms_active'],
      title: t('USERS.USER.SETTINGS.CAN_RECEIVE_SMS_ALERT'),
      enabled: true,
    },
    {
      name: ['notifications', 'push_active'],
      title: t('USERS.USER.SETTINGS.CAN_RECEIVE_APP_ALERT'),
      enabled: true,
    },
  ];

  const alertOptions = [
    {
      name: ['notifications', 'booking'],
      title: t('USERS.USER.SETTINGS.AUTHORIZE_ALERT_BOOKING'),
      enabled: true,
    },
    {
      name: ['notifications', 'clockin'],
      title: t('USERS.USER.SETTINGS.AUTHORIZE_ALERT_CLOCKING'),
      enabled: !!hasFeature(features, FeatureSlug.CLOCKING),
    },
    {
      name: ['notifications', 'request'],
      title: t('USERS.USER.SETTINGS.AUTHORIZE_ALERT_REQUEST'),
      enabled: hasGroup(features, FeatureGroup.PLANNING),
    },
    {
      name: ['notifications', 'contracts'],
      title: t('USERS.USER.SETTINGS.AUTHORIZE_ALERT_CONTRACTS'),
      enabled: !!hasFeature(features, FeatureSlug.CONTRACTS_DOCUMENTS),
    },
    {
      name: ['notifications', 'dimona'],
      title: t('USERS.USER.SETTINGS.AUTHORIZE_DIMONA_ALERTS'),
      enabled:
        !!hasFeature(features, FeatureSlug.DIMONA) &&
        !!department?.params?.dimona &&
        !!department?.access?.dimona &&
        ['ADMIN', 'HR', 'PLANNING'].includes(department?.role || ''),
    },
    {
      name: ['notifications', 'swap_shift'],
      title: t('USERS.USER.SETTINGS.AUTHORIZE_SWAP_SHIFT_ALERTS'),
      enabled:
        hasFeature(features, FeatureSlug.SHIFT_SWAP) &&
        !!department?.scheduleParams?.swap_shift_enabled &&
        ['ADMIN', 'HR', 'PLANNING'].includes(department?.role || ''),
    },
  ];

  return (
    <div className={className}>
      <h4>{t('USERS.USER.SETTINGS.ALERTS_AND_NOTIFICATIONS')}</h4>
      <Row>
        {notificationOptions.map(({ name, title }) => (
          <Col key={name.join('.')} className="switch-wrapper">
            <span>{title}</span>
            <Form.Item name={name} className="one-line" valuePropName="checked" style={{ margin: 0 }}>
              <Switch size={'small'} />
            </Form.Item>
          </Col>
        ))}
      </Row>
      <Form.Item
        shouldUpdate={(prevValues, curValues) => prevValues.params?.account_type !== curValues.params?.account_type}
        style={{ margin: 0 }}
      >
        {() => {
          const activeRole = form.getFieldValue(['params', 'account_type']);
          if (activeRole === USER_ROLES.USER) {
            return null;
          }

          return (
            <Fragment>
              {alertOptions.map(
                ({ name, title, enabled }) =>
                  enabled && (
                    <Col key={name.join('.')} className="switch-wrapper">
                      <span>{title}</span>
                      <Form.Item name={name} className="one-line" valuePropName="checked" style={{ margin: 0 }}>
                        <Switch size={'small'} />
                      </Form.Item>
                    </Col>
                  ),
              )}
            </Fragment>
          );
        }}
      </Form.Item>
    </div>
  );
};

const NotificationsStyled = styled(Notifications)`
  .switch-wrapper {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;

    &:hover {
      background-color: #d9d9d933;
    }
  }
`;

export default NotificationsStyled;

import { useAppState } from '@/hooks/use-app-state';
import RemovableTag from '@/pages/app/components/RemovableTag';
import colors from '@/styles/colors';
import { formatPrice } from '@/utils';
import { Button, Form, Input, message, Modal, Select, Spin, Switch, TimePicker } from 'antd';
import { useForm, useWatch } from 'antd/es/form/Form';
import moment from 'moment';
import React, { FC, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { useNotificationUpdate } from '../hooks';
import { UserNotificationForm, v4Notifications, v4NotificationUpdatePayload } from '../types';
import {
  channelsInfoByName,
  getDefaultFormValues,
  timeTypeByPreference,
  timingsByPreference,
  translationByChannel,
} from '../utils';

type NotificationGroupsProps = {
  data?: v4Notifications[];
  loading: boolean;
  userId: string;
  className?: string;
};

const NotificationGroups: FC<NotificationGroupsProps> = ({ data, loading, userId, className }) => {
  const [form] = useForm();
  const [formChanged, setFormChanged] = useState(false);
  const { t } = useTranslation();
  const { activeDepartment } = useAppState();

  const groupsWatch = useWatch('groups', form);
  const groupsChannelsWatch = useWatch(['groups', 0, 'preferences'], form);
  const { updateNotification, loading: updateLoading } = useNotificationUpdate(userId, () => {
    setFormChanged(false);
    message.success(t('users.profile.notifications.updated-successfully'));
  });

  useEffect(() => {
    if (data && !loading) {
      const defaultFormValues = getDefaultFormValues(data);
      form.setFieldsValue(defaultFormValues);
    }
  }, [data, loading]);

  const enabledChannels = useMemo(() => {
    if (!groupsChannelsWatch) {
      return ['mail', 'push', 'sms', 'database'];
    }

    const channelPreferences = groupsChannelsWatch || {};
    const channels = Object.keys(channelPreferences)
      .map((pKey) => (channelPreferences[pKey].enabled ? channelPreferences[pKey].channels : []))
      .flat();

    return [...channels];
  }, [groupsChannelsWatch]);

  const onSubmit = (values: UserNotificationForm) => {
    const submitValues: v4NotificationUpdatePayload = {
      groups: [],
    };

    values.groups.forEach((g, groupIndex: number) => {
      if (!g) {
        return;
      }

      const groupValues = {
        enabled: g.enabled,
        notificationPreferenceGroup: groupIndex,
        preferences: [] as any,
      };

      Object.keys(g.preferences || {}).forEach((pKey) => {
        const preference = g.preferences[pKey];
        if (preference) {
          groupValues.preferences.push({
            notificationPreference: pKey,
            enabled: preference.enabled,
            channels: preference.channels,
            scheduling: !!preference.scheduling
              ? {
                  ...preference.scheduling,
                  time: preference.scheduling.time ? moment(preference.scheduling.time).format('HH:mm') : null,
                }
              : null,
          });
        }
      });

      submitValues.groups.push(groupValues);
    });

    updateNotification(submitValues);
  };

  const onReset = () => {
    setFormChanged(false);
    form.resetFields();

    const defaultFormValues = getDefaultFormValues(data!);
    form.setFieldsValue(defaultFormValues);
  };

  const handleSwitchChange = (
    value: boolean,
    prevValue: boolean,
    fieldPath: (string | number)[],
    defaultChannels: string[],
  ): boolean => {
    if (value && !prevValue) {
      const currentGroups = form.getFieldsValue(['groups']);
      const groupIndex = fieldPath[1] as number;
      const preferenceKey = fieldPath[3] as string;
      const currentPreference = currentGroups.groups?.[groupIndex]?.preferences?.[preferenceKey];
      const hasChannels = !!currentPreference?.channels?.length;
      const currentChannels = hasChannels ? currentPreference.channels : defaultChannels;

      const usesSms = currentChannels.includes('sms') || defaultChannels.includes('sms');

      const withPreferenceChanges = (changes: Record<string, any>) =>
        currentGroups.groups?.map((group: any, gIndex: number) =>
          gIndex === groupIndex
            ? {
                ...group,
                preferences: {
                  ...group?.preferences,
                  [preferenceKey]: {
                    ...group?.preferences?.[preferenceKey],
                    ...changes,
                  },
                },
              }
            : group,
        );

      if (usesSms) {
        const formattedPrice = formatPrice(0.1, activeDepartment, 2, 2);
        const messageLine1 = t('USERS.USER.SETTINGS.SMS_CONFIRMATION_MESSAGE_LINE1').replace(
          /<strong>([€]?0[,.]10[€]?)\s*(par envoi|per message|per verzending|por envío)<\/strong>/gi,
          (match, price, suffix) => `<strong>${formattedPrice} ${suffix}</strong>`,
        );
        const messageLine2 = t('USERS.USER.SETTINGS.SMS_CONFIRMATION_MESSAGE_LINE2');

        Modal.confirm({
          className: 'modal-constraints',
          closable: true,
          maskClosable: true,
          width: 520,
          title: t('USERS.USER.SETTINGS.SMS_CONFIRMATION_TITLE'),
          icon: null,
          content: (
            <div>
              <p dangerouslySetInnerHTML={{ __html: messageLine1 }} />
              <p dangerouslySetInnerHTML={{ __html: messageLine2 }} />
              <p>{t('USERS.USER.SETTINGS.SMS_CONFIRMATION_MESSAGE_QUESTION')}</p>
            </div>
          ),
          cancelText: t('USERS.USER.SETTINGS.SMS_CONFIRMATION_CANCEL'),
          okText: t('USERS.USER.SETTINGS.SMS_CONFIRMATION_CONTINUE'),
          onOk: () => {
            form.setFieldsValue({
              groups: withPreferenceChanges({ enabled: true, channels: currentChannels }),
            });
          },
          onCancel: () => {
            form.setFieldsValue({
              groups: withPreferenceChanges({ enabled: false }),
            });
          },
        });
        return prevValue;
      }

      if (!hasChannels) {
        form.setFieldsValue({
          groups: withPreferenceChanges({ channels: currentChannels }),
        });
      }
    }
    return value;
  };

  return (
    <div className={className}>
      <Spin spinning={loading || !data}>
        <Form form={form} onFinish={onSubmit} onValuesChange={() => setFormChanged(true)}>
          {data!
            .filter((d) => (groupsWatch?.[0]?.enabled === false ? d.notificationPreferenceGroup === 0 : true))
            .map((d) => (
              <div key={d.notificationPreferenceGroup} className={'notifications-wrapper'}>
                <div className={'notifications-group-header-wrapper'}>
                  <div className={'notifications-group-title-wrapper'}>
                    <span className={'title'}>{d.name}</span>
                    <span className={'sub-title'}>{d.description}</span>
                  </div>
                  <Form.Item name={['groups', d.notificationPreferenceGroup, 'enabled']} valuePropName="checked">
                    <Switch />
                  </Form.Item>
                </div>
                {d.preferences
                  .filter(() => groupsWatch?.[d.notificationPreferenceGroup]?.enabled)
                  .map((p) => {
                    const scheduleShape = p.defaultScheduling ?? p.scheduling;

                    return (
                    <div
                      key={p.notificationPreference}
                      className={`notification-row ${
                        p.defaultChannels.some((c) => enabledChannels.includes(c)) ||
                        d.notificationPreferenceGroup === 0
                          ? ''
                          : 'not-visible'
                      }`}
                    >
                      <div className={'notify-row-upper'}>
                        <span className={'notification-info-wrapper'}>
                          <span className={'name'}>{p.name}</span>
                          <span>{p.description}</span>
                        </span>
                        <Form.Item
                          name={[
                            'groups',
                            d.notificationPreferenceGroup,
                            'preferences',
                            p.notificationPreference,
                            'enabled',
                          ]}
                          valuePropName="checked"
                          normalize={(value, prevValue) => {
                            const fieldPath = [
                              'groups',
                              d.notificationPreferenceGroup,
                              'preferences',
                              p.notificationPreference,
                              'enabled',
                            ];
                            return handleSwitchChange(value, prevValue, fieldPath, p.defaultChannels);
                          }}
                        >
                          <Switch size={'small'} />
                        </Form.Item>
                      </div>
                      <div
                        className={`notify-row-lower ${
                          groupsWatch?.[d.notificationPreferenceGroup]?.preferences?.[p.notificationPreference]?.enabled
                            ? ''
                            : 'not-visible'
                        }`}
                      >
                        <Form.Item
                          name={[
                            'groups',
                            d.notificationPreferenceGroup,
                            'preferences',
                            p.notificationPreference,
                            'channels',
                          ]}
                          className={d.notificationPreferenceGroup == 0 ? 'not-visible' : ''}
                        >
                          <Select
                            mode={'multiple'}
                            className={'channels-select'}
                            showSearch={false}
                            dropdownMatchSelectWidth={false}
                            notFoundContent={t('users.profile.notifications.no-channel-available')}
                            tagRender={({ value, onClose }) => {
                              if (!enabledChannels.includes(value)) {
                                return <></>;
                              }

                              const { icon, translation, backgroundColor } = channelsInfoByName(value);
                              return (
                                <RemovableTag
                                  title={
                                    <div>
                                      <i className={icon} />
                                      {translation}
                                    </div>
                                  }
                                  onRemove={onClose}
                                  color={'#fff'}
                                  backgroundColor={backgroundColor}
                                />
                              );
                            }}
                          >
                            {p.defaultChannels.map((c) => (
                              <Select.Option key={c} value={c} disabled={!enabledChannels.includes(c)}>
                                {translationByChannel[c]}
                              </Select.Option>
                            ))}
                          </Select>
                        </Form.Item>
                        <div className={`timing-wrapper ${scheduleShape ? '' : 'not-visible'}`}>
                          <span>{t('users.profile.notifications.send-notification')}</span>
                          {scheduleShape?.amount && (
                            <>
                              <Form.Item
                                name={[
                                  'groups',
                                  d.notificationPreferenceGroup,
                                  'preferences',
                                  p.notificationPreference,
                                  'scheduling',
                                  'amount',
                                ]}
                              >
                                <Input type="number" className={'day-select'} min={0} max={90} />
                              </Form.Item>
                              <span>{t('users.profile.notifications.day')}</span>
                            </>
                          )}
                          {/* If type is 'minutes', show time before key */}
                          {timeTypeByPreference[p.notificationPreference] === 'minutes' ? (
                            <>
                              {scheduleShape?.time && (
                                <>
                                  <Form.Item
                                    name={[
                                      'groups',
                                      d.notificationPreferenceGroup,
                                      'preferences',
                                      p.notificationPreference,
                                      'scheduling',
                                      'time',
                                    ]}
                                  >
                                    <TimePicker mode={'time'} format={'HH:mm'} className={'hour-select'} />
                                  </Form.Item>
                                  <span>{t('GLOBAL.MINUTES')}</span>
                                  {timingsByPreference[p.notificationPreference] &&
                                    timingsByPreference[p.notificationPreference].length == 1 &&
                                    timingsByPreference[p.notificationPreference].map((timing) => (
                                      <span>{t(`GLOBAL.${timing.toUpperCase()}`)}</span>
                                    ))}
                                </>
                              )}
                              {scheduleShape?.key && (
                                <>
                                  <Form.Item
                                    name={[
                                      'groups',
                                      d.notificationPreferenceGroup,
                                      'preferences',
                                      p.notificationPreference,
                                      'scheduling',
                                      'key',
                                    ]}
                                  >
                                    <Select dropdownMatchSelectWidth={false} className={'timer-select'}>
                                      {timingsByPreference[p.notificationPreference]?.map((timing) => (
                                        <Select.Option key={timing} value={timing}>
                                          {t(`GLOBAL.${timing.toUpperCase()}`)}
                                        </Select.Option>
                                      ))}
                                    </Select>
                                  </Form.Item>
                                  {timingsByPreference[p.notificationPreference] &&
                                    timingsByPreference[p.notificationPreference].length == 1 &&
                                    timingsByPreference[p.notificationPreference].map((timing) => (
                                      <span key={timing}>{t(`GLOBAL.${timing.toUpperCase()}`)}</span>
                                    ))}
                                </>
                              )}
                            </>
                          ) : (
                            <>
                              {scheduleShape?.key && (
                                <>
                                  <Form.Item
                                    name={[
                                      'groups',
                                      d.notificationPreferenceGroup,
                                      'preferences',
                                      p.notificationPreference,
                                      'scheduling',
                                      'key',
                                    ]}
                                  >
                                    <Select dropdownMatchSelectWidth={false} className={'timer-select'}>
                                      {timingsByPreference[p.notificationPreference]?.map((timing) => (
                                        <Select.Option key={timing} value={timing}>
                                          {t(`GLOBAL.${timing.toUpperCase()}`)}
                                        </Select.Option>
                                      ))}
                                    </Select>
                                  </Form.Item>
                                </>
                              )}
                              {scheduleShape?.time && (
                                <>
                                  {timeTypeByPreference[p.notificationPreference] === 'time' && (
                                    <span>{t('GLOBAL.AT')}</span>
                                  )}
                                  <Form.Item
                                    name={[
                                      'groups',
                                      d.notificationPreferenceGroup,
                                      'preferences',
                                      p.notificationPreference,
                                      'scheduling',
                                      'time',
                                    ]}
                                  >
                                    <TimePicker mode={'time'} format={'HH:mm'} className={'hour-select'} />
                                  </Form.Item>
                                </>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    );
                  })}
              </div>
            ))}
        </Form>
      </Spin>
      {formChanged && (
        <div className={'buttons-wrapper'}>
          <Button type="primary" loading={updateLoading} onClick={() => form.submit()}>
            {t('GLOBAL.SAVE')}
          </Button>
          <Button type="default" onClick={onReset}>
            {t('GLOBAL.CANCEL')}
          </Button>
        </div>
      )}
    </div>
  );
};

export const NotificationGroupsStyled = styled(NotificationGroups)`
  margin-bottom: 40px;

  .ant-spin-spinning {
    min-height: 100px;
    background-color: white;
  }

  .ant-form {
    display: flex;
    flex-wrap: wrap;
    gap: 20px;
  }

  .notifications-wrapper {
    &:first-child {
      width: 100%;
    }

    background-color: white;
    border-radius: 10px;
    padding: 20px 0;
    display: flex;
    flex-direction: column;
    width: calc(50% - 10px);

    &:only-child {
      width: 100%;
    }

    .notifications-group-header-wrapper {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0 30px;

      .notifications-group-title-wrapper {
        display: flex;
        flex-direction: column;

        .title {
          font-size: 17px;
          font-weight: bold;
          color: ${colors.green};
        }

        .sub-title {
          font-size: 13px;
        }
      }

      .ant-form-item {
        margin: 0;
      }
    }

    .notification-row {
      display: flex;
      row-gap: 5px;
      flex-direction: column;
      padding: 10px 30px;

      &:hover {
        background-color: #dcdcdc33;
      }

      .ant-row {
        margin-bottom: 0;
      }

      .notify-row-upper {
        display: flex;
        justify-content: space-between;
        align-items: center;

        .notification-info-wrapper {
          display: flex;
          flex-direction: column;

          .name {
            font-weight: bold;
            font-size: 13px;
            color: ${colors.green};
          }
        }
      }

      .notify-row-lower {
        display: flex;
        flex-direction: column;
        row-gap: 10px;

        .timing-wrapper {
          display: flex;
          align-items: center;
          gap: 5px;

          .day-select {
            width: 50px;
            padding-right: 3px;
          }

          .timer-select {
            width: 100px;
          }

          .hour-select {
            width: 80px;
          }
        }

        .channels-select {
          min-width: 120px;
          width: fit-content;
        }

        .recipient-select {
          min-width: 100px;
        }
      }
    }
  }

  .buttons-wrapper {
    position: fixed;
    width: calc(100vw - 415px);
    min-width: 320px;
    background: white;
    bottom: 0;
    padding: 15px;
    border-radius: 5px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 15px;
    box-shadow: 0 -5px 20px rgba(0, 0, 0, 0.15);

    button {
      height: 40px;
    }

    .ant-btn-default {
      border-color: #7f8894;
      color: #7f8894;
    }
  }

  .not-visible {
    display: none !important;
  }
`;

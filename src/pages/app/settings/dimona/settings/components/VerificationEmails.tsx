import colors from '@/styles/colors';
import { Button, Checkbox, Form, message, Select, Spin, Switch, TimePicker } from 'antd';
import moment from 'moment';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import FormActions from '../../../components/FormActions';
import {
  useDimonaVerificationSettings,
  useSendDimonaVerificationTestEmail,
  useUpdateDimonaVerificationSettings,
} from '../hooks';
import { IDimonaVerificationSettings } from '../types';

type Props = {
  className?: string;
  available: boolean;
};

type FormValues = {
  weeklyEnabled: boolean;
  weeklyTime: moment.Moment | null;
  weeklyCheckUnused: boolean;
  dailyEnabled: boolean;
  dailyTime: moment.Moment | null;
  preShiftEnabled: boolean;
  preShiftMinutes: number;
  notifyManagers: boolean;
  /**
   * Who is ticked, not who opted out: a checkbox list reads naturally that way, and the
   * API is handed the complement of it on save.
   */
  includedManagerIds: number[];
  recipients: string[];
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const DEFAULT_PRE_SHIFT_MINUTES = [30, 60, 120, 240];

const VerificationEmails: React.FC<Props> = ({ className, available }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const [form] = Form.useForm<FormValues>();
  const { settings, isLoading, isForbidden } = useDimonaVerificationSettings({ enabled: available });
  const { update, isLoading: isSaving } = useUpdateDimonaVerificationSettings(() => setFormHasChanged(false));
  const { sendTest, isLoading: isSendingTest } = useSendDimonaVerificationTestEmail((sentTo) =>
    message.success(t('dimona-verification.test.success', { count: sentTo.length })),
  );
  const [formHasChanged, setFormHasChanged] = useState<boolean>(false);
  const [weeklyEnabled, setWeeklyEnabled] = useState<boolean>(true);
  const [dailyEnabled, setDailyEnabled] = useState<boolean>(true);
  const [preShiftEnabled, setPreShiftEnabled] = useState<boolean>(true);
  const [notifyManagers, setNotifyManagers] = useState<boolean>(true);

  const managers = settings?.managers ?? [];

  useEffect(() => {
    if (!settings) {
      return;
    }
    applySettings(settings);
  }, [settings]);

  const applySettings = (values: IDimonaVerificationSettings) => {
    form.setFieldsValue({
      weeklyEnabled: values.weeklyEnabled,
      weeklyTime: moment(values.weeklyTime, 'HH:mm'),
      weeklyCheckUnused: values.weeklyCheckUnused,
      dailyEnabled: values.dailyEnabled,
      dailyTime: moment(values.dailyTime, 'HH:mm'),
      preShiftEnabled: values.preShiftEnabled,
      preShiftMinutes: values.preShiftMinutes,
      notifyManagers: values.notifyManagers,
      // Defaulted rather than assumed: an API that predates the per-manager opt-out
      // answers without either field, and the card has to keep working meanwhile.
      includedManagerIds: (values.managers ?? [])
        .filter((manager) => !(values.excludedManagerIds ?? []).includes(manager.recordId))
        .map((manager) => manager.recordId),
      recipients: values.recipients,
    });
    setWeeklyEnabled(values.weeklyEnabled);
    setDailyEnabled(values.dailyEnabled);
    setPreShiftEnabled(values.preShiftEnabled);
    setNotifyManagers(values.notifyManagers);
    setFormHasChanged(false);
  };

  const onReset = () => {
    if (settings) {
      applySettings(settings);
    }
  };

  /**
   * The opt-outs to save: the managers on screen who are unticked, plus the ones already
   * stored that this screen cannot see. A manager who lost the Dimona access is not
   * listed any more, and recomputing from the list alone would quietly put them back on
   * the mails the day they get the access again.
   */
  const excludedManagerIdsFrom = (includedManagerIds: number[]): number[] => {
    const listed = managers.map((manager) => manager.recordId);

    return [
      ...(settings?.excludedManagerIds ?? []).filter((recordId) => !listed.includes(recordId)),
      ...listed.filter((recordId) => !includedManagerIds.includes(recordId)),
    ];
  };

  const onFinish = (values: FormValues) => {
    update({
      weeklyEnabled: values.weeklyEnabled,
      weeklyTime: (values.weeklyTime ?? moment('08:00', 'HH:mm')).format('HH:mm'),
      weeklyCheckUnused: values.weeklyCheckUnused,
      dailyEnabled: values.dailyEnabled,
      dailyTime: (values.dailyTime ?? moment('08:00', 'HH:mm')).format('HH:mm'),
      preShiftEnabled: values.preShiftEnabled,
      preShiftMinutes: values.preShiftMinutes,
      notifyManagers: values.notifyManagers,
      excludedManagerIds: excludedManagerIdsFrom(values.includedManagerIds ?? []),
      recipients: values.recipients ?? [],
    });
  };

  const toggleAllManagers = () => {
    const included = (form.getFieldValue('includedManagerIds') as number[]) ?? [];

    form.setFieldsValue({
      includedManagerIds: included.length === managers.length ? [] : managers.map((manager) => manager.recordId),
    });
    setFormHasChanged(true);
  };

  const roleLabel = (role: string) => t(`dimona-verification.audience.managers.roles.${role.toLowerCase()}`, role);

  const onSendTest = () => {
    form
      .validateFields(['recipients'])
      .then(() => {
        const recipients = (form.getFieldValue('recipients') as string[]) ?? [];

        if (recipients.length === 0) {
          message.warning(t('dimona-verification.test.no-recipients'));
          return;
        }

        sendTest(recipients);
      })
      .catch(() => undefined);
  };

  // `available` is the pricing feature, which an account keeps while its ONSS connection
  // is still to be filled in. The API is the one that knows whether a Dimona can actually
  // be filed, so its refusal is what takes the card off the page.
  if (!available || isForbidden) {
    return null;
  }

  const leadTimes = settings?.availablePreShiftMinutes ?? DEFAULT_PRE_SHIFT_MINUTES;

  return (
    <div className={className}>
      <h2>{t('dimona-verification.title')}</h2>
      <p className="description">{t('dimona-verification.description')}</p>

      <Spin spinning={isLoading}>
        <Form
          form={form}
          layout="vertical"
          onFinish={onFinish}
          onValuesChange={(changed) => {
            setFormHasChanged(true);
            if ('weeklyEnabled' in changed) setWeeklyEnabled(!!changed.weeklyEnabled);
            if ('dailyEnabled' in changed) setDailyEnabled(!!changed.dailyEnabled);
            if ('preShiftEnabled' in changed) setPreShiftEnabled(!!changed.preShiftEnabled);
            if ('notifyManagers' in changed) setNotifyManagers(!!changed.notifyManagers);
          }}
          className="card"
        >
          <div className="row">
            <div className="row-text">
              <div className="row-label">{t('dimona-verification.weekly.label')}</div>
              <div className="row-description">{t('dimona-verification.weekly.description')}</div>
            </div>
            <Form.Item name="weeklyEnabled" valuePropName="checked" style={{ margin: 0 }}>
              <Switch />
            </Form.Item>
          </div>

          {weeklyEnabled && (
            <div className="nested">
              <div className="schedule-row">
                {/* The day is not offered: the recap covers Monday to Sunday, so anything
                    but Monday morning lands on a week already partly spent. */}
                <Form.Item
                  name="weeklyTime"
                  label={t('dimona-verification.time')}
                  style={{ marginBottom: 0 }}
                >
                  <TimePicker format="HH:mm" minuteStep={15} allowClear={false} style={{ width: 130 }} />
                </Form.Item>
              </div>

              <div className="row">
                <div className="row-text">
                  <div className="row-label">{t('dimona-verification.weekly.unused.label')}</div>
                  <div className="row-description">{t('dimona-verification.weekly.unused.description')}</div>
                </div>
                <Form.Item name="weeklyCheckUnused" valuePropName="checked" style={{ margin: 0 }}>
                  <Switch />
                </Form.Item>
              </div>
            </div>
          )}

          <div className="row">
            <div className="row-text">
              <div className="row-label">{t('dimona-verification.daily.label')}</div>
              <div className="row-description">{t('dimona-verification.daily.description')}</div>
            </div>
            <Form.Item name="dailyEnabled" valuePropName="checked" style={{ margin: 0 }}>
              <Switch />
            </Form.Item>
          </div>

          {dailyEnabled && (
            <div className="nested">
              <Form.Item name="dailyTime" label={t('dimona-verification.time')} style={{ marginBottom: 0 }}>
                <TimePicker format="HH:mm" minuteStep={15} allowClear={false} style={{ width: 130 }} />
              </Form.Item>
            </div>
          )}

          <div className="row">
            <div className="row-text">
              <div className="row-label">{t('dimona-verification.pre-shift.label')}</div>
              <div className="row-description">{t('dimona-verification.pre-shift.description')}</div>
            </div>
            <Form.Item name="preShiftEnabled" valuePropName="checked" style={{ margin: 0 }}>
              <Switch />
            </Form.Item>
          </div>

          {preShiftEnabled && (
            <div className="nested">
              <Form.Item
                name="preShiftMinutes"
                label={t('dimona-verification.pre-shift.lead-time')}
                style={{ marginBottom: 0 }}
              >
                <Select
                  style={{ width: 180 }}
                  options={leadTimes.map((minutes) => ({
                    label:
                      minutes < 60
                        ? t('dimona-verification.pre-shift.minutes', { count: minutes })
                        : t('dimona-verification.pre-shift.hours', { count: minutes / 60 }),
                    value: minutes,
                  }))}
                />
              </Form.Item>
            </div>
          )}

          <div className="sub-section">
            <h3 className="sub-title">{t('dimona-verification.audience.title')}</h3>

            <div className="row">
              <div className="row-text">
                <div className="row-label">{t('dimona-verification.audience.managers.label')}</div>
                <div className="row-description">{t('dimona-verification.audience.managers.description')}</div>
              </div>
              <Form.Item name="notifyManagers" valuePropName="checked" style={{ margin: 0 }}>
                <Switch />
              </Form.Item>
            </div>

            {notifyManagers && (
              <div className="nested">
                {managers.length === 0 && (
                  <div className="managers-empty">{t('dimona-verification.audience.managers.empty')}</div>
                )}

                {managers.length > 0 && (
                  <>
                    <div className="managers-header">
                      <span className="managers-help">{t('dimona-verification.audience.managers.help')}</span>
                      <Button type="link" size="small" onClick={toggleAllManagers} style={{ padding: 0 }}>
                        {t('dimona-verification.audience.managers.toggle-all')}
                      </Button>
                    </div>

                    <Form.Item name="includedManagerIds" style={{ marginBottom: 0 }}>
                      <Checkbox.Group className="managers-list">
                        {managers.map((manager) => (
                          <Checkbox key={manager.recordId} value={manager.recordId} className="manager-row">
                            <span className="manager-name">{manager.name}</span>
                            <span className="manager-meta">
                              {roleLabel(manager.role)} - {manager.email}
                            </span>
                          </Checkbox>
                        ))}
                      </Checkbox.Group>
                    </Form.Item>
                  </>
                )}
              </div>
            )}

            <Form.Item
              name="recipients"
              label={t('dimona-verification.audience.recipients.label')}
              extra={t('dimona-verification.audience.recipients.help')}
              style={{ marginTop: 16 }}
              rules={[
                {
                  validator: (_, value: string[] | undefined) => {
                    const invalid = (value ?? []).filter((email) => !EMAIL_PATTERN.test(email));

                    if (invalid.length > 0) {
                      return Promise.reject(
                        new Error(
                          t('dimona-verification.audience.recipients.invalid', {
                            emails: invalid.join(', '),
                          }),
                        ),
                      );
                    }

                    return Promise.resolve();
                  },
                },
              ]}
            >
              <Select
                mode="tags"
                tokenSeparators={[',', ' ', ';']}
                placeholder={t('dimona-verification.audience.recipients.placeholder')}
                style={{ width: '100%' }}
              />
            </Form.Item>

            <div className="test-email-row">
              <Button onClick={onSendTest} loading={isSendingTest}>
                {t('dimona-verification.test.button')}
              </Button>
              <span className="test-help">{t('dimona-verification.test.help')}</span>
            </div>
          </div>

          <FormActions saving={isSaving} active={formHasChanged} onReset={onReset} />
        </Form>
      </Spin>
    </div>
  );
};

export default styled(VerificationEmails)`
  margin-top: 40px;

  .description {
    color: ${colors.grey};
    margin-bottom: 16px;
  }

  .card {
    background: #fff;
    border-radius: 10px;
    padding: 24px;
    padding-bottom: 96px;
  }

  .row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 24px;
    padding: 12px 0;
    border-bottom: 1px solid #f5f5f5;

    &:last-child {
      border-bottom: none;
    }
  }

  .row-text {
    flex: 1;
    min-width: 0;
  }

  .row-label {
    font-weight: 600;
    color: ${colors.blue};
  }

  .row-description {
    font-size: 13px;
    color: ${colors.grey};
    margin-top: 2px;
  }

  .nested {
    margin-left: 24px;
    padding-left: 16px;
    margin-bottom: 8px;
    border-left: 2px solid #f0f0f0;
  }

  .sub-section {
    margin-top: 16px;
    padding-top: 16px;
    border-top: 1px solid #f0f0f0;
  }

  .sub-title {
    margin: 0 0 8px 0;
    font-size: 15px;
    color: ${colors.blue};
  }

  .schedule-row {
    display: flex;
    align-items: flex-end;
    gap: 16px;
    flex-wrap: wrap;
    padding: 12px 0;
  }

  .managers-header {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 16px;
    padding: 8px 0;
  }

  .managers-help,
  .managers-empty {
    font-size: 13px;
    color: ${colors.grey};
  }

  .managers-empty {
    padding: 8px 0;
  }

  .managers-list {
    display: flex;
    flex-direction: column;
    width: 100%;
  }

  .manager-row {
    padding: 6px 0;
    margin-left: 0;
    align-items: center;

    & + .manager-row {
      border-top: 1px solid #f5f5f5;
    }
  }

  .manager-name {
    color: ${colors.blue};
  }

  .manager-meta {
    margin-left: 8px;
    font-size: 12px;
    color: ${colors.grey};
  }

  .test-email-row {
    margin-top: 16px;
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
  }

  .test-help {
    font-size: 12px;
    color: ${colors.grey};
  }
`;

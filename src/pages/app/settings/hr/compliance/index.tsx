import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { FeatureSlug, PackSlug } from '@/types/feature-slugs.generated';
import { hasFeature, hasPack, isCountry } from '@/utils';
import { Alert, Button, Form, message, Select, Spin, Switch, TimePicker } from 'antd';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import FormActions from '../../components/FormActions';
import { useComplianceSettings, useSendComplianceTestEmail, useUpdateComplianceSettings } from './hooks';
import {
  COMPLIANCE_WEEKDAYS,
  ComplianceDirection,
  ComplianceFrequency,
  ComplianceWeekday,
  IComplianceSettings,
} from './types';

interface Props {
  className?: string;
}

interface FormValues {
  enabled: boolean;
  check_dimona: boolean;
  check_contracts: boolean;
  check_collective_agreement: boolean;
  check_pauses: boolean;
  check_clockings: boolean;
  check_clocking_no_break: boolean;
  check_clocking_manual: boolean;
  check_clocking_deviation: boolean;
  email_report_enabled: boolean;
  email_report_frequency: ComplianceFrequency;
  email_report_weekday: ComplianceWeekday | null;
  email_report_direction: ComplianceDirection;
  email_report_time: moment.Moment | null;
  email_report_recipients: string[];
}

const HrCompliance: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartment, features, featuresContext },
  } = useContext(AppContext);
  // Compliance is Pro-only on new pricing. Legacy accounts (no newPricing flag,
  // no packs) are grandfathered in so they keep what they had pre-migration.
  const complianceAvailable = !featuresContext?.newPricing || hasPack(featuresContext, PackSlug.PRO);
  const [form] = Form.useForm<FormValues>();
  const { settings, isLoading } = useComplianceSettings();
  const { update, isLoading: isSaving } = useUpdateComplianceSettings();
  const { sendTest, isLoading: isSendingTest } = useSendComplianceTestEmail();
  const [formHasChanged, setFormHasChanged] = useState(false);
  // Watch the master + email toggles to drive conditional sub-sections without
  // round-tripping through form values on every render.
  const [enabled, setEnabled] = useState<boolean>(false);
  const [emailEnabled, setEmailEnabled] = useState<boolean>(false);
  const [frequency, setFrequency] = useState<ComplianceFrequency>('weekly');
  const [clockingsEnabled, setClockingsEnabled] = useState<boolean>(true);

  // Per-rule visibility: hide a toggle entirely when the underlying feature
  // is not available on the current department/account.
  const dimonaAvailable = isCountry(activeDepartment!, ['BE']) && hasFeature(features, FeatureSlug.DIMONA);
  const contractsAvailable = hasFeature(features, FeatureSlug.CONTRACTS_DOCUMENTS);
  // Collective agreements (CCT / commission paritaire) are a Belgium-only
  // legal concept, no point exposing the toggle to FR/NL/ES accounts.
  const collectiveAgreementAvailable = isCountry(activeDepartment!, ['BE']);
  // Clocking rules (overrun, deviation, missing, ...) only make sense when
  // the clocking feature is available on the account.
  const clockingsAvailable = hasFeature(features, FeatureSlug.CLOCKING);

  useEffect(() => {
    if (!settings) return;
    applySettings(settings);
  }, [settings]);

  const applySettings = (s: IComplianceSettings) => {
    form.setFieldsValue({
      enabled: s.enabled,
      check_dimona: s.check_dimona,
      check_contracts: s.check_contracts,
      check_collective_agreement: s.check_collective_agreement,
      check_pauses: s.check_pauses,
      check_clockings: s.check_clockings,
      check_clocking_no_break: s.check_clocking_no_break,
      check_clocking_manual: s.check_clocking_manual,
      check_clocking_deviation: s.check_clocking_deviation,
      email_report_enabled: s.email_report_enabled,
      email_report_frequency: s.email_report_frequency,
      email_report_weekday: s.email_report_weekday,
      email_report_direction: s.email_report_direction,
      email_report_time: s.email_report_time ? moment(s.email_report_time, 'HH:mm') : null,
      email_report_recipients: s.email_report_recipients,
    });
    setEnabled(s.enabled);
    setEmailEnabled(s.email_report_enabled);
    setFrequency(s.email_report_frequency);
    setClockingsEnabled(s.check_clockings);
    setFormHasChanged(false);
  };

  const onFinish = async (values: FormValues) => {
    const payload: IComplianceSettings = {
      enabled: values.enabled,
      check_dimona: values.check_dimona ?? true,
      check_contracts: values.check_contracts ?? true,
      check_collective_agreement: values.check_collective_agreement ?? true,
      check_pauses: values.check_pauses ?? true,
      check_clockings: values.check_clockings ?? true,
      check_clocking_no_break: values.check_clocking_no_break ?? true,
      check_clocking_manual: values.check_clocking_manual ?? true,
      check_clocking_deviation: values.check_clocking_deviation ?? true,
      email_report_enabled: values.email_report_enabled ?? false,
      email_report_frequency: values.email_report_frequency ?? 'weekly',
      email_report_weekday:
        (values.email_report_frequency ?? 'weekly') === 'weekly'
          ? values.email_report_weekday ?? 'mon'
          : null,
      email_report_direction: values.email_report_direction ?? 'past',
      email_report_time: values.email_report_time ? values.email_report_time.format('HH:mm') : null,
      email_report_recipients: values.email_report_recipients ?? [],
    };
    try {
      const saved = await update(payload);
      applySettings(saved);
      message.success(t('SETTINGS.HR.COMPLIANCE.SAVED'));
    } catch (e) {
      // handled by hook
    }
  };

  const onReset = () => {
    if (settings) applySettings(settings);
  };

  if (!complianceAvailable) {
    return (
      <div className={className}>
        <h2>{t('SETTINGS.HR.COMPLIANCE.TITLE')}</h2>
        <p style={{ color: colors.grey, marginBottom: 16 }}>{t('SETTINGS.HR.COMPLIANCE.DESCRIPTION')}</p>
        <Alert
          type="info"
          showIcon
          message={t('SETTINGS.HR.COMPLIANCE.PRO_ONLY.TITLE', { defaultValue: 'Pack Pro requis' })}
          description={t('SETTINGS.HR.COMPLIANCE.PRO_ONLY.DESCRIPTION', {
            defaultValue:
              "La vérification de conformité est disponible avec le pack Pro. Contactez votre gestionnaire de compte pour activer cette fonctionnalité.",
          })}
        />
      </div>
    );
  }

  return (
    <div className={className}>
      <h2>{t('SETTINGS.HR.COMPLIANCE.TITLE')}</h2>
      <p style={{ color: colors.grey, marginBottom: 16 }}>{t('SETTINGS.HR.COMPLIANCE.DESCRIPTION')}</p>

      <Spin spinning={isLoading}>
        <Form
          form={form}
          layout="vertical"
          onFinish={onFinish}
          onValuesChange={(changed) => {
            setFormHasChanged(true);
            if ('enabled' in changed) setEnabled(!!changed.enabled);
            if ('email_report_enabled' in changed) setEmailEnabled(!!changed.email_report_enabled);
            if ('check_clockings' in changed) setClockingsEnabled(!!changed.check_clockings);
            if ('email_report_frequency' in changed) {
              setFrequency(changed.email_report_frequency as ComplianceFrequency);
            }
          }}
          style={{ background: '#fff', borderRadius: 10, padding: 24, paddingBottom: 96 }}
          initialValues={{
            check_dimona: true,
            check_contracts: true,
            check_collective_agreement: true,
            check_pauses: true,
            check_clockings: true,
            check_clocking_no_break: true,
            check_clocking_manual: true,
            check_clocking_deviation: true,
            email_report_frequency: 'weekly',
            email_report_weekday: 'mon',
            email_report_direction: 'past',
            email_report_recipients: [],
          }}
        >
          <Row>
            <RowText>
              <RowLabel>{t('SETTINGS.HR.COMPLIANCE.MASTER.LABEL')}</RowLabel>
              <RowDescription>{t('SETTINGS.HR.COMPLIANCE.MASTER.DESCRIPTION')}</RowDescription>
            </RowText>
            <Form.Item name="enabled" valuePropName="checked" style={{ margin: 0 }}>
              <Switch />
            </Form.Item>
          </Row>

          {enabled && (
            <SubSection>
              <SubTitle>{t('SETTINGS.HR.COMPLIANCE.RULES.TITLE')}</SubTitle>

              {dimonaAvailable && (
                <Row>
                  <RowText>
                    <RowLabel>{t('SETTINGS.HR.COMPLIANCE.RULES.DIMONA.LABEL')}</RowLabel>
                    <RowDescription>{t('SETTINGS.HR.COMPLIANCE.RULES.DIMONA.DESCRIPTION')}</RowDescription>
                  </RowText>
                  <Form.Item name="check_dimona" valuePropName="checked" style={{ margin: 0 }}>
                    <Switch />
                  </Form.Item>
                </Row>
              )}

              {contractsAvailable && (
                <Row>
                  <RowText>
                    <RowLabel>{t('SETTINGS.HR.COMPLIANCE.RULES.CONTRACTS.LABEL')}</RowLabel>
                    <RowDescription>{t('SETTINGS.HR.COMPLIANCE.RULES.CONTRACTS.DESCRIPTION')}</RowDescription>
                  </RowText>
                  <Form.Item name="check_contracts" valuePropName="checked" style={{ margin: 0 }}>
                    <Switch />
                  </Form.Item>
                </Row>
              )}

              {collectiveAgreementAvailable && (
                <Row>
                  <RowText>
                    <RowLabel>{t('SETTINGS.HR.COMPLIANCE.RULES.COLLECTIVE_AGREEMENT.LABEL')}</RowLabel>
                    <RowDescription>
                      {t('SETTINGS.HR.COMPLIANCE.RULES.COLLECTIVE_AGREEMENT.DESCRIPTION')}
                    </RowDescription>
                  </RowText>
                  <Form.Item name="check_collective_agreement" valuePropName="checked" style={{ margin: 0 }}>
                    <Switch />
                  </Form.Item>
                </Row>
              )}

              <Row>
                <RowText>
                  <RowLabel>{t('SETTINGS.HR.COMPLIANCE.RULES.PAUSES.LABEL')}</RowLabel>
                  <RowDescription>{t('SETTINGS.HR.COMPLIANCE.RULES.PAUSES.DESCRIPTION')}</RowDescription>
                </RowText>
                <Form.Item name="check_pauses" valuePropName="checked" style={{ margin: 0 }}>
                  <Switch />
                </Form.Item>
              </Row>

              {clockingsAvailable && (
                <>
                  <Row>
                    <RowText>
                      <RowLabel>{t('SETTINGS.HR.COMPLIANCE.RULES.CLOCKINGS.LABEL')}</RowLabel>
                      <RowDescription>{t('SETTINGS.HR.COMPLIANCE.RULES.CLOCKINGS.DESCRIPTION')}</RowDescription>
                    </RowText>
                    <Form.Item name="check_clockings" valuePropName="checked" style={{ margin: 0 }}>
                      <Switch />
                    </Form.Item>
                  </Row>

                  {clockingsEnabled && (
                    <NestedRows>
                      <Row>
                        <RowText>
                          <RowLabel>{t('SETTINGS.HR.COMPLIANCE.RULES.CLOCKING_NO_BREAK.LABEL')}</RowLabel>
                          <RowDescription>
                            {t('SETTINGS.HR.COMPLIANCE.RULES.CLOCKING_NO_BREAK.DESCRIPTION')}
                          </RowDescription>
                        </RowText>
                        <Form.Item name="check_clocking_no_break" valuePropName="checked" style={{ margin: 0 }}>
                          <Switch />
                        </Form.Item>
                      </Row>
                      <Row>
                        <RowText>
                          <RowLabel>{t('SETTINGS.HR.COMPLIANCE.RULES.CLOCKING_MANUAL.LABEL')}</RowLabel>
                          <RowDescription>
                            {t('SETTINGS.HR.COMPLIANCE.RULES.CLOCKING_MANUAL.DESCRIPTION')}
                          </RowDescription>
                        </RowText>
                        <Form.Item name="check_clocking_manual" valuePropName="checked" style={{ margin: 0 }}>
                          <Switch />
                        </Form.Item>
                      </Row>
                      <Row>
                        <RowText>
                          <RowLabel>{t('SETTINGS.HR.COMPLIANCE.RULES.CLOCKING_DEVIATION.LABEL')}</RowLabel>
                          <RowDescription>
                            {t('SETTINGS.HR.COMPLIANCE.RULES.CLOCKING_DEVIATION.DESCRIPTION')}
                          </RowDescription>
                        </RowText>
                        <Form.Item name="check_clocking_deviation" valuePropName="checked" style={{ margin: 0 }}>
                          <Switch />
                        </Form.Item>
                      </Row>
                    </NestedRows>
                  )}
                </>
              )}

              <SubTitle style={{ marginTop: 24 }}>{t('SETTINGS.HR.COMPLIANCE.EMAIL.TITLE')}</SubTitle>

              <Row>
                <RowText>
                  <RowLabel>{t('SETTINGS.HR.COMPLIANCE.EMAIL.ENABLE.LABEL')}</RowLabel>
                  <RowDescription>{t('SETTINGS.HR.COMPLIANCE.EMAIL.ENABLE.DESCRIPTION')}</RowDescription>
                </RowText>
                <Form.Item name="email_report_enabled" valuePropName="checked" style={{ margin: 0 }}>
                  <Switch />
                </Form.Item>
              </Row>

              {emailEnabled && (
                <EmailFields>
                  <PeriodInfo>{t('SETTINGS.HR.COMPLIANCE.EMAIL.PERIOD_INFO')}</PeriodInfo>

                  <ScheduleRow>
                    <Form.Item
                      name="email_report_frequency"
                      label={t('SETTINGS.HR.COMPLIANCE.EMAIL.FREQUENCY.LABEL')}
                      style={{ marginBottom: 0 }}
                    >
                      <Select
                        style={{ width: 160 }}
                        options={[
                          { label: t('SETTINGS.HR.COMPLIANCE.EMAIL.FREQUENCY.DAILY'), value: 'daily' },
                          { label: t('SETTINGS.HR.COMPLIANCE.EMAIL.FREQUENCY.WEEKLY'), value: 'weekly' },
                        ]}
                      />
                    </Form.Item>

                    {frequency === 'weekly' && (
                      <Form.Item
                        name="email_report_weekday"
                        label={t('SETTINGS.HR.COMPLIANCE.EMAIL.WEEKDAY.LABEL')}
                        style={{ marginBottom: 0 }}
                      >
                        <Select
                          style={{ width: 160 }}
                          options={COMPLIANCE_WEEKDAYS.map((d) => ({
                            label: t(`SETTINGS.HR.COMPLIANCE.EMAIL.WEEKDAY.OPTIONS.${d.toUpperCase()}`),
                            value: d,
                          }))}
                        />
                      </Form.Item>
                    )}

                    <Form.Item
                      name="email_report_time"
                      label={t('SETTINGS.HR.COMPLIANCE.EMAIL.TIME.LABEL')}
                      style={{ marginBottom: 0 }}
                    >
                      <TimePicker format="HH:mm" minuteStep={15} style={{ width: 130 }} />
                    </Form.Item>

                    <Form.Item
                      name="email_report_direction"
                      label={t('SETTINGS.HR.COMPLIANCE.EMAIL.DIRECTION.LABEL')}
                      style={{ marginBottom: 0 }}
                    >
                      <Select
                        style={{ width: 220 }}
                        options={[
                          {
                            label: t('SETTINGS.HR.COMPLIANCE.EMAIL.DIRECTION.PAST'),
                            value: 'past',
                          },
                          {
                            label: t('SETTINGS.HR.COMPLIANCE.EMAIL.DIRECTION.FUTURE'),
                            value: 'future',
                          },
                        ]}
                      />
                    </Form.Item>
                  </ScheduleRow>

                  <Form.Item
                    name="email_report_recipients"
                    label={t('SETTINGS.HR.COMPLIANCE.EMAIL.RECIPIENTS.LABEL')}
                    extra={t('SETTINGS.HR.COMPLIANCE.EMAIL.RECIPIENTS.HELP')}
                    style={{ marginTop: 16 }}
                    rules={[
                      {
                        validator: (_, value: string[] | undefined) => {
                          if (!value || value.length === 0) return Promise.resolve();
                          // Standard RFC-ish email regex; matches what the backend
                          // sanitiser (FILTER_VALIDATE_EMAIL) accepts in practice.
                          const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                          const invalid = value.filter((v) => !re.test(v));
                          if (invalid.length > 0) {
                            return Promise.reject(
                              new Error(
                                t('SETTINGS.HR.COMPLIANCE.EMAIL.RECIPIENTS.INVALID', {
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
                      placeholder={t('SETTINGS.HR.COMPLIANCE.EMAIL.RECIPIENTS.PLACEHOLDER')}
                      style={{ width: '100%' }}
                    />
                  </Form.Item>

                  <TestEmailRow>
                    <Button
                      onClick={async () => {
                        try {
                          // Validate the recipients field client-side first so
                          // the user gets the same error UI as on save.
                          await form.validateFields(['email_report_recipients']);
                          const recipients = (form.getFieldValue('email_report_recipients') as string[]) ?? [];
                          if (recipients.length === 0) {
                            message.warning(
                              t('SETTINGS.HR.COMPLIANCE.EMAIL.TEST.NO_RECIPIENTS', {
                                defaultValue: 'Ajoutez au moins un destinataire avant le test.',
                              }),
                            );
                            return;
                          }
                          const res = await sendTest(recipients);
                          message.success(
                            t('SETTINGS.HR.COMPLIANCE.EMAIL.TEST.SUCCESS', {
                              count: res.sent_to.length,
                              defaultValue: 'Email de test envoyé.',
                            }),
                          );
                        } catch (e) {
                          // validation or hook handler already surfaced the error
                        }
                      }}
                      loading={isSendingTest}
                    >
                      {t('SETTINGS.HR.COMPLIANCE.EMAIL.TEST.BUTTON', {
                        defaultValue: 'Envoyer un email de test',
                      })}
                    </Button>
                    <TestHelp>
                      {t('SETTINGS.HR.COMPLIANCE.EMAIL.TEST.HELP', {
                        defaultValue:
                          'Envoie immédiatement un rapport sur les 7 derniers jours aux destinataires saisis.',
                      })}
                    </TestHelp>
                  </TestEmailRow>
                </EmailFields>
              )}
            </SubSection>
          )}

          <FormActions saving={isSaving} active={formHasChanged} onReset={onReset} />
        </Form>
      </Spin>
    </div>
  );
};

const Row = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
  padding: 12px 0;
  border-bottom: 1px solid #f5f5f5;
  &:last-child {
    border-bottom: none;
  }
`;

const RowText = styled.div`
  flex: 1;
  min-width: 0;
`;

const RowLabel = styled.div`
  font-weight: 600;
  color: ${colors.blue};
`;

const RowDescription = styled.div`
  font-size: 13px;
  color: ${colors.grey};
  margin-top: 2px;
`;

const SubSection = styled.div`
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid #f0f0f0;
`;

const NestedRows = styled.div`
  margin-left: 24px;
  padding-left: 16px;
  border-left: 2px solid #f0f0f0;
`;

const SubTitle = styled.h3`
  margin: 0 0 8px 0;
  font-size: 15px;
  color: ${colors.blue};
`;

const EmailFields = styled.div`
  margin-top: 12px;
  padding-left: 16px;
  border-left: 2px solid ${colors.greenExtraLight};
`;

const ScheduleRow = styled.div`
  display: flex;
  align-items: flex-end;
  gap: 16px;
  flex-wrap: wrap;
`;

const TestEmailRow = styled.div`
  margin-top: 16px;
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
`;

const TestHelp = styled.span`
  font-size: 12px;
  color: ${colors.grey};
`;

const PeriodInfo = styled.div`
  background: ${colors.blueExtraLight};
  color: ${colors.blue};
  border-radius: 6px;
  padding: 10px 12px;
  font-size: 13px;
  margin-bottom: 12px;
`;

export default styled(HrCompliance)`
  h2 {
    margin-bottom: 8px;
  }
`;

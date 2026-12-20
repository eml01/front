import { SdWorxIcon } from '@/components/custom-icons';
import colors from '@/styles/colors';
import { handleError } from '@/utils';
import { Button, Form, Input, message, Modal, Spin, Table } from 'antd';
import moment from 'moment';
import React, { FC, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import FormActions from '../../components/FormActions';
import ContractDefaults, { hasContractDefaults } from './components/contract-defaults';
import { useEbloxSettings, useSendEbloxContracts, useUpdateEbloxSettings } from './hooks';
import { EbloxDepartmentSettings } from './types';

type HrEbloxProps = {
  className?: string;
};

type EbloxSettingsFormValues = {
  departments?: {
    groupNumber?: string;
    department?: string;
  }[];
};

const EDITABLE_FIELDS = ['groupNumber', 'department'];

const HrEblox: FC<HrEbloxProps> = ({ className }) => {
  const { t } = useTranslation();
  const [form] = Form.useForm<EbloxSettingsFormValues>();
  const [formHasChanged, setFormHasChanged] = useState(false);

  const { settings, isLoading } = useEbloxSettings();
  const { updateEbloxSettings, isLoading: isSaving } = useUpdateEbloxSettings();
  const { sendEbloxContracts, isLoading: isSending } = useSendEbloxContracts();

  useEffect(() => {
    onReset();
  }, [settings]);

  const onReset = () => {
    if (!settings) {
      return;
    }

    form.resetFields();
    form.setFieldsValue({
      departments: settings.departments.map(({ groupNumber, department }) => ({
        groupNumber: groupNumber ?? undefined,
        department: department ?? undefined,
      })),
    });
    setFormHasChanged(false);
  };

  const onFinish = (values: EbloxSettingsFormValues) => {
    if (!settings) {
      return;
    }

    updateEbloxSettings(
      {
        departments: settings.departments.map(({ departmentId }, index) => ({
          departmentId: Number(departmentId),
          groupNumber: values.departments?.[index]?.groupNumber?.trim() || null,
          department: values.departments?.[index]?.department?.trim() || null,
        })),
      },
      {
        onSuccess: () => {
          message.success(t('settings.eblox.settings-saved'));
        },
        onError: (error: any) => {
          const fieldErrors = Object.entries<string[]>(error?.response?.errors ?? {})
            .map(([key, errors]) => ({
              name: key.split('.').map((part) => (/^\d+$/.test(part) ? Number(part) : part)),
              errors,
            }))
            .filter(({ name }) => name.length === 3 && EDITABLE_FIELDS.includes(String(name[2])));

          if (error?.status === 422 && fieldErrors.length) {
            form.setFields(fieldErrors);
          } else {
            handleError(error);
          }
        },
      },
    );
  };

  const onSendContracts = () => {
    Modal.confirm({
      title: t('settings.eblox.contracts.confirm-title'),
      icon: null,
      content: t('settings.eblox.contracts.confirm-content'),
      cancelText: t('GLOBAL.CANCEL'),
      okText: t('settings.eblox.contracts.button'),
      onOk: () => {
        sendEbloxContracts(undefined, {
          onSuccess: ({ from, until }) => {
            message.success(
              t('settings.eblox.contracts.success', {
                from: moment(from).format('L'),
                until: moment(until).format('L'),
              }),
            );
          },
          onError: (error) => {
            if ((error as { status?: number } | null)?.status === 403) {
              message.error(t('settings.eblox.contracts.forbidden'));
            } else {
              handleError(error);
            }
          },
        });
      },
    });
  };

  const statutes = settings
    ? (['flexi', 'student'] as const).filter((statute) => hasContractDefaults(settings[statute]))
    : [];

  return (
    <div className={className}>
      <h2>
        <SdWorxIcon width={'22px'} height={'22px'} /> eBlox
      </h2>
      <Spin spinning={isLoading}>
        {settings && (
          <>
            {settings.contractExportEnabled && (
              <div className="card">
                <p className="setting-label">{t('settings.eblox.contracts.title')}</p>
                <p className="setting-description">{t('settings.eblox.contracts.description')}</p>
                <Button type="primary" loading={isSending} onClick={onSendContracts}>
                  {t('settings.eblox.contracts.button')}
                </Button>
              </div>
            )}
            <Form
              form={form}
              layout="vertical"
              onFinish={onFinish}
              onValuesChange={() => setFormHasChanged(true)}
              className="card"
            >
              <p className="setting-label">{t('settings.eblox.departments.title')}</p>
              <p className="setting-description">{t('settings.eblox.departments.description')}</p>
              <Table<EbloxDepartmentSettings>
                dataSource={settings.departments}
                rowKey="departmentId"
                pagination={false}
                size="middle"
                columns={[
                  {
                    title: t('GLOBAL.DEPARTMENT'),
                    key: 'name',
                    dataIndex: 'name',
                  },
                  {
                    title: t('settings.eblox.departments.group-number'),
                    key: 'groupNumber',
                    width: 220,
                    render: (_value, _department, index) => (
                      <Form.Item name={['departments', index, 'groupNumber']} className="cell">
                        <Input maxLength={2} placeholder="04" />
                      </Form.Item>
                    ),
                  },
                  {
                    title: t('settings.eblox.departments.department-code'),
                    key: 'department',
                    width: 220,
                    render: (_value, _department, index) => (
                      <Form.Item name={['departments', index, 'department']} className="cell">
                        <Input maxLength={7} placeholder="BK01" />
                      </Form.Item>
                    ),
                  },
                ]}
              />
              <FormActions saving={isSaving} active={formHasChanged} onReset={onReset} />
            </Form>
            <div className="card support">
              <p className="setting-label">{t('settings.eblox.support.title')}</p>
              <p className="setting-description">{t('settings.eblox.support.description')}</p>
              <div className="company">
                <span>{t('settings.eblox.company.label')}</span>
                {settings.company ? <b>{settings.company}</b> : <i>{t('settings.eblox.company.empty')}</i>}
              </div>
              {!!statutes.length && (
                <div className="statutes">
                  {statutes.map((statute) => (
                    <ContractDefaults
                      key={statute}
                      title={t(`settings.eblox.contract-defaults.${statute}`)}
                      defaults={settings[statute]}
                      meta={settings.meta}
                    />
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </Spin>
    </div>
  );
};

const HrEbloxStyled = styled(HrEblox)`
  h2 {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 15px;
  }

  .card {
    background-color: white;
    border-radius: 10px;
    padding: 20px 25px;
    margin-bottom: 20px;
  }

  .setting-label {
    margin: 0;
    font-weight: 500;
  }

  .setting-description {
    color: ${colors.grey};
    margin-bottom: 15px;
  }

  .support {
    font-size: 13px;
  }

  .cell {
    margin: 0;
  }

  .company {
    display: flex;
    justify-content: space-between;
    gap: 15px;

    i {
      color: ${colors.grey};
    }
  }

  .statutes {
    display: flex;
    flex-wrap: wrap;
    gap: 20px 40px;
    margin-top: 20px;
  }
`;

export default HrEbloxStyled;

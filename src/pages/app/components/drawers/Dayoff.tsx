import ScrollToTop from '@/components/ScrollToTop';
import { useAppState } from '@/hooks/use-app-state';
import { useWindowSize } from '@/hooks/use-window-size';
import { FormSelect } from '@/pages/app/components/form';
import { IDayoff } from '@/types/dayoff.model';
import { difference, isCountry } from '@/utils';
import {
  Button,
  Checkbox,
  Divider,
  Drawer,
  Form,
  Input,
  InputNumber,
  Radio,
  Select,
  message,
  notification,
} from 'antd';
import axios from 'axios';
import _ from 'lodash';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import AnnualizationDayoffSection from './AnnualizationDayoffSection';
import PayFranceDayoffSection from './PayFranceDayoffSection';

const { Option } = Select;
interface IHrPartnerCode {
  code: string;
  id: string;
  name: string;
  shortcode: string;
}

interface IHrPartner {
  id: string;
  name: string;
  codes: IHrPartnerCode[];
}

interface Props {
  className?: string;
  visible: boolean;
  dayoff?: IDayoff | null;
  onClose: () => void;
  onSave: (result: IDayoff) => void;
}

const DrawerDayoff: React.FC<Props> = ({ className, visible, dayoff, onClose, onSave }) => {
  const { activeDepartmentId, activeDepartment, dayoffTypes, features } = useAppState();
  const { t } = useTranslation(undefined, { useSuspense: false });
  const [form] = Form.useForm();
  const selectedDayoffTypeId = Form.useWatch('dayoffType', form);
  const selectedDayoffType = dayoffTypes.find((dayoffType) => dayoffType.id === selectedDayoffTypeId);

  const isBucket = Form.useWatch('isBucket', form);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [hrPartners, setHrPartners] = useState<IHrPartner[]>([]);
  const [annualizationData, setAnnualizationData] = useState<{
    is_assimilated: boolean;
    credited_hours_mode: string;
    credited_hours_fixed: number | null;
  } | null>(null);
  const [annualizationInitial, setAnnualizationInitial] = useState<{
    is_assimilated: boolean;
    credited_hours_mode: 'contract_base' | 'shift_value' | 'fixed';
    credited_hours_fixed: number | null;
  } | null>(null);
  const [payFranceCategory, setPayFranceCategory] = useState<string | null>(null);
  const [payFranceInitialCategory, setPayFranceInitialCategory] = useState<string | null>(null);
  // SILAE codes are client-specific free text (no predefined list), so the SILAE
  // "partner" is rendered as a free-text input and stored in pay_france_export_mappings.
  const [silaeCode, setSilaeCode] = useState<string>('');
  const [silaeInitialCode, setSilaeInitialCode] = useState<string>('');
  const [silaeMode, setSilaeMode] = useState<string | null>(null);
  const { windowSize, drawerWidth } = useWindowSize();

  // Ignore orphaned hr_partners_account rows whose partner no longer resolves (null name).
  const validHrPartners = hrPartners.filter((p) => (p.name ?? '').trim() !== '');
  const silaePartner = validHrPartners.find((p) => (p.name ?? '').toLowerCase() === 'silae');

  useEffect(() => {
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/operations/hr-partners`, {
        params: {
          departmentId: activeDepartmentId,
        },
      })
      .then(({ data }) => {
        setHrPartners(data);
      });

    form.resetFields();
    let fieldsValue: any = {};

    if (dayoff) {
      fieldsValue = {
        ...fieldsValue,
        ..._(dayoff)
          .pick([
            'name',
            'shortCode',
            'dayoffType',
            'hrPartners',
            'displayUser',
            'displayCounterMobile',
            'not_counted',
            'isBucket',
            'bucketDefaultValue',
            'unit',
          ])
          .value(),
      };
    }
    form.setFieldsValue(fieldsValue);

    if (dayoff?.id && activeDepartment && isCountry(activeDepartment, ['FR'])) {
      axios
        .get(`${process.env.REACT_APP_API_URL}/v3/annualization/dayoff-mappings/${dayoff.id}`, {
          params: { departmentId: activeDepartmentId },
        })
        .then(({ data }) => {
          const mapping = data?.data || null;
          setAnnualizationInitial(mapping);
          setAnnualizationData(
            mapping || {
              is_assimilated: false,
              credited_hours_mode: 'shift_value',
              credited_hours_fixed: null,
            },
          );
        })
        .catch(() => {
          setAnnualizationInitial(null);
          setAnnualizationData({
            is_assimilated: false,
            credited_hours_mode: 'shift_value',
            credited_hours_fixed: null,
          });
        });
    } else {
      setAnnualizationInitial(null);
      setAnnualizationData(null);
    }

    if (dayoff?.id && activeDepartment && isCountry(activeDepartment, ['FR'])) {
      axios
        .get(`${process.env.REACT_APP_API_URL}/v3/pay-france/absence-types`, {
          params: { departmentId: activeDepartmentId },
        })
        .then(({ data }) => {
          const types = data?.absence_types ?? data?.data ?? [];
          const match = Array.isArray(types)
            ? types.find((t: any) => String(t.dayoff_type_id) === String(dayoff.id))
            : null;
          const cat = match?.category ?? null;
          setPayFranceInitialCategory(cat);
          setPayFranceCategory(cat);
        })
        .catch(() => {
          setPayFranceInitialCategory(null);
          setPayFranceCategory(null);
        });
    } else {
      setPayFranceInitialCategory(null);
      setPayFranceCategory(null);
    }

    if (dayoff?.id && activeDepartment && isCountry(activeDepartment, ['FR'])) {
      axios
        .get(`${process.env.REACT_APP_API_URL}/v3/pay-france/export-mappings`, {
          params: { departmentId: activeDepartmentId, format: 'silae' },
        })
        .then(({ data }) => {
          const mappings = Array.isArray(data?.mappings) ? data.mappings : [];
          const match = mappings.find((m: any) => m.source_field === `dayoff:${dayoff.id}`);
          setSilaeInitialCode(match?.target_code ?? '');
          setSilaeCode(match?.target_code ?? '');
          setSilaeMode(match?.date_mode ?? null);
        })
        .catch(() => {
          setSilaeInitialCode('');
          setSilaeCode('');
          setSilaeMode(null);
        });
    } else {
      setSilaeInitialCode('');
      setSilaeCode('');
      setSilaeMode(null);
    }
    // eslint-disable-next-line
  }, [dayoff]);

  const onFinish = async (values: any) => {
    setIsSaving(true);
    let dayoffResponse;

    try {
      if (dayoff && !_.isEmpty(dayoff)) {
        const differences = difference(values, dayoff);
        if (!_.isEmpty(differences)) {
          dayoffResponse = await axios.patch(
            `${process.env.REACT_APP_API_URL}/v3/dayoffs/${dayoff.id!}`,
            {
              ...differences,
            },
            {
              params: {
                departmentId: activeDepartmentId,
              },
            },
          );
        }
      } else {
        dayoffResponse = await axios.post(`${process.env.REACT_APP_API_URL}/v3/dayoffs`, {
          departmentId: activeDepartmentId,
          ...values,
        });
      }

      if (annualizationData && dayoff?.id && activeDepartment && isCountry(activeDepartment, ['FR'])) {
        try {
          await axios.put(
            `${process.env.REACT_APP_API_URL}/v3/annualization/dayoff-mappings/${dayoff.id}`,
            annualizationData,
            {
              params: {
                departmentId: activeDepartmentId,
              },
            },
          );
        } catch (err: any) {
          const errors = err?.response?.data?.errors;
          if (errors) {
            const errorMessages = Object.values(errors).flat().join(', ');
            message.error(errorMessages);
          } else {
            message.error(t('ANNUALIZATION.DAYOFF_MAPPING.SAVE_ERROR'));
          }
        }
      }

      if (
        dayoff?.id &&
        activeDepartment &&
        isCountry(activeDepartment, ['FR']) &&
        payFranceCategory !== payFranceInitialCategory
      ) {
        try {
          await axios.put(
            `${process.env.REACT_APP_API_URL}/v3/pay-france/absence-types/by-dayoff/${dayoff.id}`,
            { category: payFranceCategory },
            {
              params: {
                departmentId: activeDepartmentId,
              },
            },
          );
        } catch (err: any) {
          console.error(err);
        }
      }

      if (
        silaePartner &&
        dayoff?.id &&
        activeDepartment &&
        isCountry(activeDepartment, ['FR']) &&
        silaeCode !== silaeInitialCode
      ) {
        try {
          await axios.post(
            `${process.env.REACT_APP_API_URL}/v3/pay-france/export-mappings/single`,
            {
              format: 'silae',
              source_field: `dayoff:${dayoff.id}`,
              target_code: silaeCode,
              target_label: values?.name ?? dayoff.name ?? null,
              date_mode: silaeMode || 'daily',
            },
            {
              params: {
                departmentId: activeDepartmentId,
              },
            },
          );
        } catch (err: any) {
          console.error(err);
        }
      }

      if (dayoffResponse) {
        onSave({
          ...dayoffResponse?.data?.dayoff,
        });
        onClose();
      } else {
        onClose();
      }
    } catch (error) {
      console.error(error);
      const description = dayoff?.id ? t('DAYOFFS.UPDATE_DAYOFF_TYPE_ERROR') : t('DAYOFFS.DAYOFF_TYPE_CREATION_ERROR');
      notification.open({
        message: t('GLOBAL.AN_ERROR_OCCURRED'),
        description,
        type: 'error',
      });
    }
    setIsSaving(false);
  };

  return (
    <Drawer
      forceRender={true}
      maskClosable={false}
      title={dayoff?.id ? t('DAYOFFS.DAYOFF_TYPE_MODIFICATION') : t('DAYOFFS.ADDING_DAYOFF_TYPE')}
      placement="right"
      visible={visible}
      destroyOnClose={true}
      onClose={onClose}
      className={className}
      width={drawerWidth}
    >
      <ScrollToTop />
      <Form form={form} layout="vertical" size="large" onFinish={onFinish} scrollToFirstError={true}>
        <Form.Item name="name" label={t('GLOBAL.NAME')} rules={[{ required: true }]}>
          <Input placeholder={t('DAYOFFS.DAYOFF_TYPE_NAME_PLACEHOLDER')} />
        </Form.Item>
        <Form.Item name="shortCode" label={t('GLOBAL.CODE')} rules={[{ required: true }, { max: 5 }]}>
          <Input placeholder={t('DAYOFFS.DAYOFF_TYPE_CODE_PLACEHOLDER')} />
        </Form.Item>
        <Form.Item name={'dayoffType'} label={t('FORMS.ABSENCE_TYPE')} rules={[{ required: true }]}>
          <Select placeholder={t('FORMS.ABSENCE_TYPE')}>
            {[...dayoffTypes]
              .sort((a, b) => {
                const labelA = t(`HR.COUNTER_TYPES.${a.id}`);
                const labelB = t(`HR.COUNTER_TYPES.${b.id}`);
                return labelA.localeCompare(labelB);
              })
              .map((dayoff) => (
                <Option key={dayoff.id} value={dayoff.id}>
                  {t(`HR.COUNTER_TYPES.${dayoff.id}`)}
                </Option>
              ))}
          </Select>
        </Form.Item>
        <Form.Item name="displayUser" label={t('DAYOFFS.DISPLAY_USER')} style={{ marginBottom: 0 }}>
          <Radio.Group>
            <Radio value={true}>{t('GLOBAL.YES')}</Radio>
            <Radio value={false}>{t('GLOBAL.NO')}</Radio>
          </Radio.Group>
        </Form.Item>
        <Form.Item
          name="displayCounterMobile"
          label={t('DAYOFFS.DISPLAY_COUNTER_MOBILE')}
          style={{ marginBottom: 0 }}
        >
          <Radio.Group>
            <Radio value={true}>{t('GLOBAL.YES')}</Radio>
            <Radio value={false}>{t('GLOBAL.NO')}</Radio>
          </Radio.Group>
        </Form.Item>
        <Form.Item name="not_counted" valuePropName="checked" style={{ marginBottom: 0 }}>
          <Checkbox>
            <span style={{ display: 'flex', alignItems: 'center' }}>{t('DAYOFFS.NOT_COUNTED')}</span>
          </Checkbox>
        </Form.Item>
        {selectedDayoffType?.isBucket === false && (
          <div>
            <Divider orientation="left" style={{ fontWeight: 'bold', fontSize: 15 }}>
              {t('settings.dayoffs.pot-of-absence')}
            </Divider>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
              <span>{t('settings.dayoffs.create-pot-of-absence')}</span>
              <Form.Item name="isBucket" noStyle>
                <Radio.Group>
                  <Radio value={true}>{t('GLOBAL.YES')}</Radio>
                  <Radio value={false}>{t('GLOBAL.NO')}</Radio>
                </Radio.Group>
              </Form.Item>
            </div>
            {!!isBucket && (
              <React.Fragment>
                <Form.Item
                  name="bucketDefaultValue"
                  label={t('settings.dayoffs.pot-default-value')}
                  preserve={false}
                  rules={[{ required: true }]}
                >
                  <InputNumber min={0} style={{ width: '100%' }} />
                </Form.Item>
                <FormSelect
                  name="unit"
                  label={t('settings.dayoffs.pot-unit')}
                  formItemProps={{
                    preserve: false,
                    rules: [{ required: true }],
                  }}
                  selectProps={{
                    showSearch: false,
                    options: [
                      { value: 'h', label: t('settings.dayoffs.pot-unit-hours') },
                      { value: 'd', label: t('settings.dayoffs.pot-unit-days') },
                    ],
                  }}
                />
              </React.Fragment>
            )}
          </div>
        )}
        {!!validHrPartners.length && (
          <React.Fragment>
            <Divider orientation="left" style={{ fontWeight: 'bold', fontSize: 15 }}>
              {t('DAYOFFS.HR_PARTNER_CODE_EQUIVALENT')}
            </Divider>
            {validHrPartners.map((hrPartner) => {
              // SILAE codes are free text (client-specific), rendered separately below.
              if ((hrPartner.name ?? '').toLowerCase() === 'silae') {
                return null;
              }
              return (
                <Form.Item key={hrPartner.id} name={['hrPartners', hrPartner.id]} label={hrPartner.name}>
                  <Select
                    showSearch
                    filterOption={(input, option) =>
                      String(option?.children ?? '')
                        .toLowerCase()
                        .includes(input.toLowerCase())
                    }
                    allowClear
                    placeholder={hrPartner.name}
                  >
                    {hrPartner?.codes?.map((code) => {
                      return (
                        <Option key={`${hrPartner.id}_${code.id}`} value={code.id}>
                          {`${code.name} (${code.code})`}
                        </Option>
                      );
                    })}
                  </Select>
                </Form.Item>
              );
            })}
            {silaePartner && dayoff?.id && (
              <Form.Item
                label={silaePartner.name}
                style={{ marginBottom: 32 }}
                extra="Code SILAE de ce congé (texte libre, tel qu'il figure dans votre dossier SILAE)."
              >
                <Input
                  placeholder="ex. AB-630, EV-RepasServis"
                  value={silaeCode}
                  allowClear
                  onChange={(e) => setSilaeCode(e.target.value)}
                />
              </Form.Item>
            )}
          </React.Fragment>
        )}
        {activeDepartment && isCountry(activeDepartment, ['FR']) && dayoff?.id && (
          <PayFranceDayoffSection initialCategory={payFranceInitialCategory} onChange={setPayFranceCategory} />
        )}
        {activeDepartment && isCountry(activeDepartment, ['FR']) && dayoff?.id && (
          <AnnualizationDayoffSection initialData={annualizationInitial} onChange={setAnnualizationData} />
        )}
        {/* Spacer so the last fields are not hidden behind the sticky action footer. */}
        <div style={{ height: 96 }} />
        <div className="actions-container">
          <div className="actions">
            <Button type="primary" danger onClick={onClose}>
              {t('GLOBAL.CANCEL')}
            </Button>
            <Button type="primary" htmlType="submit" loading={isSaving}>
              {t('GLOBAL.SAVE')}
            </Button>
          </div>
        </div>
      </Form>
    </Drawer>
  );
};

export default DrawerDayoff;

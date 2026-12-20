import Icon from '@/components/icon/Icon';
import { useCountries } from '@/hooks/use-countries';
import { useWindowSize } from '@/hooks/use-window-size';
import PlaceAutocomplete from '@/pages/app/components/PlaceAutocomplete';
import { IAddress } from '@/types/address.model';
import { IDepartmentSettings } from '@/types/department-settings.model';
import { ISettingsListElement } from '@/types/settings/list-element.model';
import { Form, Input, Select, Switch, Tooltip } from 'antd';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import 'react-phone-input-2/lib/style.css';
import SettingsForm from '../../components/SettingsForm';

interface Props {
  className?: string;
  currentSettings?: IDepartmentSettings;
  updateCurrentSettings: (settings: IDepartmentSettings) => Promise<boolean>;
}

const { Option } = Select;

const BillingDetails: React.FC<Props> = ({ className, currentSettings, updateCurrentSettings }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const [form] = Form.useForm();
  const [loading, setLoading] = useState<boolean>(false);
  const [formHasChanged, setFormHasChanged] = useState<boolean>(false);
  const [initialPeppolId, setInitialPeppolId] = useState<string | null | undefined>(null);
  const [checked, setChecked] = useState<(string | null)[]>([]);

  const { countries } = useCountries();
  const { windowSize } = useWindowSize();

  const onAddressChange = (address: IAddress) => {
    const accountField = { ...form.getFieldValue('account') };
    form.setFieldsValue({
      account: {
        ...accountField,
        address: address.address,
        city: address.city,
        zip: address.zip,
        country: address.country,
      },
      ['search-input']: address.fullAddress,
    });
    setFormHasChanged(true);
  };

  useEffect(() => {
    onReset();
  }, [currentSettings]);

  const updateForm = (c: any, e: any, name: any) => {
    setChecked(c ? [...checked, name] : checked.filter((el) => el != name));
  };

  const onReset = () => {
    setFormHasChanged(false);
    form.resetFields();
    let fieldsValue: any = {};
    if (currentSettings) {
      fieldsValue = {
        ...currentSettings,
      };
      // Store the initial peppol_id value
      setInitialPeppolId((currentSettings as any)?.account?.peppol_id);
    }
    form.setFieldsValue(fieldsValue);
  };

  const onFinish = (values: any) => {
    setLoading(true);
    updateCurrentSettings(values)
      .then(() => {
        setLoading(false);
      })
      .catch((error) => {
        setLoading(false);
      });
  };

  const peppolId = Form.useWatch(['account', 'peppol_id'], form);
  const receiveInvoicesEmail = Form.useWatch(['account', 'receive_invoices_email'], form);
  const hasPeppolId = !!initialPeppolId;
  
  // Check if peppol_id is valid (contains ":" and scheme has 4 characters)
  const isPeppolIdValid = hasPeppolId && peppolId && typeof peppolId === 'string' && peppolId.includes(':') && peppolId.split(':')[0]?.length === 4;

  const elements = [
    {
      title: t('GLOBAL.GENERAL'),
      visible: true,
    },
    {
      title: t('SETTINGS.BILLING.BILLING_DETAILS.PEPPOL.TITLE'),
      visible: true,
      newBadge: '2026-02-01',
    },
  ];

  const lists: ISettingsListElement[][][] = [
    [
      [
        {
          label: t('SETTINGS.BILLING.BILLING_DETAILS.COMPANY.LABEL'),
          description: t('SETTINGS.BILLING.BILLING_DETAILS.COMPANY.DESCRIPTION'),
          name: ['account', 'company'],
          style: { margin: 0, width: windowSize.innerWidth > 900 ? 265 : '100%' },
          element: <Input placeholder={t('GLOBAL.COMPANY')} disabled />,
          elementBelow: windowSize.innerWidth <= 900,
          show: true,
        },
        {
          label: t('SETTINGS.BILLING.BILLING_DETAILS.VAT.LABEL'),
          description: t('SETTINGS.BILLING.BILLING_DETAILS.VAT.DESCRIPTION'),
          name: ['account', 'vat'],
          style: { margin: 0, width: windowSize.innerWidth > 900 ? 265 : '100%' },
          element: <Input placeholder={t('GLOBAL.VAT_NUMBER')} disabled />,
          elementBelow: windowSize.innerWidth <= 900,
          show: true,
        },
      ],
      [
        {
          label: t('SETTINGS.BILLING.BILLING_DETAILS.COUNTRY.LABEL'),
          description: t('SETTINGS.BILLING.BILLING_DETAILS.COUNTRY.DESCRIPTION'),
          name: ['account', 'country'],
          style: { margin: 0, width: windowSize.innerWidth > 900 ? 265 : '100%' },
          element: (
            <Select
              showSearch
              disabled
              style={{ minWidth: '100%' }}
              placeholder={t('GLOBAL.COUNTRY')}
              filterOption={(input, option) => {
                const label = option!.label! as string;
                return label.toLowerCase().indexOf(input.toLowerCase()) >= 0;
              }}
            >
              {countries?.map((country) => {
                return (
                  <Option value={country.code} key={country.code} label={country.label}>
                    <div className="demo-option-label-item">
                      <span role="img" aria-label={country.label}>
                        {country.emoji}{' '}
                      </span>
                      {country.label}
                    </div>
                  </Option>
                );
              })}
            </Select>
          ),
          elementBelow: windowSize.innerWidth <= 900,
          show: true,
        },
        {
          label: t('SETTINGS.BILLING.BILLING_DETAILS.ADDRESS.LABEL'),
          description: t('SETTINGS.BILLING.BILLING_DETAILS.ADDRESS.DESCRIPTION'),
          name: ['account', 'address'],
          style: { margin: 0, width: windowSize.innerWidth > 900 ? 265 : '100%' },
          element: <PlaceAutocomplete onAddressChange={onAddressChange} />,
          elementBelow: windowSize.innerWidth <= 900,
          show: true,
        },
        {
          label: t('SETTINGS.BILLING.BILLING_DETAILS.CITY.LABEL'),
          description: t('SETTINGS.BILLING.BILLING_DETAILS.CITY.DESCRIPTION'),
          name: ['account', 'city'],
          style: { margin: 0, width: windowSize.innerWidth > 900 ? 265 : '100%' },
          element: <Input placeholder={t('GLOBAL.CITY')} disabled />,
          elementBelow: windowSize.innerWidth <= 900,
          show: true,
        },
        {
          label: t('SETTINGS.BILLING.BILLING_DETAILS.POSTAL_CODE.LABEL'),
          description: t('SETTINGS.BILLING.BILLING_DETAILS.POSTAL_CODE.DESCRIPTION'),
          name: ['account', 'zip'],
          style: { margin: 0, width: windowSize.innerWidth > 900 ? 265 : '100%' },
          element: <Input placeholder={t('GLOBAL.ZIP')} disabled />,
          elementBelow: windowSize.innerWidth <= 900,
          show: true,
        },
      ],
    ],
    [
      [
        {
          label: t('SETTINGS.BILLING.BILLING_DETAILS.PEPPOL.PEPPOL_ID.LABEL'),
          description: t('SETTINGS.BILLING.BILLING_DETAILS.PEPPOL.PEPPOL_ID.DESCRIPTION'),
          name: ['account', 'peppol_id'],
          style: { margin: 0, width: windowSize.innerWidth > 900 ? 265 : '100%' },
          element: (
            <Input
              placeholder={t('SETTINGS.BILLING.BILLING_DETAILS.PEPPOL.PEPPOL_ID.LABEL')}
              disabled={hasPeppolId}
              prefix={
                isPeppolIdValid ? (
                  <Tooltip title={t('SETTINGS.BILLING.BILLING_DETAILS.PEPPOL.PEPPOL_ID.VALID_TOOLTIP')}>
                    <Icon icon="circle-check" style={{ color: '#52c41a', marginRight: 8 }} />
                  </Tooltip>
                ) : null
              }
            />
          ),
          elementBelow: windowSize.innerWidth <= 900,
          show: true,
        },
        {
          label: t('SETTINGS.BILLING.BILLING_DETAILS.PEPPOL.RECEIVE_INVOICES_EMAIL.LABEL'),
          description: t('SETTINGS.BILLING.BILLING_DETAILS.PEPPOL.RECEIVE_INVOICES_EMAIL.DESCRIPTION'),
          name: ['account', 'receive_invoices_email'],
          style: { margin: 0, width: windowSize.innerWidth > 900 ? 265 : '100%' },
          element: <Switch defaultChecked={currentSettings?.account?.receive_invoices_email} onChange={(checked, e) => updateForm(checked, e, 'freeclockin')}/>,
          elementBelow: windowSize.innerWidth <= 900,
          show: hasPeppolId || peppolId,
        },
        {
          label: t('SETTINGS.BILLING.BILLING_DETAILS.PEPPOL.INVOICE_EMAIL.LABEL'),
          description: t('SETTINGS.BILLING.BILLING_DETAILS.PEPPOL.INVOICE_EMAIL.DESCRIPTION'),
          name: ['account', 'invoice_email'],
          style: { margin: 0, width: windowSize.innerWidth > 900 ? 265 : '100%' },
          element: <Input type="email" placeholder={t('SETTINGS.BILLING.BILLING_DETAILS.PEPPOL.INVOICE_EMAIL.LABEL')} />,
          elementBelow: windowSize.innerWidth <= 900,
          show: receiveInvoicesEmail,
          valuePropName: 'checked',
          shouldUpdate: (prevValues, curValues) =>
            prevValues.account?.receive_invoices_email !== curValues.account?.receive_invoices_email,
        },
      ],
    ],
  ];

  const onValuesChanged = () => {
    setFormHasChanged(true);
  };

  return (
    <div className={className}>
      <h2>{t('SETTINGS.BILLING.BILLING_DETAILS.TITLE')}</h2>
      <SettingsForm
        form={form}
        formHasChanged={formHasChanged}
        elements={elements}
        lists={lists}
        loading={loading}
        onFinish={onFinish}
        onReset={onReset}
        onValuesChange={onValuesChanged}
      />
    </div>
  );
};

export default BillingDetails;

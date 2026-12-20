import React, { useMemo } from 'react';
import { Button, Col, DatePicker, Form, Input, Row, Select } from 'antd';
import { FormInstance } from 'antd/es/form';
import { useTranslation } from 'react-i18next';
import PhoneInput from 'react-phone-input-2';
import 'react-phone-input-2/lib/style.css';
import { useCountries } from '@/hooks/use-countries';
import { SelfServiceFormValues, V4SelfServiceField, V4SelfServiceForm } from '../types';
import { getBirthDateFromNationalNumber, isValidBelgianNationalNumber, isValidIban } from '../utils';

type Props = {
  form: FormInstance;
  config?: V4SelfServiceForm;
  isSaving: boolean;
  onFinish: (values: SelfServiceFormValues) => void;
  onValuesChange: (changed: any) => void;
};

const RegistrationForm: React.FC<Props> = ({ form, config, isSaving, onFinish, onValuesChange }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const { countries } = useCountries();

  const fieldById = useMemo(() => {
    const map: { [id: string]: V4SelfServiceField } = {};
    (config?.fields || []).forEach((field) => {
      map[field.id] = field;
    });
    return map;
  }, [config]);

  const isRequired = (id: string, fallback: boolean): boolean => {
    const field = fieldById[id];
    return field ? field.required : fallback;
  };

  const countryOptions = countries.map((country) => ({
    value: country.code,
    label: `${country.emoji} ${country.label}`,
  }));

  const filterCountry = (input: string, option: any) =>
    String(option?.label || '')
      .toLowerCase()
      .indexOf(input.toLowerCase()) >= 0;

  return (
    <Form form={form} size="large" layout="vertical" onFinish={onFinish} onValuesChange={onValuesChange}>
      <div className="card">
        <h3 className="section-title">{t('self-service.personal-information')}</h3>
        <Form.Item
          name="email"
          label={t('GLOBAL.EMAIL')}
          rules={[
            { required: isRequired('email', true) },
            { type: 'email' },
            {
              pattern: /^(?!.*@shyfter\.co$).*$/i,
              message: t('self-service.invalid-email'),
            },
          ]}
        >
          <Input type="email" />
        </Form.Item>
        <Row gutter={20}>
          <Col xs={24} md={12}>
            <Form.Item
              name="firstName"
              label={t('GLOBAL.FIRSTNAME')}
              rules={[{ required: isRequired('first_name', true) }]}
            >
              <Input />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              name="lastName"
              label={t('GLOBAL.LASTNAME')}
              rules={[{ required: isRequired('last_name', true) }]}
            >
              <Input />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item
          name="phone"
          label={t('GLOBAL.PHONE')}
          rules={[
            {
              validator: (_rule: any, value: any) => {
                const digits = String(value || '').replace(/[^0-9]/g, '');
                if (isRequired('phone', true) && !digits) {
                  return Promise.reject(t('self-service.invalid-phone'));
                }
                if (digits && (digits.length < 9 || digits.length > 15)) {
                  return Promise.reject(t('self-service.invalid-phone'));
                }
                return Promise.resolve();
              },
            },
          ]}
        >
          <PhoneInput
            country="be"
            placeholder=""
            preferredCountries={['be', 'fr', 'nl', 'lu']}
            containerClass="ant-form-item-control-input-content"
            inputClass="ant-input"
            inputStyle={{ width: '100%' }}
          />
        </Form.Item>
        <Row gutter={20}>
          <Col xs={24} md={12}>
            <Form.Item
              name="birthDate"
              label={t('GLOBAL.BIRTH_DATE')}
              rules={[
                { required: isRequired('birth_date', false) },
                {
                  validator: (_rule: any, value: any) => {
                    const nationalNumber = form.getFieldValue('nationalNumber');
                    if (!value || !nationalNumber) {
                      return Promise.resolve();
                    }
                    const derived = getBirthDateFromNationalNumber(nationalNumber);
                    if (derived && value.format('YYYY-MM-DD') !== derived) {
                      return Promise.reject(t('self-service.birthdate-mismatch'));
                    }
                    return Promise.resolve();
                  },
                },
              ]}
            >
              <DatePicker style={{ width: '100%' }} format="DD-MM-YYYY" />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item name="gender" label={t('GLOBAL.GENDER')} rules={[{ required: isRequired('gender', false) }]}>
              <Select
                allowClear
                options={['1', '2', '3'].map((gender) => ({ value: gender, label: t(`GENDERS.${gender}`) }))}
              />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={20}>
          <Col xs={24} md={12}>
            <Form.Item
              name="nationality"
              label={t('GLOBAL.NATIONALITY')}
              rules={[{ required: isRequired('nationality', false) }]}
            >
              <Select
                showSearch
                optionFilterProp="label"
                filterOption={filterCountry}
                allowClear
                options={countryOptions}
              />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              name="birthCountry"
              label={t('GLOBAL.BIRTH_COUNTRY')}
              rules={[{ required: isRequired('birth_country', false) }]}
            >
              <Select
                showSearch
                optionFilterProp="label"
                filterOption={filterCountry}
                allowClear
                options={countryOptions}
              />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={20}>
          <Col xs={24} md={12}>
            <Form.Item
              name="birthPlace"
              label={t('GLOBAL.BIRTH_PLACE')}
              rules={[{ required: isRequired('birth_place', false) }]}
            >
              <Input />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              name="nationalNumber"
              label={t('GLOBAL.NATIONAL_NUMBER')}
              rules={[
                { required: isRequired('national_number', false) },
                {
                  validator: (_rule: any, value: any) => {
                    if (!value) {
                      return Promise.resolve();
                    }
                    return isValidBelgianNationalNumber(value)
                      ? Promise.resolve()
                      : Promise.reject(t('self-service.invalid-niss'));
                  },
                },
              ]}
            >
              <Input />
            </Form.Item>
          </Col>
        </Row>
      </div>
      <div className="card">
        <h3 className="section-title">{t('self-service.bank-account')}</h3>
        <Form.Item
          name="iban"
          label="IBAN"
          rules={[
            { required: isRequired('iban', false) },
            {
              validator: (_rule: any, value: any) => {
                if (!value) {
                  return Promise.resolve();
                }
                return isValidIban(value) ? Promise.resolve() : Promise.reject(t('self-service.invalid-iban'));
              },
            },
          ]}
        >
          <Input />
        </Form.Item>
      </div>
      <Form.Item className="submit">
        <Button loading={isSaving} size="large" type="primary" htmlType="submit" block>
          {t('GLOBAL.SAVE')}
        </Button>
      </Form.Item>
      <span className="accept-terms">{t('FORMS.ACCEPT_TERMS')}</span>
      <span className="generated-by">{t('SUBSCRIBE.GENERATE_BY_SHYFTER')}</span>
    </Form>
  );
};

export default RegistrationForm;

import { useCountries } from '@/hooks/use-countries';
import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { IAddress } from '@/types/address.model';
import { handleError } from '@/utils';
import { Button, Col, Form, Input, Modal, Row, Select } from 'antd';
import axios from 'axios';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import PlaceAutocomplete from './PlaceAutocomplete';

interface Props {
  className?: string;
  visible: boolean;
  setVisible: React.Dispatch<React.SetStateAction<boolean>>;
}

const { Option } = Select;

const ModalTrialVerifyData: React.FC<Props> = ({ className, visible, setVisible }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartment },
    dispatch,
  } = useContext(AppContext);
  const [form] = Form.useForm();
  const [address, setAddress] = useState<IAddress | null>(null);
  const [loading, setLoading] = useState(false);

  const { countries } = useCountries();

  useEffect(() => {
    form.setFieldsValue({
      company: activeDepartment?.accountCompany,
      vat: activeDepartment?.accountVat,
      address: activeDepartment?.accountAddress,
      city: activeDepartment?.accountCity,
      zip: activeDepartment?.accountZip,
      country: activeDepartment?.accountCountry,
    });
  }, [activeDepartment]);

  // Handle form submission
  const onFinish = (values: any) => {
    setLoading(true);
    axios
      .post(`${process.env.REACT_APP_API_URL}/v3/trials/verify-data`, values, {
        params: {
          departmentId: activeDepartment?.id,
        },
      })
      .then(({ data }) => {
        localStorage.setItem(`trials.${activeDepartment!.id}.modal-verify-data-closed`, 'true');
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoading(false);
        setVisible(false);
      });
  };

  const onClose = () => {
    setVisible(false);
    localStorage.setItem(`trials.${activeDepartment!.id}.modal-verify-data-closed`, 'true');
  };

  const onAddressChange = (address: IAddress) => {
    form.setFieldsValue({
      ...address,
      address: address.fullAddress,
    });
    setAddress(address);
  };

  return (
    <Modal
      className={className}
      onCancel={onClose}
      visible={visible}
      footer={null}
      width="50%"
      onOk={onClose}
      closable={false}
      maskClosable={false}
    >
      <h1>{t('TRIAL.MODAL_VERIFY_DATA.TITLE')}</h1>
      <p>{t('TRIAL.MODAL_VERIFY_DATA.DESCRIPTION')}</p>

      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        style={{ textAlign: 'left', marginTop: 32 }}
        initialValues={{}}
      >
        {/* Section 1: Create your password */}
        <div style={{ marginBottom: 32 }}>
          <h2 style={{ fontWeight: 600, marginBottom: 16, textAlign: 'left', color: colors.green }}>
            {t('TRIAL.MODAL_VERIFY_DATA.CREATE_PASSWORD')}
          </h2>
          <Row gutter={24}>
            <Col span={12}>
              <Form.Item
                label={t('GLOBAL.PASSWORD')}
                name="password"
                rules={[{ required: true }, { min: 8 }]}
                hasFeedback
              >
                <Input.Password placeholder={t('GLOBAL.PASSWORD')} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                label={t('TRIAL.MODAL_VERIFY_DATA.CONFIRM_PASSWORD')}
                name="confirmPassword"
                dependencies={['password']}
                hasFeedback
                rules={[
                  { required: true },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || getFieldValue('password') === value) {
                        return Promise.resolve();
                      }
                      return Promise.reject(t('CONFIRM_EMAIL.PASSWORDS_DONT_MATCH'));
                    },
                  }),
                ]}
              >
                <Input.Password placeholder={t('TRIAL.MODAL_VERIFY_DATA.CONFIRM_PASSWORD')} />
              </Form.Item>
            </Col>
          </Row>
        </div>

        {/* Section 2: Verify your company's data */}
        <div>
          <h2 style={{ fontWeight: 600, marginBottom: 16, textAlign: 'left', color: colors.green }}>
            {t('TRIAL.MODAL_VERIFY_DATA.VERIFY_COMPANY')}
          </h2>
          <Row gutter={24}>
            <Col span={12}>
              <Form.Item label={t('GLOBAL.COMPANY')} name="company">
                <Input placeholder={t('GLOBAL.COMPANY')} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label={t('GLOBAL.VAT')} name="vat">
                <Input placeholder={t('GLOBAL.VAT')} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label={t('GLOBAL.ADDRESS')} name="address">
                <PlaceAutocomplete onAddressChange={onAddressChange} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label={t('GLOBAL.CITY')} name="city">
                <Input placeholder={t('GLOBAL.CITY')} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label={t('GLOBAL.ZIP')} name="zip">
                <Input placeholder={t('GLOBAL.ZIP')} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label={t('GLOBAL.COUNTRY')} name="country">
                <Select
                  placeholder={t('GLOBAL.COUNTRY')}
                  filterOption={(input, option) => {
                    const label = option!.label! as string;
                    return label.toLowerCase().indexOf(input.toLowerCase()) >= 0;
                  }}
                  showSearch
                >
                  {countries.map((country) => (
                    <Option key={country.code} value={country.code} label={country.label}>
                      {country.emoji} {country.label}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>
        </div>

        <div style={{ marginTop: 32, textAlign: 'center' }}>
          <Button type="primary" size="large" htmlType="submit" loading={loading}>
            {t('GLOBAL.CONFIRM')}
          </Button>
        </div>
      </Form>
    </Modal>
  );
};

export default styled(ModalTrialVerifyData)`
  .ant-modal-body {
    padding-top: 50px;
    text-align: center;
    h1 {
      font-weight: 600;
      margin-bottom: 20px;
    }
    h2 {
      font-size: 20px;
      margin-bottom: 16px;
      text-align: left;
    }
  }
  .ant-form-item {
    margin-bottom: 16px;
  }
`;

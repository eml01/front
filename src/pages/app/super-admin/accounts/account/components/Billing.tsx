import { useWindowSize } from '@/hooks/use-window-size';
import { Checkbox, Form, Input, Select, Switch } from 'antd';
import { FormInstance } from 'antd/lib/form';
import Axios from 'axios';
import { countries } from 'countries-list';
import React from 'react';
import PhoneInput from 'react-phone-input-2';
import styled from 'styled-components';

const { Option } = Select;

interface Props {
  className?: string;
  form: FormInstance;
  setValid: React.Dispatch<React.SetStateAction<boolean>>;
  setFormatValid: React.Dispatch<React.SetStateAction<boolean>>;
  setModalInvalidVatVisible: React.Dispatch<React.SetStateAction<boolean>>;
  na: boolean;
  setNa: React.Dispatch<React.SetStateAction<boolean>>;
}

const Billing: React.FC<Props> = ({
  className,
  form,
  setValid,
  setFormatValid,
  setModalInvalidVatVisible,
  na,
  setNa,
}) => {
  const { windowSize } = useWindowSize();

  // Obtain current VAT number from the form to determine if field should be disabled
  const billingValues = form.getFieldValue('billing') || {};
  const vatNumberValue = billingValues.vatNumber || '';

  const onVatChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const vatNumber = e?.target?.value;
    const countryCode = form.getFieldValue(['billing', 'country']);
    if (countryCode && vatNumber && !na) {
      Axios.get(`${process.env.REACT_APP_API_URL}/v3/operations/check-vat`, {
        params: {
          countryCode,
          vatNumber,
        },
      })
        .then(({ data }) => {
          const { billing = {} } = { ...form.getFieldsValue() };
          const { company_address = '', company_name = '', valid, vat_number, format_valid } = data;
          const name = company_name || form.getFieldValue(['billing', 'companyName']);
          setValid(valid);
          setFormatValid(format_valid);
          if (!format_valid || !valid) {
            setModalInvalidVatVisible(true);
          }
          if (valid) {
            const [address, rest = ''] = company_address.replace('↵', '\n').split(/\n/gi);
            const [zip, ...cityRest] = rest.split(' ');
            billing.companyName = company_name;
            billing.address = address;
            billing.city = cityRest.join(' ');
            billing.zip = zip;
            billing.validatedVat = true;
            billing.vatNumber = vat_number;
          } else {
            billing.validatedVat = false;
          }

          form.setFieldsValue({
            billing,
          });
        })
        .catch((error) => {
          console.log(error);
        });
    }
  };

  return (
    <div className={`${className} card-shadow`}>
      <h3>Coordonnées de facturation</h3>
      <div style={{ display: 'flex' }}>
        <Form.Item
          label="Pays"
          name={['billing', 'country']}
          style={{ display: 'inline-block', width: windowSize.innerWidth > 900 ? 210 : '100%', marginRight: 10 }}
          rules={[{ required: true }]}
        >
          <Select
            showSearch
            style={{ width: '100%' }}
            placeholder="Pays"
            filterOption={(input, option) => {
              const label = option!.label! as string;
              return label.toLowerCase().indexOf(input.toLowerCase()) >= 0;
            }}
          >
            {Object.entries(countries).map((key) => {
              const { name, emoji } = key[1];
              return (
                <Option value={key[0]} key={key[0]} label={name}>
                  <div className="demo-option-label-item">
                    <span role="img" aria-label={name}>
                      {emoji}{' '}
                    </span>
                    {name}
                  </div>
                </Option>
              );
            })}
          </Select>
        </Form.Item>
        <div style={{ display: 'flex', flexDirection: 'column', position: 'relative' }}>
          <Form.Item
            label="N° TVA"
            name={['billing', 'vatNumber']}
            style={{ display: 'inline-block', width: windowSize.innerWidth > 900 ? 320 : '100%', margin: 0 }}
            rules={[{ required: !na }]}
          >
            <Input placeholder="N° TVA" onBlur={onVatChange} disabled={!!vatNumberValue} />
          </Form.Item>
          <Form.Item name={['billing', 'na']} valuePropName="checked" style={{ margin: 0 }}>
            <Checkbox
              checked={na}
              onChange={(e) => {
                setNa(e.target.checked);
                if (e.target.checked) {
                  const { billing = {} } = { ...form.getFieldsValue() };
                  billing.vatNumber = '';
                  form.setFieldsValue({
                    billing,
                  });
                }
              }}
            >
              Non assujetti à la TVA
            </Checkbox>
          </Form.Item>
        </div>
      </div>
      <Form.Item name={['billing', 'validatedVat']} label="Switch" valuePropName="checked" style={{ display: 'none' }}>
        <Switch />
      </Form.Item>
      <Form.Item label="Société" name={['billing', 'companyName']} rules={[{ required: true }]}>
        <Input placeholder="Société" style={{ width: windowSize.innerWidth > 900 ? 540 : '100%' }} />
      </Form.Item>
      <Form.Item label="Adresse" name={['billing', 'address']} rules={[{ required: true }]}>
        <Input placeholder="Adresse" style={{ width: windowSize.innerWidth > 900 ? 540 : '100%' }} />
      </Form.Item>
      <Form.Item style={{ marginBottom: 0 }}>
        <Form.Item
          label="Code postal"
          name={['billing', 'zip']}
          style={{ display: 'inline-block', width: windowSize.innerWidth > 900 ? 210 : '100%', marginRight: 10 }}
          rules={[{ required: true }]}
        >
          <Input placeholder="Code postal" />
        </Form.Item>
        <Form.Item
          label="Ville"
          name={['billing', 'city']}
          style={{ display: 'inline-block', width: windowSize.innerWidth > 900 ? 320 : '100%' }}
          rules={[{ required: true }]}
        >
          <Input placeholder="Ville" />
        </Form.Item>
      </Form.Item>
      <Form.Item style={{ marginBottom: 0 }}>
        <Form.Item
          label="Nom"
          name={['billing', 'lastName']}
          style={{ display: 'inline-block', width: windowSize.innerWidth > 900 ? 265 : '100%', marginRight: 10 }}
          rules={[{ required: true }]}
        >
          <Input placeholder="Nom" />
        </Form.Item>
        <Form.Item
          label="Prénom"
          name={['billing', 'firstName']}
          style={{ display: 'inline-block', width: windowSize.innerWidth > 900 ? 265 : '100%' }}
          rules={[{ required: true }]}
        >
          <Input placeholder="Prénom" />
        </Form.Item>
      </Form.Item>
      <Form.Item style={{ marginBottom: 0 }}>
        <Form.Item
          label="Email"
          name={['billing', 'email']}
          style={{ display: 'inline-block', width: windowSize.innerWidth > 900 ? 265 : '100%', marginRight: 10 }}
          rules={[{ required: true }]}
        >
          <Input placeholder="Email" />
        </Form.Item>
        <Form.Item
          label="Téléphone"
          name={['billing', 'phone']}
          style={{ display: 'inline-block', width: windowSize.innerWidth > 900 ? 265 : '100%' }}
          rules={[{ required: true }]}
        >
          <PhoneInput
            containerClass="ant-form-item-control-input-content"
            inputClass="ant-input"
            inputStyle={{ width: windowSize.innerWidth > 900 ? 265 : '100%', background: '#f7f8fb' }}
          />
        </Form.Item>
      </Form.Item>
      <h3 style={{ marginTop: 10 }}>Coordonnées de facturation (facultatif)</h3>
      <Form.Item style={{ marginBottom: 0 }}>
        <Form.Item
          label="Nom"
          name={['invoice', 'lastName']}
          style={{ display: 'inline-block', width: windowSize.innerWidth > 900 ? 265 : '100%', marginRight: 10 }}
        >
          <Input placeholder="Nom" />
        </Form.Item>
        <Form.Item
          label="Prénom"
          name={['invoice', 'firstName']}
          style={{ display: 'inline-block', width: windowSize.innerWidth > 900 ? 265 : '100%' }}
        >
          <Input placeholder="Prénom" />
        </Form.Item>
      </Form.Item>
      <Form.Item style={{ marginBottom: 0 }}>
        <Form.Item
          label="Email"
          name={['invoice', 'email']}
          style={{ display: 'inline-block', width: windowSize.innerWidth > 900 ? 265 : '100%', marginRight: 10 }}
        >
          <Input placeholder="Email" />
        </Form.Item>
        <Form.Item
          label="Téléphone"
          name={['invoice', 'phone']}
          style={{ display: 'inline-block', width: windowSize.innerWidth > 900 ? 265 : '100%' }}
        >
          <PhoneInput
            containerClass="ant-form-item-control-input-content"
            inputClass="ant-input"
            inputStyle={{ width: windowSize.innerWidth > 900 ? 265 : '100%', background: '#f7f8fb' }}
          />
        </Form.Item>
      </Form.Item>
    </div>
  );
};

export default styled(Billing)``;

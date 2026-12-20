import PlaceAutocomplete from '@/pages/app/components/PlaceAutocomplete';
import { IAddress } from '@/types/address.model';
import { useWindowSize } from '@/hooks/use-window-size';
import { Form, Input, Select } from 'antd';
import { FormInstance } from 'antd/es/form/Form';
import cc from 'currency-codes';
import moment from 'moment';
import 'moment-timezone';
import React, { useEffect, useState } from 'react';
import PhoneInput from 'react-phone-input-2';
import 'react-phone-input-2/lib/style.css';
import styled from 'styled-components';

const timezones = moment.tz.names();

interface Props {
  className?: string;
  form: FormInstance;
  prefillAddress?: string | null;
}

const { Option } = Select;

const Department: React.FC<Props> = ({ className, form, prefillAddress }) => {
  const { windowSize } = useWindowSize();

  const onAddressChange = (address: IAddress) => {
    const departmentField = { ...form.getFieldValue('department') };
    form.setFieldsValue({
      department: {
        ...departmentField,
        ...address,
        ['search-input']: address.fullAddress,
      },
    });
  };

  return (
    <div className={`${className} card-shadow`}>
      <h3>Coordonnées du département</h3>
      <Form.Item style={{ marginBottom: 0 }}>
        <Form.Item
          label="Etablissement"
          name={['department', 'companyName']}
          style={{ display: 'inline-block', width: windowSize.innerWidth > 900 ? 320 : '100%', marginRight: 10 }}
          rules={[{ required: true }]}
        >
          <Input placeholder="Entreprise" />
        </Form.Item>
        <Form.Item
          label="Code"
          name={['department', 'shortCode']}
          style={{ display: 'inline-block', width: windowSize.innerWidth > 900 ? 210 : '100%' }}
          rules={[{ required: true }]}
        >
          <Input placeholder="Code" />
        </Form.Item>
      </Form.Item>
      <Form.Item label="Adresse" name={['department', 'search-input']} rules={[{ required: true }]}>
        <PlaceAutocomplete onAddressChange={onAddressChange} prefillAddress={prefillAddress} />
      </Form.Item>
      <Form.Item style={{ marginBottom: 0 }}>
        <Form.Item
          label="Code postal"
          name={['department', 'zip']}
          style={{ display: 'inline-block', width: windowSize.innerWidth > 900 ? 210 : '100%', marginRight: 10 }}
        >
          <Input disabled={true} placeholder="Code postal" />
        </Form.Item>
        <Form.Item
          label="Ville"
          name={['department', 'city']}
          style={{ display: 'inline-block', width: windowSize.innerWidth > 900 ? 320 : '100%' }}
        >
          <Input disabled={true} placeholder="Ville" />
        </Form.Item>
      </Form.Item>
      <Form.Item style={{ marginBottom: 0 }}>
        <Form.Item
          label="Pays"
          name={['department', 'country']}
          style={{ display: 'inline-block', width: windowSize.innerWidth > 900 ? 210 : '100%', marginRight: 10 }}
          rules={[{ required: true }]}
        >
          <Input disabled={true} placeholder="Pays" />
        </Form.Item>
        <Form.Item
          label="Monnaie"
          name={['department', 'currency']}
          style={{ display: 'inline-block', width: windowSize.innerWidth > 900 ? 320 : '100%' }}
          rules={[{ required: true }]}
        >
          <Select
            getPopupContainer={(trigger) => trigger}
            showSearch
            placeholder="Choisir une monnaie"
            optionFilterProp="children"
            filterOption={(input, option) => option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
          >
            {cc.data.map((currency) => (
              <Option key={`currency_${currency.code}`} value={`${currency.code}`}>
                {currency.currency}
              </Option>
            ))}
          </Select>
        </Form.Item>
      </Form.Item>
      <Form.Item style={{ marginBottom: 0 }}>
        <Form.Item
          label="Fuseau horaire"
          name={['department', 'timezone']}
          style={{ display: 'inline-block', width: windowSize.innerWidth > 900 ? 210 : '100%', marginRight: 10 }}
          rules={[{ required: true }]}
        >
          <Select
            getPopupContainer={(trigger) => trigger}
            showSearch
            placeholder="Choisir un fuseau horaire"
            optionFilterProp="children"
            filterOption={(input, option) => option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
          >
            {timezones.map((timezone, index) => (
              <Option key={`timezone_${index}`} value={`${timezone}`}>
                {timezone}
              </Option>
            ))}
          </Select>
        </Form.Item>
        <Form.Item
          label="Langue"
          name={['department', 'lang']}
          style={{ display: 'inline-block', width: windowSize.innerWidth > 900 ? 130 : '100%', marginRight: 10 }}
          rules={[{ required: true }]}
        >
          <Select
            getPopupContainer={(trigger) => trigger}
            placeholder="Choisir une langue"
            optionFilterProp="children"
            filterOption={(input, option) => option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
          >
            <Option value="en">Anglais</Option>
            <Option value="fr">Français</Option>
            <Option value="nl">Dutch</Option>
            <Option value="es">Espagnol</Option>
          </Select>
        </Form.Item>
        <Form.Item
          label="Téléphone"
          name={['department', 'phone']}
          style={{ display: 'inline-block', width: windowSize.innerWidth > 900 ? 180 : '100%' }}
          rules={[{ required: true }]}
        >
          <PhoneInput
            containerClass="ant-form-item-control-input-content"
            inputClass="ant-input"
            inputStyle={{ width: windowSize.innerWidth > 900 ? 180 : '100%', background: '#f7f8fb' }}
          />
        </Form.Item>
      </Form.Item>
      <Form.Item label="Longitude" name={['department', 'lng']} style={{ display: 'none' }}>
        <Input disabled={true} />
      </Form.Item>
      <Form.Item label="Latitude" name={['department', 'lat']} style={{ display: 'none' }}>
        <Input disabled={true} />
      </Form.Item>
      <Form.Item label="Rue" name={['department', 'address']} style={{ display: 'none' }}>
        <Input disabled={true} />
      </Form.Item>
      <Form.Item label="Addresse complète" name={['department', 'fullAddress']} style={{ display: 'none' }}>
        <Input disabled={true} />
      </Form.Item>
    </div>
  );
};

const DepartmentStyled = styled(Department)``;

export default DepartmentStyled;

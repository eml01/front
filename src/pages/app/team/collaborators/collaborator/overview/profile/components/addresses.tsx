import { useCountries } from '@/hooks/use-countries';
import PlaceAutocomplete from '@/pages/app/components/PlaceAutocomplete';
import { client } from '@/ReactQueryProvider';
import { IAddress } from '@/types/address.model';
import { handleError } from '@/utils';
import { CaretRightOutlined } from '@ant-design/icons';
import {
  Alert,
  Button,
  Col,
  Collapse,
  DatePicker,
  Form,
  Input,
  InputNumber,
  message,
  Row,
  Select,
  Tooltip,
} from 'antd';
import { FormInstance } from 'antd/es/form/Form';
import moment from 'moment';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { createAddress, deleteAddress, editAddress } from '../api';
import { V4GetProfileResponse, V4ProfileAddress } from '../types/profile.types';
import colors from '@/styles/colors';

interface Props {
  className?: string;
  profile: V4GetProfileResponse;
  form: FormInstance<any>;
  socialSecretary: 'acerta' | 'attentia' | 'easy-pay';
}

const Addresses: React.FC<Props> = ({ className, profile, form, socialSecretary }) => {
  const { t } = useTranslation();

  const { countries } = useCountries();

  const [allAddresses, setAllAddresses] = useState<V4ProfileAddress[]>([]);
  const [activeKey, setActiveKey] = useState<string[]>([]);
  const addressesWatch = Form.useWatch('addresses', form);

  const translationByMissingField: { [key: string]: string } = {
    validFrom: 'general.valid-from',
    line1: 'general.address.street',
    houseNumber: 'general.address.house-number',
    postBox: 'general.address.box',
    zipCode: 'general.address.zip',
    city: 'general.address.city',
    state: 'general.address.state',
    countryCode: 'general.address.country',
  };

  useEffect(() => {
    if (!profile) return;
    setAllAddresses(profile.data.addresses);

    // A collaborator may have no address yet: nothing to open then
    if (socialSecretary === 'easy-pay' && profile.data.addresses.length > 0) {
      setActiveKey([profile.data.addresses[0].id]);
    }
  }, [profile, form]);

  const onAddressChange = (address: IAddress, i: number) => {
    if (!address.street) return;

    form.setFieldsValue({
      addresses: {
        [i]: {
          id: form.getFieldValue(['addresses', i, 'id']),
          validFrom: form.getFieldValue(['addresses', i, 'validFrom']),
          line1: address.street,
          houseNumber: address.streetNumber,
          zipCode: address.zip,
          city: address.city,
          state: address.city,
          countryCode: address.country,
        },
      },
    });
  };

  const onAddAddress = () => {
    const newAddress = {
      id: `new-${Date.now()}`,
      validFrom: moment().format('YYYY-MM-DD'),
      line1: null,
      houseNumber: null,
      postBox: null,
      zipCode: null,
      city: null,
      state: null,
      countryCode: null,
    };

    setAllAddresses((prev) => [...prev, newAddress] as any);

    form.setFieldsValue({
      addresses: [
        ...allAddresses.map((address) => ({
          ...address,
          validFrom: moment(address.validFrom),
        })),
        {
          ...newAddress,
          validFrom: moment(newAddress.validFrom),
        },
      ],
    });

    setActiveKey([newAddress.id]);
  };

  const onSaveAddress = async (addressId: string, index: number) => {
    if (!profile) return;

    const { addresses } = form.getFieldsValue();
    const address = addresses.filter((address: any) => !!address).find((address: any) => address.id == addressId);
    if (!address) return;

    try {
      const res: any = await createAddress(profile.data.id, {
        ...address,
        validFrom: moment(address.validFrom).format('YYYY-MM-DD'),
      });
      const addedAddress = res.data.find((a: any) => a.validFrom === address.validFrom.format('YYYY-MM-DD'));
      setActiveKey([addedAddress.id]);
      setAllAddresses(allAddresses.map((a, i) => i === index ? addedAddress : a));
      resetFormAfterSuccessfulSubmit(addressId, index);
      message.success(t('users.profile.addresses.address-created'));
    } catch (error) {
      applyErrorsToForm(error, addressId, index);
    }

    client.invalidateQueries({ queryKey: ['get-profile', profile.data.id] });
  };

  const onEditAddress = async (addressId: string, index: number) => {
    if (!profile) return;

    const { addresses } = form.getFieldsValue();
    const address = addresses.filter((address: any) => !!address).find((address: any) => address.id == addressId);
    if (!address) return;

    try {
      const res: any = await editAddress(profile.data.id, addressId, {
        ...address,
        validFrom: moment(address.validFrom).format('YYYY-MM-DD'),
      });
      const newAddress = res.data.find((fs: any) => fs.id === addressId);
      setAllAddresses(allAddresses.map((a, i) => i === index ? newAddress : a));
      resetFormAfterSuccessfulSubmit(addressId, index);
      message.success(t('users.profile.addresses.address-edited'));
    } catch (error) {
      applyErrorsToForm(error, addressId, index);
    }
  };

  const onDeleteAddress = async (e: React.MouseEvent<HTMLElement, MouseEvent>, addressId: string) => {
    e.preventDefault();
    e.stopPropagation();

    if (!profile) return;

    const addresses = form.getFieldValue('addresses');
    const address = addresses.find((address: any) => address.id == addressId);
    if (!address) return;

    if (address.id.startsWith('new-')) {
      setAllAddresses((prev) => prev.filter((address) => address.id !== addressId));
      return;
    }

    try {
      await deleteAddress(profile.data.id, addressId);
      message.success(t('users.profile.addresses.address-deleted'));
    } catch (error) {
      handleError(error);
    }

    client.invalidateQueries({ queryKey: ['get-profile', profile.data.id] });
  };

  const applyErrorsToForm = (error: any, addressId: string, index: number) => {
    const { addresses } = form.getFieldsValue();
    const address = addresses?.filter((address: any) => !!address).find((address: any) => address.id == addressId);

    if(error.status === 403) {
      message.error(t('general.not-allowed'));
    }

    if(error?.response?.errors?.hasOwnProperty('addressId')) {
      message.error(t(error.response.errors['addressId']));
    }

    if (!address) {
      return;
    }

    form.setFields(
      Object.keys(address).map((key) => ({
        name: ['addresses', index, key],
        errors: error.response?.errors?.[key] ? [error.response.errors[key]] : undefined,
      })),
    );
  }

  const resetFormAfterSuccessfulSubmit = (addressId: string, index: number) => {
    const { addresses } = form.getFieldsValue();
    const address = addresses.filter((address: any) => !!address).find((address: any) => address.id == addressId);

    if (!address) {
      return;
    }

    form.setFields(Object.keys(address).map((key) => ({
      name: ['addresses', index, key],
      value: address[key],
      errors: undefined,
    })));
  };

  return (
    <div className={className}>
      <span className={'title-wrapper'}>
        <h4>{t(socialSecretary === 'easy-pay' ? 'general.address.address' : 'general.address.addresses')}</h4>
        {profile.data?.external?.missingExportRequirements?.includes('address') && (
          <Tooltip title={t('users.profile.acerta.missing-address')}>
            <i className={'icon-attention'} />
          </Tooltip>
        )}
      </span>
      <div className="content">
        {allAddresses.length > 0 && (
          <Collapse
            accordion
            activeKey={activeKey}
            expandIcon={({ isActive }) => <CaretRightOutlined rotate={isActive ? 90 : 0} />}
            onChange={(key) => setActiveKey(key as string[])}
          >
            {allAddresses.map((address, i) => {
              const disabled = socialSecretary === 'acerta' ? i < allAddresses.length - 1 : false;
              const expired =
                address.validUntil && socialSecretary !== 'acerta'
                  ? moment(address.validUntil).isBefore(moment())
                  : false;
              const addressWatch = addressesWatch?.[i];
              const addressName = addressWatch?.line1 || (address && address.line1 ? address.line1 : '');
              const validFrom = moment(addressWatch?.validFrom || address.validFrom).format('YYYY-MM-DD');
              const newAddress = address.id.startsWith('new-');
              const missingFields = address.external?.missing
                ?.map((field) => t(translationByMissingField[field]) || null)
                ?.filter((f) => f);
              const headerTittle = `${addressName ? `${addressName} -` : ''} ${
                address.validUntil
                  ? t('general.from-date-to-date', { start: validFrom, end: address.validUntil })
                  : validFrom
                  ? t('general.since-date', { date: validFrom })
                  : t('general.address.new-address')
              }`;

              return (
                <Collapse.Panel
                  header={socialSecretary !== 'easy-pay' ? headerTittle : addressName}
                  key={address.id}
                  id={address.id}
                  className="site-collapse-custom-panel"
                  extra={
                    (address.external && !address.external.canDelete) ||
                    ['attentia', 'easy-pay'].includes(socialSecretary) ? undefined : (
                      <Button type="primary" danger onClick={(e) => onDeleteAddress(e, address.id)}>
                        <i className="icon-trash-empty" />
                      </Button>
                    )
                  }
                >
                  {address.external?.shared &&
                    !!missingFields?.length &&
                    ['acerta', 'easy-pay'].includes(socialSecretary) && (
                      <Alert
                        showIcon
                        type="warning"
                        style={{ marginBottom: '10px' }}
                        message={
                          <span>
                            {t('users.profile.acerta.missing-fields')} <b>{missingFields.join(', ')}</b>
                          </span>
                        }
                      />
                    )}
                  <Form.Item name={['addresses', i, 'id']} hidden initialValue={address.id} />
                  <Row gutter={[20, 0]}>
                    <Col
                      lg={8}
                      md={12}
                      style={{ width: '100%', display: socialSecretary !== 'easy-pay' ? 'flex' : 'none' }}
                    >
                      <Form.Item label={t('general.valid-from')} name={['addresses', i, 'validFrom']}>
                        <DatePicker size="large" style={{ width: '100%' }} disabled={expired || disabled} />
                      </Form.Item>
                    </Col>
                  </Row>
                  <Row gutter={[20, 0]}>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item label={t('general.address.street')} name={['addresses', i, 'line1']}>
                        <PlaceAutocomplete
                          size="large"
                          onAddressChange={(address) => onAddressChange(address, i)}
                          disabled={expired || disabled}
                        />
                      </Form.Item>
                    </Col>
                    <Col lg={4} md={12} style={{ width: '100%' }}>
                      <Form.Item label={t('general.address.house-number')} name={['addresses', i, 'houseNumber']}>
                        <Input size="large" style={{ width: '100%' }} disabled={expired || disabled} />
                      </Form.Item>
                    </Col>
                    <Col lg={4} md={12} style={{ width: '100%' }}>
                      <Form.Item label={t('general.address.box')} name={['addresses', i, 'postBox']}>
                        <Input size="large" style={{ width: '100%' }} disabled={expired || disabled} />
                      </Form.Item>
                    </Col>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item label={t('general.address.zip')} name={['addresses', i, 'zipCode']}>
                        <Input size="large" style={{ width: '100%' }} disabled={expired || disabled} />
                      </Form.Item>
                    </Col>
                  </Row>
                  <Row gutter={[20, 0]}>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item label={t('general.address.city')} name={['addresses', i, 'city']}>
                        <Input size="large" style={{ width: '100%' }} disabled={expired || disabled} />
                      </Form.Item>
                    </Col>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item label={t('general.address.state')} name={['addresses', i, 'state']}>
                        <Input size="large" style={{ width: '100%' }} disabled={expired || disabled} />
                      </Form.Item>
                    </Col>
                    <Col lg={4} md={12} style={{ width: '100%' }}>
                      <Form.Item label={t('general.address.country')} name={['addresses', i, 'countryCode']}>
                        <Select
                          showSearch
                          style={{ width: '100%' }}
                          filterOption={(input, option) => {
                            const label = option!.label! as string;
                            return label.toLowerCase().indexOf(input.toLowerCase()) >= 0;
                          }}
                          size="large"
                          disabled={expired || disabled}
                          allowClear
                        >
                          {countries.map((country) => {
                            return (
                              <Select.Option value={country.code} key={country.code} label={country.label}>
                                <div className="demo-option-label-item">
                                  <span role="img" aria-label={country.label}>
                                    {country.emoji}
                                  </span>{' '}
                                  {country.label}
                                </div>
                              </Select.Option>
                            );
                          })}
                        </Select>
                      </Form.Item>
                    </Col>
                    {['attentia', 'easy-pay'].includes(socialSecretary) && (
                      <Col lg={4} md={12} style={{ width: '100%' }}>
                        <Form.Item label={t('general.distance')} name={['addresses', i, 'distance']}>
                          <InputNumber size="large" style={{ width: '100%' }} disabled={expired || disabled} min={0} step="0.01" />
                        </Form.Item>
                      </Col>
                    )}
                    {socialSecretary === 'easy-pay' && (
                      <Col lg={8} md={12} style={{ width: '100%' }}>
                        <Form.Item
                          label={t('general.address.transportation-method')}
                          name={['addresses', i, 'transportationMethod']}
                        >
                          <Select
                            allowClear
                            showSearch
                            size={'large'}
                            disabled={expired || disabled}
                            style={{ width: '100%' }}
                            optionFilterProp={'label'}
                            dropdownMatchSelectWidth={false}
                          >
                            {profile.meta.transportMethods.map((m) => (
                              <Select.Option value={m.id} key={m.id} label={m.label}>
                                {m.label}
                              </Select.Option>
                            ))}
                          </Select>
                        </Form.Item>
                      </Col>
                    )}
                  </Row>
                  {!(expired || disabled) && (
                    <Button
                      type="primary"
                      onClick={() => (newAddress ? onSaveAddress(address.id, i) : onEditAddress(address.id, i))}
                    >
                      {newAddress ? t('general.save') : t('general.save-changes')}
                    </Button>
                  )}
                </Collapse.Panel>
              );
            })}
          </Collapse>
        )}
        {socialSecretary !== 'easy-pay' && (
          <Button style={{ marginTop: 25 }} type="primary" onClick={onAddAddress}>
            <i className="icon-plus" /> {t('general.address.new-address')}
          </Button>
        )}
      </div>
    </div>
  );
};

export default styled(Addresses)`
  .title-wrapper {
    display: flex;
    align-items: center;
    gap: 5px;
    margin: 10px 0 20px 0; 
    
    i {
      color: ${colors.orange};
    }
    
    h4 {
      margin: 0 !important;
    }
  }
`;

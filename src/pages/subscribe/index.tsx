import { withQuote } from '@/hoc/withQuote';
import { useWindowSize } from '@/hooks/use-window-size';
import colors from '@/styles/colors';
import { IAddress } from '@/types/address.model';
import { formatPhoneE164, handleError } from '@/utils';
import { Button, Form, Input, InputNumber, message, Select } from 'antd';
import translatedCountries from 'i18n-iso-countries';
import en from 'i18n-iso-countries/langs/en.json';
import es from 'i18n-iso-countries/langs/es.json';
import fr from 'i18n-iso-countries/langs/fr.json';
import nl from 'i18n-iso-countries/langs/nl.json';
import moment from 'moment';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import PhoneInput from 'react-phone-input-2';
import { useParams } from 'react-router-dom';
import PlaceAutocomplete from '../app/components/PlaceAutocomplete';
import { useCreateSubscription, useSubscription } from './hooks';

translatedCountries.registerLocale(en);
translatedCountries.registerLocale(fr);
translatedCountries.registerLocale(nl);
translatedCountries.registerLocale(es);

type SubscribePageProps = {
  quote?: {
    quote: string;
    author: string;
  };
}

const SubscribePage: React.FC<SubscribePageProps> = ({ quote }) => {
  const [form] = Form.useForm();
  const { id: publicUrl } = useParams();
  const { t } = useTranslation(undefined, { useSuspense: false });
  const [backgroundImageLink, setBackgroundImageLink] = useState<string>('');
  const { windowSize } = useWindowSize();
  const [success, setSuccess] = useState<boolean>(false);
  const [alreadyRegistered, setAlreadyRegistered] = useState<boolean>(false);
  const [invalidLink, setInvalidLink] = useState<boolean>(false);
  const [registrationClosed, setRegistrationClosed] = useState<boolean>(false);

  const { config, error } = useSubscription(publicUrl);

  useEffect(() => {
    if (!error) return;
    const status = (error as any)?.status;
    if (status === 404) {
      setInvalidLink(true);
    } else if (status === 403) {
      setRegistrationClosed(true);
    } else if (status === 429) {
      message.error(t('subscription.too-many-attempts'));
    } else {
      message.error(t('GLOBAL.GENERAL_ERROR'));
    }
  }, [error, t]);

  const { createSubscription, isSaving } = useCreateSubscription(
    () => setSuccess(true),
    (error) => {
      const status = error?.status;
      const errors = error?.response?.errors;
      if (status === 422) {
        if (errors?.['fields.email']) {
          setAlreadyRegistered(true);
        } else if (errors) {
          form.setFields(
            Object.entries(errors).map(([key, msgs]) => ({
              name: key.split('.'),
              errors: msgs as string[],
            })),
          );
        } else {
          setAlreadyRegistered(true);
        }
      } else if (status === 429) {
        message.error(t('subscription.too-many-attempts'));
      } else if (status === 403) {
        setRegistrationClosed(true);
      } else {
        handleError(error);
      }
    },
  );

  const fields = config?.fields?.filter((field: any) => field.display).sort((a, b) => a.position! - b.position!) || [];

  const countries = useMemo<[string, string][]>(() => {
    const names = translatedCountries.getNames(config?.lang?.split('_')[0] || 'en');
    return Object.entries(names).sort((a, b) => (a[1].toLowerCase() < b[1].toLowerCase() ? -1 : 1));
  }, [config?.lang]);

  const description = config?.content ? config.content.replace(/<br\s*\/?>/gi, ' ') : '';

  useEffect(() => {
    const random = Math.floor(Math.random() * 2 + 1);
    setBackgroundImageLink(`${process.env.PUBLIC_URL}/img/image-login-${random}.jpg`);
  }, []);

  const onFinish = (values: any) => {
    createSubscription({
      departmentId: config?.id ? Number(config.id) : undefined,
      fields: {
        ...values.fields,
        birthdate: moment({ ...values.birthdate, month: values.birthdate.month - 1 }).format('YYYY-MM-DD'),
        niss: values.fields.niss ? String(values.fields.niss) : undefined,
        phone: formatPhoneE164(String(values.fields.phone || '')) || undefined,
      },
    });
  };

  const onAddressChange = (address: IAddress) => {
    if (address) {
      // Only map the parsed street (+ number) to the address field. Spreading the whole
      // IAddress used to push the full formatted address (street, zip, city, country) into
      // `address`, which the backend stores in profile_addresses.line_1 (BUG-4526), making it
      // redundant with the dedicated zip/city/country fields. Mirror the profile page mapping.
      form.setFieldsValue({
        fields: {
          address: [address.street, address.streetNumber].filter(Boolean).join(' '),
          zip: address.zip,
          city: address.city,
          country: address.country,
        },
      });
    }
  };

  const onShyfterStaff = () => {
    window.open('https://onelink.to/yjkpcj', '_blank');
  };

  const content = (
    <div
      className="right"
      style={{
        display: 'flex',
        flexDirection: windowSize.innerWidth <= 900 ? 'column' : 'unset',
        justifyContent: 'center',
        padding: 25,
        alignItems: windowSize.innerWidth <= 900 ? 'inherit' : 'unset',
      }}
    >
      {success ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 15 }}>
          <i className="icon-ok-circled" style={{ fontSize: 40, color: colors.green }} />
          <h2 style={{ fontWeight: 'bold', fontSize: 32 }}>{t('SUBSCRIBE.MODAL_SUBSCRIPTION_SENT.TITLE')}</h2>
          <p style={{ fontSize: 16 }}>{t('SUBSCRIBE.MODAL_SUBSCRIPTION_SENT.CONTENT')}</p>
        </div>
      ) : alreadyRegistered ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 15 }}>
          <i className="icon-info-circled" style={{ fontSize: 40, color: colors.orange }} />
          <h2 style={{ fontWeight: 'bold', fontSize: 32 }}>{t('SUBSCRIBE.ALREADY_REGISTERED_TITLE')}</h2>
          <p style={{ fontSize: 16, textAlign: 'center' }}>{t('SUBSCRIBE.ALREADY_REGISTERED_MESSAGE')}</p>
          <Button type="primary" size="large" onClick={onShyfterStaff}>
            Shyfter Staff
          </Button>
        </div>
      ) : invalidLink ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 15 }}>
          <i className="icon-cancel" style={{ fontSize: 40, color: colors.red }} />
          <h2 style={{ fontWeight: 'bold', fontSize: 32 }}>{t('subscription.invalid-link.title')}</h2>
          <p style={{ fontSize: 16, textAlign: 'center' }}>{t('subscription.invalid-link.message')}</p>
        </div>
      ) : registrationClosed ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 15 }}>
          <i className="icon-info-circled" style={{ fontSize: 40, color: colors.orange }} />
          <h2 style={{ fontWeight: 'bold', fontSize: 32 }}>{t('subscription.registration-closed.title')}</h2>
          <p style={{ fontSize: 16, textAlign: 'center' }}>{t('subscription.registration-closed.message')}</p>
        </div>
      ) : (
        <Form form={form} size="large" layout="vertical" onFinish={onFinish}>
          <h1 dangerouslySetInnerHTML={{ __html: config?.title || '' }}></h1>
          <h2 dangerouslySetInnerHTML={{ __html: config?.subtitle || '' }}></h2>
          <p dangerouslySetInnerHTML={{ __html: description }}></p>
          <div className="fields">
            {config &&
              fields &&
              fields?.map((field) => {
                const { name, id, mandatory, sections } = field;
                const fieldName = sections === 'custom_fields' ? ['fields', 'custom_fields', id!] : ['fields', id!];

                if (config.meta?.[id!]) {
                  return (
                    <Form.Item key={id} name={fieldName} label={name} rules={[{ required: mandatory }]}>
                      <Select placeholder={name}>
                        {config.meta?.[id!].map((option) => (
                          <Select.Option value={option.id!} key={option.id}>
                            {option.name}
                          </Select.Option>
                        ))}
                      </Select>
                    </Form.Item>
                  );
                } else if (id === 'country' || id === 'nationality_country_code') {
                  return (
                    <Form.Item key={id} name={['fields', id!]} label={name} rules={[{ required: mandatory }]}>
                      <Select
                        showSearch
                        placeholder={t('GLOBAL.COUNTRY')}
                        filterOption={(input, option) => {
                          const label = option!.label! as string;
                          return label.toLowerCase().indexOf(input.toLowerCase()) >= 0;
                        }}
                        allowClear
                      >
                        {countries?.map((key) => {
                          return (
                            <Select.Option value={key[0]} key={key[0]} label={key[1]}>
                              <div className="demo-option-label-item">{key[1]}</div>
                            </Select.Option>
                          );
                        })}
                      </Select>
                    </Form.Item>
                  );
                } else if (id == 'birthdate') {
                  return (
                    <Form.Item key={id} name={['fields', id!]} label={name} rules={[{ required: mandatory }]}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <Form.Item
                          name={['birthdate', 'day']}
                          rules={[{ required: mandatory }]}
                          style={{ flex: 1, marginBottom: 0 }}
                        >
                          <InputNumber
                            placeholder={t('GLOBAL.DAY')}
                            style={{ width: '100%' }}
                            inputMode="numeric"
                            min={1}
                            max={31}
                            maxLength={2}
                          />
                        </Form.Item>
                        <span>/</span>
                        <Form.Item
                          name={['birthdate', 'month']}
                          rules={[{ required: mandatory }]}
                          style={{ flex: 1, marginBottom: 0 }}
                        >
                          <InputNumber
                            placeholder={t('GLOBAL.MONTH')}
                            style={{ width: '100%' }}
                            inputMode="numeric"
                            min={1}
                            max={12}
                            maxLength={2}
                          />
                        </Form.Item>
                        <span>/</span>
                        <Form.Item
                          name={['birthdate', 'year']}
                          rules={[{ required: mandatory }]}
                          style={{ flex: 1, marginBottom: 0 }}
                        >
                          <InputNumber
                            placeholder={t('GLOBAL.YEAR')}
                            minLength={4}
                            maxLength={4}
                            style={{ width: '100%' }}
                            inputMode="numeric"
                          />
                        </Form.Item>
                      </div>
                    </Form.Item>
                  );
                } else if (id == 'phone') {
                  return (
                    <Form.Item key={id} name={['fields', id!]} label={name} rules={[{ required: mandatory }]}>
                      <PhoneInput
                        containerClass="ant-form-item-control-input-content"
                        inputClass="ant-input"
                        inputStyle={{ width: '100%', background: '#f7f8fb' }}
                      />
                    </Form.Item>
                  );
                } else if (id == 'address') {
                  return (
                    <Form.Item key={id} name={['fields', id!]} label={name} rules={[{ required: mandatory }]}>
                      <PlaceAutocomplete onAddressChange={onAddressChange} />
                    </Form.Item>
                  );
                } else {
                  return (
                    <Form.Item key={id} name={fieldName} label={name} rules={[{ required: mandatory }]}>
                      <Input placeholder={name} />
                    </Form.Item>
                  );
                }
              })}
          </div>
          <Form.Item>
            <Button
              loading={isSaving}
              size="large"
              type="primary"
              htmlType="submit"
              className="login-form-button"
              block={windowSize.innerWidth <= 900}
            >
              {t('GLOBAL.SIGN_UP')}
            </Button>
          </Form.Item>
          <span className="accept_terms">{t('FORMS.ACCEPT_TERMS')}</span>
          <span className="generatedBy" style={{ paddingBottom: 30 }}>
            {t('SUBSCRIBE.GENERATE_BY_SHYFTER')}
          </span>
        </Form>
      )}
    </div>
  );

  return (
    <>
      {windowSize.innerWidth > 900 ? (
        <div className="dual-page">
          <div className="left" style={{ backgroundImage: `url("${backgroundImageLink}")` }}>
            {!!config?.picturePath && <img src={config?.picturePath} />}
            <h2>{quote?.quote}</h2>
            <i>{quote?.author}</i>
          </div>
          {content}
        </div>
      ) : (
        <>{content}</>
      )}
    </>
  );
};

const SubscribePageWithQuotes: React.FC = () => {
  const Component = withQuote(SubscribePage);
  return <Component />;
};

export default SubscribePageWithQuotes;

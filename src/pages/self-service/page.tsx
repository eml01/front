import React, { useEffect, useState } from 'react';
import moment from 'moment';
import { Form, Spin } from 'antd';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import styled from 'styled-components';
import colors from '@/styles/colors';
import { handleError } from '@/utils';
import CompletedCard from './components/CompletedCard';
import InvalidLinkCard from './components/InvalidLinkCard';
import PageHeader from './components/PageHeader';
import RegistrationForm from './components/RegistrationForm';
import { useSelfServiceForm, useSubmitSelfServiceForm } from './hooks';
import { SelfServiceFormValues } from './types';
import { buildSelfServicePayload } from './utils';

const FIELD_ID_TO_FORM_NAME: { [id: string]: keyof SelfServiceFormValues } = {
  email: 'email',
  first_name: 'firstName',
  firstName: 'firstName',
  last_name: 'lastName',
  lastName: 'lastName',
  phone: 'phone',
  national_number: 'nationalNumber',
  nationalNumber: 'nationalNumber',
  iban: 'iban',
  birth_country: 'birthCountry',
  birthCountry: 'birthCountry',
  birth_place: 'birthPlace',
  birthPlace: 'birthPlace',
  birth_date: 'birthDate',
  birthDate: 'birthDate',
  gender: 'gender',
  nationality: 'nationality',
};

type Props = {
  className?: string;
};

const SelfServicePage: React.FC<Props> = ({ className }) => {
  const [form] = Form.useForm();
  const { hash } = useParams<any>();
  const { i18n } = useTranslation(undefined, { useSuspense: false });
  const [showCompleted, setShowCompleted] = useState<boolean>(false);

  const { config, loading, error } = useSelfServiceForm(hash);

  useEffect(() => {
    if (!config) {
      return;
    }
    if (config.department.language && config.department.language !== i18n.language) {
      i18n.changeLanguage(config.department.language);
    }
    const values: SelfServiceFormValues = {};
    config.fields.forEach((field) => {
      const name = FIELD_ID_TO_FORM_NAME[field.id];
      if (!name || !field.value) {
        return;
      }
      if (name === 'birthDate') {
        values.birthDate = moment(field.value);
      } else {
        values[name] = field.value;
      }
    });
    form.setFieldsValue(values);
  }, [config]);

  const onSubmitError = (err: any) => {
    if (err?.status === 422 && err.response?.errors) {
      form.setFields(
        Object.keys(err.response.errors).map((key) => ({
          name: key,
          errors: err.response.errors[key],
        })),
      );
    } else if (err?.status === 403) {
      setShowCompleted(true);
    } else {
      handleError(err);
    }
  };

  const { submitForm, isSaving } = useSubmitSelfServiceForm(hash, () => setShowCompleted(true), onSubmitError);

  const onValuesChange = (changed: any) => {
    if ('nationalNumber' in changed && form.getFieldValue('birthDate')) {
      form.validateFields(['birthDate']).catch(() => undefined);
    }
  };

  const onFinish = (values: SelfServiceFormValues) => {
    submitForm(buildSelfServicePayload(values));
  };

  const errorStatus = (error as any)?.status;

  return (
    <div className={className}>
      <PageHeader department={config?.department} />
      <div className="content">
        {loading ? (
          <div className="loading">
            <Spin size="large" />
          </div>
        ) : showCompleted || errorStatus === 403 ? (
          <CompletedCard />
        ) : errorStatus ? (
          <InvalidLinkCard />
        ) : (
          <RegistrationForm
            form={form}
            config={config}
            isSaving={isSaving}
            onFinish={onFinish}
            onValuesChange={onValuesChange}
          />
        )}
      </div>
    </div>
  );
};

export default styled(SelfServicePage)`
  min-height: 100vh;
  background-color: #eef0f4;

  .page-header {
    background-color: #003e45;
    padding: 25px 16px 35px;

    .header-content {
      max-width: 640px;
      margin: 0 auto;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 15px;
      flex-wrap: wrap;

      .brand {
        color: #22ef84;
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 2px;
      }

      h1 {
        color: #fff;
        font-size: 26px;
        font-weight: 700;
        line-height: 1.25;
        margin: 2px 0 4px;
      }

      .subtitle {
        color: rgba(255, 255, 255, 0.75);
        font-size: 13px;
        margin: 0;

        strong {
          color: #fff;
        }
      }

      .header-right {
        display: flex;
        align-items: center;
        gap: 12px;

        img {
          width: 48px;
          height: 48px;
          object-fit: cover;
          border-radius: 50%;
          border: 2px solid rgba(255, 255, 255, 0.25);
        }

        .languages {
          display: flex;
          background-color: rgba(255, 255, 255, 0.08);
          border-radius: 8px;
          padding: 3px;

          button {
            border: none;
            background: none;
            color: rgba(255, 255, 255, 0.75);
            font-size: 12px;
            font-weight: 600;
            padding: 4px 10px;
            border-radius: 6px;
            cursor: pointer;

            &.active {
              background-color: #22ef84;
              color: #003e45;
            }
          }
        }
      }
    }
  }

  .content {
    max-width: 640px;
    margin: -15px auto 0;
    padding: 0 16px 50px;
    position: relative;
  }

  .loading {
    display: flex;
    justify-content: center;
    padding: 80px 0;
  }

  .card {
    background-color: #fff;
    border-radius: 12px;
    box-shadow: 0 1px 3px rgba(16, 24, 40, 0.08);
    padding: 25px;
    margin-bottom: 15px;
  }

  .section-title {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 1.5px;
    text-transform: uppercase;
    color: #8a94a6;
    margin-bottom: 20px;
  }

  .ant-form-item-label {
    padding-bottom: 0 !important;

    > label {
      font-size: 12px;
      color: #667085;
    }
  }

  .ant-input {
    border-radius: 8px;
    background-color: #fff;
  }

  .ant-select:not(.ant-select-customize-input) .ant-select-selector {
    border-radius: 8px;
    background-color: #fff;
  }

  .ant-picker {
    border-radius: 8px;
    background-color: #fff;
  }

  .submit {
    margin-top: 25px;
    margin-bottom: 15px;

    .ant-btn-primary {
      background: #22ef84;
      border: none;
      color: #003e45;
      font-weight: 600;
      height: 48px;
      border-radius: 10px;

      &:hover,
      &:focus {
        background: #12e276;
        color: #003e45;
      }
    }
  }

  .completed {
    text-align: center;
    padding: 40px;

    h1 {
      font-size: 26px;
      line-height: 1.3;
      margin-bottom: 25px;
    }

    p {
      font-size: 15px;
      white-space: pre-line;
      text-align: left;
    }

    img {
      width: 220px;
      height: 220px;
      margin-top: 10px;
    }
  }

  .accept-terms,
  .generated-by {
    display: block;
    text-align: center;
    font-size: 10px;
    line-height: 1.4;
    color: ${colors.grey};
  }

  .generated-by {
    margin-top: 2px;
  }
`;

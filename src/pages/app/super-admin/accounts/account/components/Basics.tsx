import { IFeature } from '@/types/features.model';
import { handleError } from '@/utils';
import { Checkbox, Form, FormInstance, Select } from 'antd';
import axios from 'axios';
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import styled from 'styled-components';

const { Option } = Select;

interface Props {
  className?: string;
  currentSettings: any;
  form: FormInstance<any>;
}

const Basics: React.FC<Props> = ({ className, currentSettings, form }) => {
  const { accountId, departmentId } = useParams() as any;
  const disabled = departmentId === 'new';
  const [loadingFeatures, setLoadingFeatures] = useState<boolean>(false);
  const [features, setFeatures] = useState<IFeature[]>([]);

  useEffect(() => {
    getFeatures();
  }, [departmentId]);

  const getFeatures = () => {
    setLoadingFeatures(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/get-features`, {
        params: {
          departmentId,
          accountId,
          full: true,
        },
      })
      .then(({ data }) => {
        setFeatures(features);
      })
      .catch((err) => {
        console.log(err);
        handleError(err);
      })
      .finally(() => {
        setLoadingFeatures(false);
      });
  };

  useEffect(() => {
    features.forEach((feature) => {
      form.setFieldsValue({
        features: {
          [feature.code]: feature.installed,
        },
      });
    });
  }, [features]);

  const featuresByCategory = features.reduce((acc: { [key: string]: IFeature[] }, feature) => {
    const { category } = feature;
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(feature);
    return acc;
  }, {});

  return (
    <div className={`${className} card-shadow`}>
      {Object.entries(featuresByCategory).map(([category, features]) => (
        <div>
          <h3>{category.toUpperCase()}</h3>
          <div key={category} className="features">
            {features.map((feature) => (
              <Form.Item
                name={['features', feature.code]}
                valuePropName="checked"
                className="one-line feature"
                style={{ margin: 0 }}
              >
                <Checkbox>{feature.code}</Checkbox>
              </Form.Item>
            ))}
          </div>
        </div>
      ))}
      <div>
        <Form.Item
          name={['department', 'enableSms']}
          valuePropName="checked"
          className={'one-line'}
          style={{ margin: 0 }}
        >
          <Checkbox>{`Autoriser l’envoi de SMS`}</Checkbox>
        </Form.Item>
        <Form.Item
          name={['department', 'dimonaFreeClockingRegistration']}
          valuePropName="checked"
          className={'one-line'}
          style={{ margin: 0 }}
        >
          <Checkbox>{`Dimona au pointage (shift libre)`}</Checkbox>
        </Form.Item>
        <Form.Item
          name={['department', 'enableBalanceAvenant']}
          valuePropName="checked"
          className={'one-line'}
          style={{ margin: 0 }}
        >
          <Checkbox>{`Autoriser le tab “Avenants” dans compteurs`}</Checkbox>
        </Form.Item>
      </div>
      <Form.Item label="Convention collective" name={['department', 'constraintId']}>
        <Select
          disabled={disabled}
          allowClear
          showSearch
          style={{ width: '100%' }}
          placeholder="Choisir une convention collective"
          filterOption={(input, option) => option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
        >
          {currentSettings?.constraints?.map((constraint: any) => {
            const { id, name } = constraint;
            return (
              <Option key={`constraint_${id}`} value={id}>
                {name}
              </Option>
            );
          })}
        </Select>
      </Form.Item>
    </div>
  );
};

export default styled(Basics)`
  display: flex;
  flex-direction: column;
  gap: 20px;

  .features {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
  }
`;

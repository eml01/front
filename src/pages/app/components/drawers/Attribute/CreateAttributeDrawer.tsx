import React, { FC, useContext, useEffect, useState } from 'react';
import axios from 'axios';
import styled from 'styled-components';
import AppContext from '@/pages/app/context';
import ToolFields from '@/pages/app/components/ToolFields';
import PlaceAutocomplete from '@/pages/app/components/PlaceAutocomplete';
import CustomColorPicker from '@/pages/app/components/CustomColorPicker';
import { useTranslation } from 'react-i18next';
import { IAddress } from '@/types/address.model';
import { IResource } from '@/types/resource.model';
import { Button, Divider, Drawer, Form, Input, notification, Select } from 'antd';

type CreateAttributeDrawerProps = {
  className?: string;
  visible: boolean;
  defaultName: string;
  onClose: (attributeId?: string) => void;
};

const CreateAttributeDrawer: FC<CreateAttributeDrawerProps> = ({ className, defaultName, visible, onClose }) => {
  const [form] = Form.useForm();
  const { t } = useTranslation();
  const [isSaving, setIsSaving] = useState(false);
  const [address, setAddress] = useState<IAddress | null>(null);
  const [selectedResource, setSelectedResource] = useState<IResource | null>(null);
  const {
    state: { resources, activeDepartmentId },
    dispatch: appContextDispatch,
  } = useContext(AppContext);

  useEffect(() => {
    form.setFieldsValue({
      name: defaultName,
    });
  }, [defaultName]);

  const onCloseDrawer = (attributeId?: string) => {
    onClose(attributeId);
    form.resetFields();
  };

  const onAddressChange = (address: IAddress) => {
    form.setFieldsValue({
      ...address,
      address: address.fullAddress,
    });
    setAddress(address);
  };

  const onFinish = async (values: any) => {
    setIsSaving(true);
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/resources/${selectedResource!.id!}`,
        {
          ...values,
          ...address,
        },
        {
          params: {
            departmentId: activeDepartmentId,
          },
        },
      )
      .then((response) => {
        const updatedResource = {
          ...selectedResource,
          attributes: [...(selectedResource?.attributes || []), response.data.resource.attributes[0]],
        };
        appContextDispatch({
          type: 'UPDATE_RESOURCE',
          payload: updatedResource,
        });

        onCloseDrawer(response.data.resource.attributes[0].id);
      })
      .catch((error) => {
        notification.open({
          message: t('GLOBAL.AN_ERROR_OCCURRED'),
          description: t('ATTRIBUTES.ADD_ATTRIBUTE_ERROR'),
          type: 'error',
        });
      });
    setIsSaving(false);
  };

  return (
    <Drawer
      title={t('ATTRIBUTES.ADD_ATTRIBUTE')}
      visible={visible}
      destroyOnClose={true}
      onClose={() => onCloseDrawer()}
      className={className}
    >
      <Form form={form} onFinish={onFinish}>
        <Form.Item name={'category'} label={t('GLOBAL.CATEGORY')} rules={[{ required: true }]}>
          <Select
            placeholder={t('ATTRIBUTES.CATEGORY_SELECT_PLACEHOLDER')}
            onChange={(value) => {
              const resource = resources.find((r) => r.id === value);
              setSelectedResource(resource!);
              form.validateFields(['name', 'category']);
            }}
          >
            {resources.map((resource: IResource) => (
              <Select.Option key={`category_${resource.id!}`} value={resource.id!}>
                {resource.name}
              </Select.Option>
            ))}
          </Select>
        </Form.Item>
        <Form.Item
          name="name"
          label={t('GLOBAL.NAME')}
          rules={[
            { required: true },
            ({ getFieldValue }) => ({
              validator(_, value) {
                const categoryId = getFieldValue('category');
                const category = resources.find(r => r.id === categoryId);

                if(!category) {
                  return Promise.resolve();
                }

                if(category.attributes?.some(a => a.name?.toLowerCase() === value.trim().toLowerCase())) {
                  return Promise.reject(new Error(t('ATTRIBUTES.ATTRIBUTE_ERROR_DUPLICATE_NAME')));
                }

                return Promise.resolve();
              },
            }),
          ]}
        >
          <Input placeholder={t('GLOBAL.NAME')} />
        </Form.Item>
        <Form.Item
          label={t('GLOBAL.COLOR')}
          shouldUpdate={(prevValues, curValues) => prevValues.background !== curValues.background}
        >
          {() => {
            const background = form.getFieldValue('background');
            return (
              <React.Fragment>
                <Form.Item name="background" style={{ display: 'none' }}>
                  <Input hidden id="skill-background" />
                </Form.Item>
                <CustomColorPicker form={form} color={background} property="background" />
              </React.Fragment>
            );
          }}
        </Form.Item>
        {selectedResource?.resourceType === 'PLACE' && (
          <Form.Item label={t('GLOBAL.ADDRESS')} name="address" rules={[{ required: true }]}>
            <PlaceAutocomplete onAddressChange={onAddressChange} size="large" />
          </Form.Item>
        )}
        {selectedResource?.resourceType === 'TOOL' && <ToolFields form={form} />}
        <Divider />
        {selectedResource?.fields
          ?.filter((field) => !field.locked)
          .map((field) => (
            <Form.Item
              key={`field_${field.id}`}
              name={field.name}
              label={field.label}
              rules={[{ required: field.mandatory }]}
            >
              <Input placeholder={field.label} />
            </Form.Item>
          ))}
        <div className="actions-container">
          <div className="actions">
            <Button type="primary" danger onClick={() => onCloseDrawer()}>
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

const CreateAttributeDrawerStyled = styled(CreateAttributeDrawer)`
  .ant-form-item {
    margin-bottom: 10px;
  }
  
  .ant-form-item-label {
    width: 100%;
    
    label {
      width: 100%;
    }
  }
`;

export default CreateAttributeDrawerStyled;

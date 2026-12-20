import React, { FC, useEffect, useState } from 'react';
import moment from 'moment/moment';
import styled from 'styled-components';
import { handleError } from '@/utils';
import { useTranslation } from 'react-i18next';
import { FormInstance } from 'antd/es/form/Form';
import { CaretRightOutlined } from '@ant-design/icons';
import { V4EasyPayChildren, V4GetProfileResponse } from '../types/profile.types';
import { Button, Col, Collapse, DatePicker, Form, Input, message, Modal, Row, Select } from 'antd';
import { useCreateEasyPayChild, useDeleteEasyPayChild, useUpdateEasyPayChild } from '../hooks';
import ValidationMessages from '@/pages/app/components/ValidationMessages';

type EasyPayChildrenProps = {
  form: FormInstance<any>;
  profile: V4GetProfileResponse;
  userRecordId: string;
  className?: string;
};

const EasyPayChildren: FC<EasyPayChildrenProps> = ({ profile, form, userRecordId, className }) => {
  const { t } = useTranslation();
  const { createEasyPayChild, isLoading: createLoading } = useCreateEasyPayChild(
    userRecordId,
    (child) => {
      message.success(t('users.profile.children.child-created'));
      setActiveKey([child.id]);
    },
    (error, childId) => applyErrorsToForm(error, childId),
  );
  const { updateEasyPayChild, isLoading: updateLoading } = useUpdateEasyPayChild(
    userRecordId,
    () => {
      message.success(t('users.profile.children.child-updated'));
    },
    (error, childId) => applyErrorsToForm(error, childId),
  );
  const { deleteEasyPayChild, isLoading: deleteLoading } = useDeleteEasyPayChild(
    userRecordId,
    () => {
      message.success(t('users.profile.children.child-deleted'));
    },
    (error, deletePayload) => {
      if (error?.status === 422) {
        Modal.confirm({
          className: 'modal-danger',
          icon: null,
          title: t('GLOBAL.WARNING'),
          content: error?.response?.message,
          cancelText: t('GLOBAL.CANCEL'),
          okText: t('GLOBAL.OK'),
          onOk: () => deleteEasyPayChild({ ...deletePayload, force: true }),
        });
      }
    },
  );

  const [activeKey, setActiveKey] = useState<string[]>([]);
  const [allChildren, setAllChildren] = useState<V4EasyPayChildren[]>([]);
  const childrenWatch = Form.useWatch('children', form);

  useEffect(() => {
    if (!profile) {
      return;
    }
    setAllChildren(profile.data.children);
  }, [profile, form]);

  const onAddChild = () => {
    const newChild = {
      id: `new-${Date.now()}`,
      name: '',
      type: '',
      birthDate: null,
    };

    setAllChildren((prev) => [...prev, newChild] as any);

    form.setFieldsValue({
      children: [
        ...allChildren.map((child) => ({
          ...child,
          birthDate: moment(child.birthDate),
        })),
        newChild,
      ],
    });

    setActiveKey([newChild.id]);
  };

  const onSaveChild = async (childId: string, index: number) => {
    const children = form.getFieldValue('children');
    const child = children.find((child: any) => child.id == childId);
    if (!child) {
      return;
    }

    createEasyPayChild({
      ...child,
      birthDate: child.birthDate ? moment(child.birthDate).format('YYYY-MM-DD') : undefined,
    });
    resetFormAfterSuccessfulSubmit(childId, index);
  };

  const onEditChild = async (childId: string, index: number) => {
    const children = form.getFieldValue('children');
    const child = children.find((child: any) => child.id == childId);
    if (!child) {
      return;
    }

    updateEasyPayChild({
      ...child,
      birthDate: child.birthDate ? moment(child.birthDate).format('YYYY-MM-DD') : undefined,
    });
    resetFormAfterSuccessfulSubmit(childId, index);
  };

  const onDeleteChild = async (e: React.MouseEvent<HTMLElement, MouseEvent>, childId: string) => {
    e.preventDefault();
    e.stopPropagation();

    if (childId.toString().startsWith('new-')) {
      setAllChildren((prev) => prev.filter((c) => c.id !== childId));
      return;
    }

    try {
      deleteEasyPayChild({ childId });
    } catch (error) {
      handleError(error);
    }
  };

  const applyErrorsToForm = (error: any, childId: string) => {
    if (error.status === 403) {
      message.error(t('general.not-allowed'));
    }
    let index = 0;
    const children = form.getFieldValue('children');
    const child = children.find((child: any, i: number) => {
      if (child.id == childId) {
        index = i;
        return true;
      }

      return false;
    });

    if (!child) {
      return;
    }

    form.setFields(
      Object.keys(child).map((key) => ({
        name: ['children', index, key],
        errors: error.response?.errors?.[key] ? [error.response.errors[key]] : undefined,
      })),
    );
  };

  const resetFormAfterSuccessfulSubmit = (childId: string, index: number) => {
    const children = form.getFieldValue('children');
    const child = children.find((child: any) => child.id == childId);
    if (!child) {
      return;
    }

    form.setFields(
      Object.keys(child).map((key) => ({
        name: ['children', index, key],
        value: child[key],
        errors: undefined,
      })),
    );
  };

  return (
    <div className={className}>
      <span className={'title-wrapper'}>
        <h4>{t('general.family-situation.children')}</h4>
      </span>
      <div>
        {allChildren.length > 0 && (
          <Collapse
            accordion
            activeKey={activeKey}
            expandIcon={({ isActive }) => <CaretRightOutlined rotate={isActive ? 90 : 0} />}
            onChange={(key) => setActiveKey(key as string[])}
          >
            {allChildren.map((child, index) => {
              const newChild = child.id.toString().startsWith('new-');
              const childWatch = childrenWatch?.[index];
              const childName = childWatch?.name || (child && child.name ? child.name : '');

              return (
                <Collapse.Panel
                  key={child.id}
                  id={child.id}
                  header={childName}
                  className="site-collapse-custom-panel"
                  extra={
                    <Button type="primary" danger onClick={(e) => onDeleteChild(e, child.id)} disabled={deleteLoading}>
                      <i className="icon-trash-empty" />
                    </Button>
                  }
                >
                  <Form.Item name={['children', index, 'id']} hidden initialValue={child.id} />
                  <Row gutter={[20, 0]}>
                    <Col lg={12} style={{ width: '100%' }}>
                      <Form.Item label={t('GLOBAL.NAME')} name={['children', index, 'name']}>
                        <Input size="large" style={{ width: '100%' }} />
                      </Form.Item>
                    </Col>
                    <Col lg={12} style={{ width: '100%' }}>
                      <Form.Item label={t('GLOBAL.BIRTH_DATE')} name={['children', index, 'birthDate']}>
                        <DatePicker size="large" style={{ width: '100%' }} />
                      </Form.Item>
                    </Col>
                    <Col lg={12} style={{ width: '100%' }}>
                      <Form.Item label={t('GLOBAL.TYPE')} name={['children', index, 'type']}>
                        <Select size="large" style={{ width: '100%' }}>
                          {profile.meta.childTypes?.map((t) => (
                            <Select.Option key={t.id} value={t.id}>
                              {t.label}
                            </Select.Option>
                          ))}
                        </Select>
                      </Form.Item>
                    </Col>
                  </Row>
                  <Button
                    type="primary"
                    loading={createLoading || updateLoading}
                    onClick={() => (newChild ? onSaveChild(child.id, index) : onEditChild(child.id, index))}
                  >
                    {newChild ? t('general.save') : t('general.save-changes')}
                  </Button>
                </Collapse.Panel>
              );
            })}
          </Collapse>
        )}
        <Button style={{ marginTop: 25 }} type="primary" onClick={onAddChild}>
          <i className="icon-plus" /> {t('general.easy-pay.new-children')}
        </Button>
      </div>
    </div>
  );
};

export default styled(EasyPayChildren)`
  .title-wrapper {
    display: flex;
    align-items: center;
    gap: 5px;
    margin: 10px 0 20px 0;

    h4 {
      margin: 0 !important;
    }
  }

  .ant-collapse-header {
    align-items: center !important;
  }
`;

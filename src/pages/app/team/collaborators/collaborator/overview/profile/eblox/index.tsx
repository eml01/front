import colors from '@/styles/colors';
import { IUser } from '@/types/user.model';
import { handleError } from '@/utils';
import { Button, Col, DatePicker, Form, Input, InputNumber, message, Row, Select, Spin, Switch } from 'antd';
import _ from 'lodash';
import moment, { Moment } from 'moment';
import React, { FC, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import { useProfileEblox, useUpdateProfileEblox } from '../hooks';
import { V4ProfileEbloxUpdatePayload } from '../types/profile.types';
import MissingRequirements from './missing-requirements';

type EbloxProps = {
  user: IUser;
  canOpenHr: boolean;
  canOpenSettings: boolean;
  onOpenSubTab: (tab: string) => void;
  className?: string;
};

type EbloxFormValues = {
  seniorityDate: Moment;
  branchNumber?: string;
  parttime: boolean;
  commuteKmPrivate?: number | null;
  commuteKmPublic?: number | null;
  function?: string;
  educationLevel?: string;
};

const EDUCATION_LEVELS = ['1', '2', '3', '4'];

const Eblox: FC<EbloxProps> = ({ user, canOpenHr, canOpenSettings, onOpenSubTab, className }) => {
  const { t } = useTranslation();
  const history = useHistory();
  const [form] = Form.useForm<EbloxFormValues>();
  const [formHasChanged, setFormHasChanged] = useState(false);

  const { eblox, loadingEblox } = useProfileEblox(user.recordId!);
  const { updateProfileEblox, isLoading: saving } = useUpdateProfileEblox(user.recordId!);

  useEffect(() => {
    onReset();
  }, [eblox]);

  const onReset = () => {
    if (!eblox) {
      return;
    }

    form.resetFields();
    form.setFieldsValue({
      seniorityDate: moment(eblox.seniorityDate, 'YYYY-MM-DD'),
      branchNumber: eblox.branchNumber ?? undefined,
      parttime: eblox.parttime,
      commuteKmPrivate: eblox.commuteKmPrivate ?? undefined,
      commuteKmPublic: eblox.commuteKmPublic ?? undefined,
      function: eblox.function ?? undefined,
      educationLevel: eblox.educationLevel ?? undefined,
    });
    setFormHasChanged(false);
  };

  const onFinish = (values: EbloxFormValues) => {
    if (!eblox) {
      return;
    }

    const changes = _.pickBy<V4ProfileEbloxUpdatePayload>(
      {
        seniorityDate: values.seniorityDate.format('YYYY-MM-DD'),
        branchNumber: values.branchNumber ?? null,
        parttime: values.parttime,
        commuteKmPrivate: values.commuteKmPrivate ?? null,
        commuteKmPublic: values.commuteKmPublic ?? null,
        function: values.function?.trim() || null,
        educationLevel: values.educationLevel ?? null,
      },
      (value, key) => value !== eblox[key as keyof V4ProfileEbloxUpdatePayload],
    );

    if (_.isEmpty(changes)) {
      onReset();
      return;
    }

    updateProfileEblox(changes, {
      onSuccess: () => {
        message.success(t('users.profile.eblox.saved'));
      },
      onError: (error: any) => {
        const fieldNames = Object.keys(form.getFieldsValue());
        const fieldErrors = Object.entries<string[]>(error?.response?.errors ?? {}).filter(([name]) =>
          fieldNames.includes(name),
        );

        if (error?.status === 422 && fieldErrors.length) {
          form.setFields(fieldErrors.map(([name, errors]) => ({ name, errors })));
        } else {
          handleError(error);
        }
      },
    });
  };

  return (
    <div className={className}>
      <Spin spinning={loadingEblox}>
        {eblox && (
          <>
            <MissingRequirements
              exportStatus={eblox.export}
              canOpenHr={canOpenHr}
              canOpenSettings={canOpenSettings}
              onOpenProfile={() => onOpenSubTab('PROFILE-DETAILS')}
              onOpenHr={() => onOpenSubTab('HR')}
              onOpenSettings={() => history.push('/app/settings/hr/eblox')}
            />
            <Form
              form={form}
              layout="vertical"
              size="large"
              onFinish={onFinish}
              onValuesChange={() => setFormHasChanged(true)}
            >
              <Row gutter={[20, 0]}>
                <Col md={12} xs={24}>
                  <Form.Item
                    name="seniorityDate"
                    label={t('users.profile.eblox.seniority-date.label')}
                    extra={t('users.profile.eblox.seniority-date.description')}
                    rules={[{ required: true, message: t('users.profile.eblox.seniority-date.required') }]}
                  >
                    <DatePicker format="L" allowClear={false} />
                  </Form.Item>
                </Col>
                <Col md={12} xs={24}>
                  <Form.Item
                    name="parttime"
                    label={t('users.profile.eblox.parttime.label')}
                    extra={t('users.profile.eblox.parttime.description')}
                    valuePropName="checked"
                  >
                    <Switch />
                  </Form.Item>
                </Col>
                <Col md={12} xs={24}>
                  <Form.Item name="commuteKmPrivate" label={t('users.profile.eblox.commute-km-private.label')}>
                    <InputNumber min={0} max={99} precision={0} placeholder="0" />
                  </Form.Item>
                </Col>
                <Col md={12} xs={24}>
                  <Form.Item name="commuteKmPublic" label={t('users.profile.eblox.commute-km-public.label')}>
                    <InputNumber min={0} max={99} precision={0} placeholder="0" />
                  </Form.Item>
                </Col>
                <Col md={12} xs={24}>
                  <Form.Item
                    name="function"
                    label={t('users.profile.eblox.function.label')}
                    extra={t('users.profile.eblox.function.description')}
                  >
                    <Input maxLength={4} />
                  </Form.Item>
                </Col>
                <Col md={12} xs={24}>
                  <Form.Item name="educationLevel" label={t('users.profile.eblox.education-level.label')}>
                    <Select
                      allowClear
                      placeholder={t('users.profile.eblox.education-level.placeholder')}
                      options={EDUCATION_LEVELS.map((level) => ({
                        value: level,
                        label: t(`users.profile.eblox.education-level.options.${level}`),
                      }))}
                    />
                  </Form.Item>
                </Col>
              </Row>
              <h4 className="overrides-title">{t('users.profile.eblox.overrides.title')}</h4>
              <p className="overrides-description">{t('users.profile.eblox.overrides.description')}</p>
              <Row gutter={[20, 0]}>
                <Col md={12} xs={24}>
                  <Form.Item name="branchNumber" label={t('users.profile.eblox.branch-number.label')}>
                    <Select
                      allowClear
                      showSearch
                      optionFilterProp="label"
                      placeholder={t('users.profile.eblox.branch-number.placeholder')}
                      options={eblox.meta.branches.map(({ id, label }) => ({
                        value: id,
                        label: label === id ? id : `${label} (${id})`,
                      }))}
                    />
                  </Form.Item>
                </Col>
              </Row>
              <div className="actions">
                <Button className="grey" disabled={!formHasChanged || saving} onClick={onReset}>
                  {t('GLOBAL.CANCEL')}
                </Button>
                <Button type="primary" htmlType="submit" loading={saving} disabled={!formHasChanged}>
                  {t('GLOBAL.SAVE')}
                </Button>
              </div>
            </Form>
          </>
        )}
      </Spin>
    </div>
  );
};

const EbloxStyled = styled(Eblox)`
  .ant-picker,
  .ant-input-number {
    width: 100%;
  }

  .overrides-title {
    margin: 10px 0 0;
  }

  .overrides-description {
    color: ${colors.grey};
    margin-bottom: 15px;
  }

  .actions {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
  }
`;

export default EbloxStyled;

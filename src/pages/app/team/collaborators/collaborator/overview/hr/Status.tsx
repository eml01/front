import DrawerUserStatus from '@/pages/app/components/drawers/UserStatus';
import Tag from '@/pages/app/components/Tag';
import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { FeatureGroup, FeatureSlug } from '@/types/feature-slugs.generated';
import { IUserStatus } from '@/types/user-status.model';
import { IUser } from '@/types/user.model';
import { getContrast, hasFeature, hasGroup } from '@/utils';
import { Form as AntForm, Col, DatePicker, Form, Row, Select } from 'antd';
import { FormInstance } from 'antd/lib/form';
import moment from 'moment';
import React, { useContext, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { IResponse } from '.';
import SocialPartners from './SocialPartners';
const Option = Select.Option;

interface Props {
  className?: string;
  form: FormInstance;
  meta?: IResponse['meta'];
  setNewStart: (start: moment.Moment) => void;
  user: IUser | undefined;
  isAbsoluteYou?: boolean;
}

const Status: React.FC<Props> = ({ className, form, meta, setNewStart, user, isAbsoluteYou }) => {
  const {
    state: { activeDepartment, loadingUserCategories, userCategories, features, featuresContext },
    dispatch: appContextDispatch,
  } = useContext(AppContext);
  const { t } = useTranslation(undefined, { useSuspense: true });
  const [drawerStatusIsVisible, setDrawerStatusIsVisible] = useState<boolean>(false);
  const worktimeMethod = AntForm.useWatch('worktime_calculation_method', form);

  const freemium = activeDepartment?.accountType == 'FREE-CLOCKING';

  const onCreateStatus = (result: IUserStatus) => {
    const userStatusesCopy = [...userCategories];
    userStatusesCopy.push(result);
    appContextDispatch({
      type: 'SET_USER_CATEGORIES',
      payload: userStatusesCopy,
    });
    setDrawerStatusIsVisible(false);
    form.setFieldsValue({ user_type: result.id });
  };

  return (
    <div className={className}>
      {!!activeDepartment?.params?.hr_historisation && (
        <Row gutter={[20, 10]}>
          <Col lg={8} md={12} style={{ width: '100%' }}>
            <Form.Item label={t('GLOBAL.START')} name={'contract_start'} rules={[{ required: true, message: '' }]}>
              <DatePicker
                style={{ width: '100%' }}
                format={'L'}
                onSelect={(e) => {
                  setNewStart(e);
                  form.setFieldsValue({
                    start: e,
                  });
                }}
                disabled={freemium}
              />
            </Form.Item>
          </Col>
          <Col lg={8} md={12} style={{ width: '100%' }}>
            <Form.Item label={t('GLOBAL.END')} name={'contract_end'}>
              <DatePicker
                style={{ width: '100%' }}
                format={'L'}
                onSelect={(e) => {
                  form.setFieldsValue({
                    end: e,
                  });
                }}
                disabled={freemium}
              />
            </Form.Item>
          </Col>
        </Row>
      )}
      <Row gutter={[20, 10]}>
        <Col lg={8} md={12} style={{ width: '100%' }}>
          <Form.Item label={t('GLOBAL.USER_CATEGORY')} name={'user_type'}>
            <Select
              style={{ width: '100%' }}
              getPopupContainer={(trigger) => trigger}
              allowClear={true}
              loading={loadingUserCategories}
              disabled={loadingUserCategories || freemium}
              placeholder={t('FORMS.USER_CATEGORY_PLACEHOLDER')}
            >
              {userCategories
                ?.filter((x) => x.active)
                ?.map((userCategory) => (
                  <Option key={`status_${userCategory.id}`} value={userCategory.id!}>
                    {userCategory.name}
                  </Option>
                ))}
            </Select>
          </Form.Item>
          <button
            className="green"
            style={{ marginTop: 5, padding: 0 }}
            onClick={() => setDrawerStatusIsVisible(!drawerStatusIsVisible)}
            disabled={freemium}
          >
            + {t('FORMS.ADD_NEW_USER_CATEGORY')}
          </button>
        </Col>
        {(hasFeature(features, FeatureSlug.CLOCKING) || hasFeature(features, FeatureSlug.SCHEDULE)) && (
          <>
            <Col lg={8} md={12} style={{ width: '100%' }}>
              <Form.Item label={t('GLOBAL.GENERAL_WORKTIME_CALCULATION_METHOD')} name={'worktime_calculation_method'}>
                <Select
                  placeholder={t('GLOBAL.SELECT')}
                  getPopupContainer={(trigger) => trigger}
                  allowClear={true}
                  disabled={freemium}
                >
                  {hasGroup(features, FeatureGroup.PLANNING) && (
                    <Option value={'PLANNING'}>{t('GLOBAL.PLANNED_HOURS')}</Option>
                  )}
                  {hasFeature(features, FeatureSlug.CLOCKING) && (
                    <Option value={'CLOCKING'}>{t('GLOBAL.CLOCKING_HOURS')}</Option>
                  )}
                </Select>
              </Form.Item>
            </Col>
            {/*
             * La base de calcul ne se pose que si on tient un compteur pour cette
             * personne. Le reglage vit dans Reglages > Informations complementaires.
             */}
            <Col
              lg={8}
              md={12}
              style={{ width: '100%', display: user?.count_extra_hours === false ? 'none' : undefined }}
            >
              <Form.Item label={t('GLOBAL.COUNTER_HOURS_SOURCE_TITLE')} name={'counter_hours_source'}>
                <Select
                  placeholder={t('GLOBAL.SELECT')}
                  getPopupContainer={(trigger) => trigger}
                  allowClear={true}
                  disabled={freemium}
                  dropdownMatchSelectWidth={false}
                >
                  {hasGroup(features, FeatureGroup.PLANNING) && hasFeature(features, FeatureSlug.CLOCKING) && (
                    <Select.OptGroup label={t('GLOBAL.DIFFERENCE')}>
                      <Option value={'plan_clock'}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, justifyContent: 'space-between' }}>
                          {t('GLOBAL.COUNTER_HOURS_SOURCE_OPTIONS.plan_clock')}
                          <Tag
                            name={t('GLOBAL.DIFFERENCE')}
                            background={colors.greenLight}
                            color={getContrast(colors.greenLight)}
                          />
                        </div>
                      </Option>
                    </Select.OptGroup>
                  )}
                  {hasGroup(features, FeatureGroup.PLANNING) && (
                    <Select.OptGroup label={t('GLOBAL.PLANNING')}>
                      {user?.lastScheduleModel && (
                        <Option value={'planning_schedule_contractual'}>
                          <div
                            style={{ display: 'flex', alignItems: 'center', gap: 5, justifyContent: 'space-between' }}
                          >
                            {t('GLOBAL.COUNTER_HOURS_SOURCE_OPTIONS.planning_schedule_contractual')}
                            <Tag
                              name={t('GLOBAL.PLANNING')}
                              background={colors.blueLightPastel}
                              color={getContrast(colors.blueLightPastel)}
                            />
                          </div>
                        </Option>
                      )}
                      {hasFeature(features, FeatureSlug.CONTRACTS_DOCUMENTS) && (
                        <Option value={'planning_contract_hr'}>
                          <div
                            style={{ display: 'flex', alignItems: 'center', gap: 5, justifyContent: 'space-between' }}
                          >
                            {t('GLOBAL.COUNTER_HOURS_SOURCE_OPTIONS.planning_contract_hr')}
                            <Tag
                              name={t('GLOBAL.PLANNING')}
                              background={colors.blueLightPastel}
                              color={getContrast(colors.blueLightPastel)}
                            />
                          </div>
                        </Option>
                      )}
                      <Option value={'planning_profile_hr'}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, justifyContent: 'space-between' }}>
                          {t('GLOBAL.COUNTER_HOURS_SOURCE_OPTIONS.planning_profile_hr')}
                          <Tag
                            name={t('GLOBAL.PLANNING')}
                            background={colors.blueLightPastel}
                            color={getContrast(colors.blueLightPastel)}
                          />
                        </div>
                      </Option>
                    </Select.OptGroup>
                  )}
                  {hasFeature(features, FeatureSlug.CLOCKING) && (
                    <Select.OptGroup label={t('GLOBAL.CLOCKING')}>
                      {user?.lastScheduleModel && (
                        <Option value={'clocking_schedule_contractual'}>
                          <div
                            style={{ display: 'flex', alignItems: 'center', gap: 5, justifyContent: 'space-between' }}
                          >
                            {t('GLOBAL.COUNTER_HOURS_SOURCE_OPTIONS.clocking_schedule_contractual')}
                            <Tag
                              name={t('GLOBAL.CLOCKING')}
                              background={colors.redDark}
                              color={getContrast(colors.redDark)}
                            />
                          </div>
                        </Option>
                      )}
                      {hasFeature(features, FeatureSlug.CONTRACTS_DOCUMENTS) && (
                        <Option value={'clocking_contract_hr'}>
                          <div
                            style={{ display: 'flex', alignItems: 'center', gap: 5, justifyContent: 'space-between' }}
                          >
                            {t('GLOBAL.COUNTER_HOURS_SOURCE_OPTIONS.clocking_contract_hr')}
                            <Tag
                              name={t('GLOBAL.CLOCKING')}
                              background={colors.redDark}
                              color={getContrast(colors.redDark)}
                            />
                          </div>
                        </Option>
                      )}
                      <Option value={'clocking_profile_hr'}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, justifyContent: 'space-between' }}>
                          {t('GLOBAL.COUNTER_HOURS_SOURCE_OPTIONS.clocking_profile_hr')}
                          <Tag
                            name={t('GLOBAL.CLOCKING')}
                            background={colors.redDark}
                            color={getContrast(colors.redDark)}
                          />
                        </div>
                      </Option>
                    </Select.OptGroup>
                  )}
                </Select>
              </Form.Item>
            </Col>
          </>
        )}
      </Row>
      <br />
      {!isAbsoluteYou && !!(meta?.['socialPartnerId'] || []).length && (
        <SocialPartners socialPartners={meta?.['socialPartnerId'] || []} />
      )}
      <DrawerUserStatus
        visible={drawerStatusIsVisible}
        onClose={() => setDrawerStatusIsVisible(false)}
        onSave={onCreateStatus}
      />
    </div>
  );
};

export default styled(Status)`
  .ant-row.ant-form-item.one-line {
    .ant-col.ant-form-item-label {
      label {
        color: rgba(0, 0, 0, 0.65);
      }
    }
  }
`;

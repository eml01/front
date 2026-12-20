import NewBadge from '@/pages/app/components/NewBadge';
import AppContext from '@/pages/app/context';
import { IDepartment } from '@/types/department.model';
import { DIMONA_WORK_TYPES } from '@/types/dimona.model';
import { FeatureGroup, FeatureSlug } from '@/types/feature-slugs.generated';
import { IUserParams } from '@/types/user-params.model';
import { USER_ROLES } from '@/types/user-role.model';
import { IUser } from '@/types/user.model';
import { hasFeature, hasGroup, isClockingAccount } from '@/utils';
import { Col, Form, InputNumber, Row, Select, Switch } from 'antd';
import { FormInstance } from 'antd/es/form/Form';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { forcedParams, isParamForced, isParamHidden } from '@/utils/managedProfileRestrictions';
import styled from 'styled-components';

const Option = Select.Option;

interface Props {
  className?: string;
  department?: IDepartment;
  params: IUserParams | null;
  user?: IUser;
  form?: FormInstance<any>;
  activeRole: string | null;
  saveAyValue: boolean;
  setSaveAyValue: React.Dispatch<React.SetStateAction<boolean>>;
}

const AdditionalInformation: React.FC<Props> = ({
  className,
  form,
  user,
  params,
  department,
  activeRole,
  saveAyValue,
  setSaveAyValue,
}) => {
  const { t } = useTranslation(undefined, { useSuspense: true });
  const [switches, setSwitches] = useState<any[]>([]);
  const dimonaSource = Form.useWatch(['params', 'dimona_source'], form);
  /**
   * Le compteur d'heures supp, tel qu'il est a l'ecran a cet instant.
   *
   * useWatch repond undefined des que le champ n'est pas rendu (l'etablissement
   * qui ne tient pas les heures supp n'a pas l'interrupteur), on retombe alors
   * sur la valeur enregistree, et sur "oui" quand il n'y en a pas : c'est le
   * defaut de la colonne.
   */
  const watchedCountExtraHours = Form.useWatch(['params', 'count_extra_hours'], form);
  const countsExtraHours = watchedCountExtraHours ?? params?.params?.count_extra_hours ?? true;
  const {
    state: { features, featuresContext },
  } = useContext(AppContext);

  useEffect(() => {
    setSwitches([
      ...(hasGroup(features, FeatureGroup.PLANNING) && !isParamHidden(user, 'show_coworkers')
        ? [{ name: ['params', 'show_coworkers'], title: t('USERS.USER.SETTINGS.SHOW_COWORKER_SCHEDULES') }]
        : []),
      ...(hasGroup(features, FeatureGroup.PLANNING) &&
      !isClockingAccount(features) &&
      ['ADMIN'].includes(department?.role || '') &&
      department?.enablePackages &&
      !saveAyValue
        ? [{ name: ['params', 'package'], title: t('USERS.USER.SETTINGS.PACKAGE') }]
        : []),
      ...(hasFeature(features, FeatureSlug.DIMONA) && !saveAyValue
        ? [{ name: ['params', 'dimona'], title: t('USERS.USER.SETTINGS.DIMONA') }]
        : []),
      // offert aussi sur les fiches synchronisees AbsoluteYou : le client garde la main sur les
      // shifts libres (BUG-5231)
      { name: ['params', 'freeshifts'], title: t('USERS.USER.SETTINGS.FREE_SHIFT') },
      ...(!isClockingAccount(features) &&
      hasGroup(features, FeatureGroup.PLANNING) &&
      department?.params?.enableAvailability
        ? [{ name: ['params', 'enable_availability'], title: t('USERS.USER.SETTINGS.UNAVAILABILITY') }]
        : []),
      ...(hasFeature(features, FeatureSlug.CHANGE_REQUESTS) && department?.scheduleParams?.enable_change_requests
        ? [
            {
              name: ['params', 'enable_change_requests'],
              title: t('USERS.USER.SETTINGS.CHANGE_REQUESTS'),
              newBadge: '2025-10-01',
            },
          ]
        : []),
      ...(hasFeature(features, FeatureSlug.LEAVE_REQUESTS) && department?.vacationRequests && !saveAyValue
        ? [{ name: ['params', 'vacation_requests'], title: t('SETTINGS.ACCOUNT.GENERAL.VACATION_REQUESTS') }].filter(
            () => !isParamForced(user, 'vacation_requests'),
          )
        : []),
      ...(department?.homeworking && params?.params && !saveAyValue
        ? [{ name: ['params', 'homeworking'], title: t('SETTINGS.ACCOUNT.GENERAL.HOMEWORKING') }]
        : []),
      ...(hasGroup(features, FeatureGroup.PLANNING) && !isParamHidden(user, 'global_schedule')
        ? [{ name: ['params', 'global_schedule'], title: t('USERS.USER.SETTINGS.GLOBAL_SCHEDULE') }]
        : []),
      // Montre aussi pour les fiches AbsoluteYou, contrairement aux reglages
      // voisins : c'est la ligne qui explique pourquoi l'onglet Compteurs n'est
      // pas la, et l'agence paye justement ces heures.
      ...(!!department?.params?.extrahoursEnabled && params?.params
        ? [{ name: ['params', 'count_extra_hours'], title: t('USERS.USER.SETTINGS.COUNT_OVERTIME') }]
        : []),
      // Grisee quand on ne compte pas : montrer un compteur qu'on ne tient pas n'a
      // pas de sens. La valeur enregistree est gardee telle quelle, pour que
      // recocher le compteur rende l'affichage exactement comme il etait.
      ...(department?.params?.showExtraHours !== 0 && params?.params && !saveAyValue
        ? [
            {
              name: ['params', 'display_extra_hours'],
              title: t('SETTINGS.ACCOUNT.GENERAL.SHOW_OVERTIME'),
              disabled: !countsExtraHours,
            },
          ]
        : []),
      ...(isParamForced(user, 'contact') ? [] : [{ name: ['params', 'contact'], title: t('USERS.CONTACT_PERSON') }]),
      ...(hasFeature(features, FeatureSlug.DIMONA) &&
      hasFeature(features, FeatureSlug.CLOCKING) &&
      department?.params?.dimonaShyftClockingCorrection &&
      !saveAyValue &&
      // A dimona made from clockings already follows the clocked time: the backend ignores
      // this correction then (canCorrectShiftDimonaEnd), so the switch would do nothing
      dimonaSource !== 'clocking'
        ? [
            {
              name: ['params', 'dimona_shyft_clocking_correction'],
              title: t('USERS.USER.SETTINGS.USE_CLOCKING_DATA_IN_DIMONA'),
            },
          ]
        : []),
      ...(hasFeature(features, FeatureSlug.DIMONA) &&
      hasFeature(features, FeatureSlug.CLOCKING) &&
      department?.params?.dimona_free_clocking_registration_department &&
      !saveAyValue
        ? [
            {
              name: ['params', 'dimona_free_clocking_registration'],
              title: t('USERS.USER.SETTINGS.CREATE_DIMONA_FROM_FREE_CLOCKING'),
            },
          ]
        : []),
      ...(department?.scheduleParams?.swap_shift_enabled && hasFeature(features, FeatureSlug.SHIFT_SWAP)
        ? [{ name: ['params', 'swap_shift'], title: t('USERS.ALLOW_SWAP_SHIFT') }]
        : []),
      ...(hasFeature(features, FeatureSlug.DIMONA) &&
      hasFeature(features, FeatureSlug.CLOCKING) &&
      department?.params?.dimona_free_clocking_registration &&
      params?.params &&
      !saveAyValue &&
      dimonaSource !== 'clocking'
        ? [{ name: ['params', 'dimona_free_clocking_registration'], title: t('USERS.AUTO_CLOCKING_DIMONA') }]
        : []),
      ...(hasFeature(features, FeatureSlug.CLOCKING) &&
      params?.access?.clockings &&
      (activeRole === USER_ROLES.PLANNING || activeRole === USER_ROLES.HR) &&
      params?.params &&
      !saveAyValue
        ? [
            {
              name: ['params', 'allow_edit_own_clockings'],
              title: t('USERS.ALLOW_EDIT_OWN_CLOCKINGS'),
              disabled:
                (activeRole === USER_ROLES.PLANNING || activeRole === USER_ROLES.HR) && department?.role !== 'ADMIN',
            },
          ]
        : []),
      ...(hasFeature(features, FeatureSlug.ABSOLUTE_YOU) || department?.ay_core
        ? [{ name: ['params', 'ay_sync'], title: t('USERS.AY_SYNC') }]
        : []),
      ...(hasFeature(features, FeatureSlug.UPDATE_PRO) && department?.up_core
        ? [{ name: ['params', 'update_pro_sync'], title: t('users.profile.update-pro.user-managed-by-update-pro') }]
        : []),
      ...(hasFeature(features, FeatureSlug.CLOCKING_MOBILE) &&
      department?.clockinParams?.enableMobileClockin &&
      hasFeature(features, FeatureSlug.CLOCKING)
        ? [{ name: ['params', 'mobile_access'], title: t('USERS.CAN_ACCESS_MOBILE'), newBadge: '2024-08-01' }]
        : []),
      ...(hasFeature(features, FeatureSlug.CLOCKING_POS)
        ? [{ name: ['params', 'pos_access'], title: t('USERS.CAN_ACCESS_POS'), newBadge: '2024-08-01' }]
        : []),
      ...(hasFeature(features, FeatureSlug.CONTRACTS_DOCUMENTS) &&
      params?.params?.account_type &&
      [USER_ROLES.ADMIN, USER_ROLES.PLANNING, USER_ROLES.HR].includes(params.params.account_type as USER_ROLES)
        ? [
            {
              name: ['params', 'payslips_access'],
              title: t('USERS.USER.SETTINGS.PAYSLIPS_ACCESS'),
              newBadge: '2026-03-01',
            },
          ]
        : []),
    ]);
    // user is a dependency: the switch list drops the ones the managing
    // agency forces, so it has to be rebuilt when the collaborator changes.
  }, [params, activeRole, saveAyValue, dimonaSource, countsExtraHours, user]);

  const onHideDelayChange = (value: number) => {
    if (value == 0) {
      form?.setFieldsValue({
        params: {
          hides_delay: t('GLOBAL.NEVER'),
        },
      });
    }
  };

  const onSwitchChange = (paramName: string[], checked: boolean) => {
    if (paramName[1] === 'ay_sync') {
      setSaveAyValue(checked);
    }
  };

  // A hidden switch would keep sending its saved value on the next save, which
  // would be a restriction in appearance only: the forced values are pushed
  // into the form so what leaves the page matches what the agency imposes.
  useEffect(() => {
    const forced = forcedParams(user);
    const keys = Object.keys(forced);
    if (keys.length === 0) {
      return;
    }

    form.setFieldsValue({
      params: keys.reduce((acc, key) => ({ ...acc, [key]: forced[key] }), {}),
    });
  }, [user, form]);

  return (
    <React.Fragment>
      <div className={className}>
        <h4>{t('USERS.USER.SETTINGS.ADDITIONAL_INFORMATION')}</h4>
        <Row style={{ margin: '10px 0 0' }}>
          {!!params?.params?.dimona &&
            !department?.params?.automaticDimona &&
            hasFeature(features, FeatureSlug.DIMONA) && (
              <Col span={24}>
                <div style={{ fontSize: '0.9em', opacity: 0.65, marginBottom: 5 }}>{t('DIMONA.DIMONA_STATUS')}</div>
                <Form.Item name={['params', 'workerType']} className="one-line dimona-status">
                  <Select
                    allowClear={true}
                    getPopupContainer={(trigger) => trigger}
                    placeholder={t('FORMS.WORKER_TYPE_PLACEHOLDER')}
                  >
                    {DIMONA_WORK_TYPES.map((workType) => {
                      const { id } = workType;

                      return (
                        <Option key={`workType_${id}`} value={id!}>
                          {t(`DIMONA.WORKTYPES.${id}`)}
                        </Option>
                      );
                    })}
                  </Select>
                </Form.Item>
              </Col>
            )}
        </Row>
        <Row gutter={[40, 0]}>
          {switches?.map(({ name, title, disabled, newBadge }) => (
            <Col key={name.join('.')} className="switch-wrapper">
              <span style={disabled ? { opacity: 0.45 } : undefined}>{title}</span>
              {newBadge && <NewBadge end={newBadge} noTooltip />}
              <Form.Item name={name} className="one-line" valuePropName="checked" style={{ margin: 0 }}>
                <Switch disabled={disabled} size={'small'} onChange={(checked) => onSwitchChange(name, checked)} />
              </Form.Item>
            </Col>
          ))}
        </Row>
        {hasGroup(features, FeatureGroup.PLANNING) &&
          (!isParamHidden(user, 'shift_delay') || !isParamHidden(user, 'hides_delay')) && (
          <Row gutter={[40, 0]} style={{ marginTop: 15 }}>
            {hasGroup(features, FeatureGroup.PLANNING) && !isParamHidden(user, 'shift_delay') && (
              <Col span={12}>
                <span style={{ fontSize: '0.9em', opacity: 0.65, marginBottom: 5 }}>{`${t(
                  'USERS.USER.SETTINGS.SHIFT_DISPLAY_DELAY',
                )} :`}</span>
                <Form.Item name={['params', 'shift_delay']} className="one-line shift-delay">
                  <Select getPopupContainer={(trigger) => trigger}>
                    <Option value={0}>{t('GLOBAL.NO_DELAY')}</Option>
                    <Option value={30}>30 min</Option>
                    <Option value={60}>1 {t('GLOBAL.HOUR').toLocaleLowerCase()}</Option>
                    <Option value={120}>2 {t('GLOBAL.HOURS').toLocaleLowerCase()}</Option>
                    <Option value={180}>3 {t('GLOBAL.HOURS').toLocaleLowerCase()}</Option>
                    <Option value={300}>5 {t('GLOBAL.HOURS').toLocaleLowerCase()}</Option>
                    <Option value={480}>8 {t('GLOBAL.HOURS').toLocaleLowerCase()}</Option>
                    <Option value={1440}>1 {t('GLOBAL.DAY').toLocaleLowerCase()}</Option>
                    <Option value={2880}>2 {t('GLOBAL.DAYS').toLocaleLowerCase()}</Option>
                  </Select>
                </Form.Item>
              </Col>
            )}
            {hasGroup(features, FeatureGroup.PLANNING) && !isParamHidden(user, 'hides_delay') && (
              <Col span={12}>
                <span style={{ fontSize: '0.9em', opacity: 0.65, marginBottom: 5 }}>{`${t(
                  'USERS.USER.SETTINGS.HIDE_SHIFT_DELAY',
                )}:`}</span>
                <Form.Item name={['params', 'hides_delay']} className="one-line">
                  <InputNumber min={0} step={1} className="hide-delay" onChange={onHideDelayChange} />
                </Form.Item>
              </Col>
            )}
          </Row>
        )}
      </div>
    </React.Fragment>
  );
};

export default styled(AdditionalInformation)`
  .ant-row.ant-form-item.one-line {
    .ant-col.ant-form-item-label {
      label {
        color: rgba(0, 0, 0, 0.65);
      }
    }
  }

  .ant-input-number-input {
    color: rgba(0, 0, 0, 0.85);
  }

  .switch-wrapper {
    width: 50%;
    display: flex;
    align-items: center;
    gap: 10px;

    .ant-form-item {
      margin-left: auto !important;
    }

    &:hover {
      background-color: #d9d9d933;
    }
  }

  .shift-delay,
  .hide-delay {
    width: 100%;
  }

  .dimona-status {
    width: 50%;
  }

  .managed-agencies {
    width: 100%;
    .ant-select {
      width: 100%;
    }
  }

  @media screen and (max-width: 900px) {
    .switch-wrapper {
      width: 100%;
    }

    .dimona-status {
      width: 100%;
    }
  }
`;

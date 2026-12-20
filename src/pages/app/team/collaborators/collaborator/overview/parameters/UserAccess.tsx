import AuthContext from '@/context';
import AppContext from '@/pages/app/context';
import { IDepartment } from '@/types/department.model';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { IUserRole, USER_ROLES } from '@/types/user-role.model';
import { IUser } from '@/types/user.model';
import { hasFeature } from '@/utils';
import { Col, Form, Row, Select } from 'antd';
import { forcedRoleId } from '@/utils/managedProfileRestrictions';
import { FormInstance } from 'antd/lib/form';
import Axios from 'axios';
import React, { FC, useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

const Option = Select.Option;

type VacationManagerOption = { recordId: string; displayName: string };

type ManagedAgencyOption = { id: string; label: string };

type UserAccessProps = {
  className?: string;
  user?: IUser;
  form: FormInstance;
  department?: IDepartment;
  setActiveRole: React.Dispatch<React.SetStateAction<string | null>>;
  availableAgencies?: ManagedAgencyOption[];
};

const UserAccess: FC<UserAccessProps> = ({ className, form, setActiveRole, user, department, availableAgencies }) => {
  const [userRoles, setUserRoles] = useState<IUserRole[]>([]);
  const lockedRoleId = forcedRoleId(user);
  const [loadingUserRoles, setLoadingUserRoles] = useState(false);
  const [vacationManagers, setVacationManagers] = useState<VacationManagerOption[]>([]);
  const [loadingVacationManagers, setLoadingVacationManagers] = useState(false);

  const {
    dispatch: appContextDispatch,
    state: { features },
  } = useContext(AppContext);
  const {
    state: { userDetails },
  } = useContext(AuthContext);

  const { t } = useTranslation();
  const { id: departmentId, role } = department || {};

  useEffect(() => {
    if (departmentId) {
      const cancelTokenSource = Axios.CancelToken.source();
      setLoadingUserRoles(true);
      setUserRoles([]);
      Axios.get(`${process.env.REACT_APP_API_URL}/v3/user-roles/`, {
        params: {
          departmentId: departmentId,
        },
        cancelToken: cancelTokenSource.token,
      })
        .then((response) => {
          setUserRoles(response.data.userRoles);
          setLoadingUserRoles(false);
          if (userDetails?.id === user?.mainId) {
            Axios.get(`${process.env.REACT_APP_API_URL}/v3/departments`)
              .then((response) => {
                const departments = response.data.departments as IDepartment[];
                appContextDispatch({
                  type: 'SET_DEPARTMENTS',
                  payload: departments,
                });
              })
              .catch((error) => {
                appContextDispatch({
                  type: 'SET_DEPARTMENTS',
                  payload: [],
                });
                console.error(error);
              });
          }
        })
        .catch((error) => {
          console.error(error);
          setLoadingUserRoles(false);
        });

      return () => {
        cancelTokenSource.cancel();
      };
    }
  }, [departmentId]);

  const showVacationManager = hasFeature(features, FeatureSlug.LEAVE_REQUESTS) && !!department?.vacationRequests;

  useEffect(() => {
    if (!showVacationManager || !departmentId || !user) {
      setVacationManagers([]);
      return;
    }
    const cancelTokenSource = Axios.CancelToken.source();
    setLoadingVacationManagers(true);
    Axios.get(`${process.env.REACT_APP_API_URL}/v3/operations/vacation-managers`, {
      params: { departmentId, recordId: user?.recordId },
      cancelToken: cancelTokenSource.token,
    })
      .then((res) => {
        setVacationManagers(res.data.vacationManagers ?? []);
      })
      .catch((err) => {
        if (!Axios.isCancel(err)) setVacationManagers([]);
      })
      .finally(() => setLoadingVacationManagers(false));
    return () => cancelTokenSource.cancel();
  }, [showVacationManager, departmentId, user]);

  const onRoleChange = (role: string) => {
    setActiveRole(role);
    const access = { ...form.getFieldValue('access') };
    switch (role) {
      case USER_ROLES.ADMIN:
        access.shifts = true;
        access.clockings = true;
        access.dimona = true;
        access.requests = true;
        access.reports = true;
        access.timesheets = true;
        access.documents = true;
        access.manage_productivity = true;
        access.show_prices_info = true;
        break;
      case USER_ROLES.PLANNING:
        access.shifts = true;
        access.clockings = true;
        access.dimona = true;
        access.requests = true;
        access.reports = false;
        access.timesheets = false;
        access.documents = false;
        access.manage_productivity = false;
        access.show_prices_info = true;
        break;
      case USER_ROLES.HR:
        access.shifts = true;
        access.clockings = false;
        access.dimona = true;
        access.requests = false;
        access.reports = true;
        access.timesheets = true;
        access.documents = true;
        access.manage_productivity = false;
        access.show_prices_info = true;
        break;
      default:
        access.shifts = false;
        access.clockings = false;
        access.dimona = false;
        access.requests = false;
        access.reports = false;
        access.timesheets = false;
        access.documents = false;
        access.show_prices_info = false;
        break;
    }
    form.setFieldsValue({ access });
  };

  return (
    <div className={className}>
      <h4>{t('GLOBAL.ACCESS_LEVEL')}</h4>
      <Row gutter={[40, 16]} className={'access-columns'}>
        <Col xs={24} lg={12} className={'access-column'}>
          <Form.Item
            shouldUpdate={(prevValues, curValues) => prevValues.params?.account_type !== curValues.params?.account_type}
            style={{ margin: 0 }}
          >
            {() => {
              const activeRole = form.getFieldValue(['params', 'account_type']);
              return (
                <Row className={'access-role-wrapper'}>
                  <div className={'title-wrapper'}>
                    <span>{t('USERS.USER.SETTINGS.USER_ROLE_TITLE')}</span>
                  </div>
                  <Form.Item name={['params', 'account_type']}>
                    <Select
                      onChange={onRoleChange}
                      getPopupContainer={(trigger) => trigger}
                      placeholder={t('FORMS.ROLE_PLACEHOLDER')}
                      loading={loadingUserRoles}
                      disabled={
                        loadingUserRoles ||
                        (activeRole === USER_ROLES.ADMIN && role !== 'ADMIN') ||
                        userDetails?.id === user?.mainId ||
                        // A managing agency can lock the access role: the API
                        // re-applies it on save, so offering a choice here
                        // would only produce a silent surprise.
                        !!lockedRoleId
                      }
                      className="select"
                    >
                      {(lockedRoleId ? userRoles.filter((x) => x.id === lockedRoleId) : userRoles).map((x) => (
                        <Option
                          key={`role_${x.id}`}
                          value={x.id!}
                          disabled={x.id === USER_ROLES.ADMIN && role !== 'ADMIN'}
                        >
                          {t(`USERS.ROLES.${x.name}`)}
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Row>
              );
            }}
          </Form.Item>
          {showVacationManager && (
            <Row className={'access-role-wrapper'} style={{ marginTop: 16 }}>
              <div className={'title-wrapper'}>
                <span>{t('GLOBAL.MANAGER')}</span>
              </div>
              <Form.Item name={['params', 'manager_ressource_record_id']} style={{ marginBottom: 0 }}>
                <Select
                  showSearch
                  getPopupContainer={(trigger) => trigger}
                  placeholder={t('GLOBAL.NONE')}
                  loading={loadingVacationManagers}
                  allowClear
                  className="select"
                  filterOption={(input, option) =>
                    (option?.label ?? '').toString().toLowerCase().includes(input.toLowerCase())
                  }
                  options={[
                    { value: '', label: t('GLOBAL.NONE') },
                    ...vacationManagers.map((m) => ({ value: m.recordId, label: m.displayName })),
                  ]}
                />
              </Form.Item>
            </Row>
          )}
        </Col>
        {!!availableAgencies?.length && (
          <Col xs={24} lg={12} className={'access-column'}>
            <Row className={'access-role-wrapper agencies-wrapper'}>
              <div className={'title-wrapper'}>
                <span>{t('USERS.USER.SETTINGS.MANAGED_BY_AGENCIES', 'Géré par (agences intérim)')}</span>
              </div>
              <Form.Item name="managedAgencies" style={{ marginBottom: 0 }}>
                <Select
                  mode="multiple"
                  allowClear
                  getPopupContainer={(trigger) => trigger}
                  placeholder={t(
                    'USERS.USER.SETTINGS.MANAGED_BY_AGENCIES_PLACEHOLDER',
                    'Sélectionnez la ou les agences qui gèrent ce travailleur',
                  )}
                  optionFilterProp="label"
                  className="select agencies"
                  options={availableAgencies.map((a) => ({ value: a.id, label: a.label }))}
                />
              </Form.Item>
            </Row>
          </Col>
        )}
      </Row>
    </div>
  );
};

const UserAccessStyled = styled(UserAccess)`
  .access-columns {
    width: 100%;
    margin: 0 !important;
  }

  .access-column {
    display: flex;
    flex-direction: column;
  }

  .select {
    width: 260px;
  }

  .select.agencies {
    width: 100%;
    min-width: 260px;
  }

  .access-role-wrapper {
    display: flex;
    align-items: center;
    flex-wrap: nowrap;
    width: 100%;

    .title-wrapper {
      display: flex;
      align-items: center;
      /* Fixed width so the fields line up vertically across rows. */
      width: 110px;
      flex-shrink: 0;
    }

    .ant-form-item {
      margin-left: 25px;
      margin-bottom: 0;
      flex: 1;
    }
  }

  /* The agencies label is longer, give it room while keeping its field aligned. */
  .agencies-wrapper .title-wrapper {
    width: 180px;
  }

  @media screen and (max-width: 900px) {
    .select {
      width: 100%;
    }

    .access-role-wrapper {
      flex-wrap: wrap;

      .title-wrapper {
        width: 100%;
        margin-bottom: 6px;
      }

      .ant-form-item {
        margin-left: 0;
        width: 100%;
      }
    }
  }
`;

export default UserAccessStyled;

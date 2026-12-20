import AuthContext from '@/context';
import { useAppState } from '@/hooks/use-app-state';
import AppContext from '@/pages/app/context';
import { useRefetchUser, useRefetchUsers } from '@/pages/app/team/collaborators/hooks';
import { IDepartment } from '@/types/department.model';
import { FeatureGroup, FeatureSlug } from '@/types/feature-slugs.generated';
import { IUserParams } from '@/types/user-params.model';
import { USER_ROLES } from '@/types/user-role.model';
import { IUser } from '@/types/user.model';
import { hasFeature, hasGroup } from '@/utils';
import { Col, Form, message, Result, Row, Spin } from 'antd';
import { Store } from 'antd/lib/form/interface';
import Axios from 'axios';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import FormActions from '../FormActions';
import AccessLevel from './AccessLevel';
import AdditionalInformation from './AdditionalInformation';
import Automation from './Automation';
import CheckInOutAtWork from './CheckInOutAtWork';
import Integrations from './Integrations';
import Printing from './Printing';
import Sections from './Sections';
import Skills from './Skills';
import UserAccess from './UserAccess';

interface Props {
  user?: IUser;
  className?: string;
  department?: IDepartment;
  setAyActivated: React.Dispatch<React.SetStateAction<boolean>>;
  setUser: (user: IUser) => void;
}

const Parameters: React.FC<Props> = ({ className, user, setUser, department, setAyActivated }) => {
  const {
    state: { userDetails },
  } = useContext(AuthContext);
  const { features, activeDepartment } = useAppState();
  const refetchUser = useRefetchUser(user?.recordId!);
  const refetchUsers = useRefetchUsers();
  const { t } = useTranslation(undefined, { useSuspense: true });
  const { dispatch: appContextDispatch } = useContext(AppContext);
  const [form] = Form.useForm();
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [params, setParams] = useState<IUserParams | null>(null);
  const [formHasChanged, setFormHasChanged] = useState<boolean>(false);
  const [activeRole, setActiveRole] = useState<string | null>(null);
  const [saveAyValue, setSaveAyValue] = useState<boolean>(false);
  const [formStateValues, setFormStateValues] = useState<IUserParams | null>(null);

  useEffect(() => {
    setIsLoading(true);
    setParams(null);
    if (user) {
      Axios.get(`${process.env.REACT_APP_API_URL}/v3/users/${user?.recordId}/params`, {
        params: {
          departmentId: department?.id,
        },
      })
        .then((response) => {
          setParams(response.data);
          setActiveRole(response.data.params.account_type);
          setIsLoading(false);
        })
        .catch((error) => {
          setIsLoading(false);
        });
    }
  }, [user]);

  useEffect(() => {
    form.resetFields();
    let fieldsValue: any = {};

    if (params) {
      fieldsValue = {
        params: {
          ...params?.params,
          manager_ressource_record_id: params.params?.manager_ressource_record_id ?? '',
          hr_partners: params.params?.hr_partners?.map((x) => ({
            ...x,
            start: x.start ? moment.unix(x.start) : undefined,
            end: x.end ? moment.unix(x.end) : undefined,
          })),
          hides_delay: params.params?.hides_delay == 0 ? t('GLOBAL.NEVER') : params.params?.hides_delay,
          dimona_source: params.params?.auto_dimona_clocking
            ? 'clocking'
            : params.params?.automatic_dimona
            ? 'schedule'
            : 'none',
          contract_source: params.params?.auto_contract_clocking
            ? 'clocking'
            : params.params?.automatic_contracts
            ? 'schedule'
            : 'none',
        },
        access: {
          ...params?.access,
        },
        notifications: {
          ...params?.notifications,
        },
        integrations: {
          ...params?.integrations,
        },
        skills: [...params?.skills],
        sections: [...params?.sections],
        managedAgencies: [...(params?.managedAgencies || [])],
        reports: params?.reports?.reduce((acc, curr) => {
          acc[curr] = true;
          return acc;
        }, {}),
      };
    }
    form.setFieldsValue(fieldsValue);
    setFormStateValues(fieldsValue);
    setFormHasChanged(false);
    setSaveAyValue(params?.params?.ay_sync ?? false);
  }, [params]);

  const onFinish = (values: { [index: string]: any }) => {
    if (!user?.recordId) return;
    setIsLoading(true);

    // L'onglet Compteurs suit ce reglage : la fiche doit etre relue apres la
    // sauvegarde, sinon l'onglet ne bouge qu'au prochain rechargement de page.
    const countingChanged =
      'count_extra_hours' in (values.params || {}) &&
      !!params?.params?.count_extra_hours !== !!values.params.count_extra_hours;

    if ('workerType' in values.params) {
      values.params.workerType = values.params.workerType || null;
    }

    if ('automatic_contract_template_id' in values.params) {
      values.params.automatic_contract_template_id = values.params.automatic_contract_template_id || null;
    }

    if (hasGroup(features, FeatureGroup.CLOCKING) && hasGroup(features, FeatureGroup.PLANNING)) {
      if ('dimona_source' in values.params) {
        values.params.automatic_dimona = values.params.dimona_source === 'schedule';
        values.params.auto_dimona_clocking = values.params.dimona_source === 'clocking';
      }
      if ('contract_source' in values.params) {
        values.params.automatic_contracts = values.params.contract_source === 'schedule';
        values.params.auto_contract_clocking = values.params.contract_source === 'clocking';
      }
    }
    delete values.params.dimona_source;
    delete values.params.contract_source;

    if (values.reports) {
      values.reports = Object.keys(values.reports).filter((k) => values.reports[k] === true);
    }

    if (values.integrations) {
      for (const key in values.integrations) {
        if (values.integrations[key] === undefined) {
          values.integrations[key] = null;
        }
      }
    }

    Axios.patch(`${process.env.REACT_APP_API_URL}/v3/users/${user?.recordId}/params`, {
      departmentId: department?.id,
      ...values,
      params: {
        ...values.params,
        user_type: values.params.user_type || null,
        hides_delay: values.params.hides_delay == t('GLOBAL.NEVER') ? 0 : values.params.hides_delay,
        ...(department?.vacationRequests && {
          manager_ressource_record_id: values.params.manager_ressource_record_id || null,
        }),
      },
    })
      .then(({ data }) => {
        if (countingChanged) {
          refetchUser(({ user: refreshed }) => setUser(refreshed));
        }

        if (activeDepartment?.up_core && params?.params?.update_pro_sync !== data.update_pro_sync) {
          refetchUser(({ user }) => setUser(user));
          refetchUsers();
        } else if (user?.mainId === userDetails?.id) {
          Axios.get(`${process.env.REACT_APP_API_URL}/v3/departments`)
            .then((response) => {
              const departments = response.data.departments as IDepartment[];
              appContextDispatch({
                type: 'SET_DEPARTMENTS',
                payload: departments,
              });
              setParams(data);
              setIsLoading(false);
            })
            .catch((error) => {
              appContextDispatch({
                type: 'SET_DEPARTMENTS',
                payload: [],
              });
              setParams(data);
              setIsLoading(false);
              console.error(error);
            });
        } else {
          setParams(data);
          setIsLoading(false);
        }
        setAyActivated(saveAyValue);
      })
      .catch((error) => {
        message.error(t('SETTINGS.MESSAGE_UPDATING_ERROR'));
        console.error(error);
        setIsLoading(false);
      });
  };

  const onReset = () => {
    setParams({
      ...params,
    });
    setAyActivated(params?.params?.ay_sync || false);
  };

  const onValuesChange = (changedValues: Store, values: Store) => {
    setFormStateValues(values);
    setFormHasChanged(true);
  };

  console.log(department?.params?.automaticContracts);
  console.log(department?.params?.automaticDimona);

  return (
    <div className={className}>
      <Spin spinning={isLoading}>
        <Form form={form} onValuesChange={onValuesChange} onFinish={onFinish} size="large">
          {params && (
            <React.Fragment>
              <Row gutter={[40, 30]}>
                <Col span={24} style={{ width: '100%' }}>
                  <UserAccess
                    form={form}
                    user={user}
                    department={department}
                    setActiveRole={setActiveRole}
                    availableAgencies={params?.availableAgencies}
                  />
                </Col>
              </Row>
              {formStateValues?.params?.account_type !== USER_ROLES.USER && (
                <Row gutter={[40, 30]}>
                  <Col span={24} style={{ width: '100%' }}>
                    <AccessLevel form={form} department={department} params={params} />
                  </Col>
                </Row>
              )}
              {(hasFeature(features, FeatureSlug.SKILLS) || hasFeature(features, FeatureSlug.SECTIONS)) && (
                <Row gutter={[40, 30]} className={'double-column'}>
                  {hasFeature(features, FeatureSlug.SKILLS) && (
                    <Col>
                      <Skills form={form} />
                    </Col>
                  )}
                  {hasFeature(features, FeatureSlug.SECTIONS) && (
                    <Col>
                      <Sections form={form} />
                    </Col>
                  )}
                </Row>
              )}
              <Row gutter={[40, 30]}>
                <Col span={24} style={{ width: '100%' }}>
                  <AdditionalInformation
                    form={form}
                    params={params}
                    user={user}
                    department={department}
                    activeRole={activeRole}
                    saveAyValue={saveAyValue}
                    setSaveAyValue={setSaveAyValue}
                  />
                </Col>
              </Row>
              <Row gutter={[40, 30]} className={'double-column'}>
                <>
                  {hasFeature(features, FeatureSlug.CHECK_IN_OUT) && (
                    <Col span={24} style={{ width: '100%' }}>
                      <CheckInOutAtWork />
                    </Col>
                  )}
                  {hasFeature(features, FeatureSlug.SCHEDULE_PRINT) && !!params?.reportsList?.length && (
                    <Col>
                      <Printing reportsList={params?.reportsList} />
                    </Col>
                  )}
                  {(hasFeature(features, FeatureSlug.CONTRACTS_DOCUMENTS) ||
                    hasFeature(features, FeatureSlug.DIMONA)) &&
                    (department?.params?.automaticContracts || department?.params?.automaticDimona) &&
                    params.params &&
                    !params.params.ay_sync &&
                    !user?.randstadTalentId && (
                      <Col span={24} style={{ width: '100%' }}>
                        <Automation department={department} params={params} />
                      </Col>
                    )}
                </>
              </Row>

              {(hasFeature(features, FeatureSlug.RESTOMAX) || hasFeature(features, FeatureSlug.RESTOMAX)) && (
                <Row gutter={[40, 30]}>
                  <Col span={24} style={{ width: '100%' }}>
                    <Integrations integrations={params.integrations} integrationValues={params.integrationValues} />
                  </Col>
                </Row>
              )}
              <FormActions saving={isLoading} onReset={onReset} active={formHasChanged} />
            </React.Fragment>
          )}
          {!isLoading && !params && (
            <Result status="500" title="Erreur" subTitle="Désolé, une erreur s'est produite." />
          )}
        </Form>
        {!!user?.pending && <div className="disable-block"></div>}
      </Spin>
    </div>
  );
};

export default styled(Parameters)`
  h4 {
    font-weight: bold;
    margin: 0 0 10px 0 !important;
  }

  form {
    padding-bottom: 20px;
    display: flex;
    flex-direction: column;
    gap: 30px;

    .ant-form-item {
      margin-bottom: 0;
    }

    .double-column {
      gap: 30px;

      > .ant-col {
        flex: 1;
      }
    }

    > .ant-row {
      > .ant-col {
        background-color: white;
        border-radius: 5px;
        padding: 20px 10px;

        > div {
          display: block;
          padding-bottom: 0;
          text-align: left;
        }
      }

      &:last-child {
        padding: 0;
      }
    }
    > .actions {
      position: fixed;
      width: calc(100vw - 740px);
      background: white;
      bottom: -80px;
      margin: 0;
      margin-left: -20px;
      display: flex;
      box-shadow: 0 -5px 20px rgba(0, 0, 0, 0.15);
      padding: 10px;
      border-radius: 3px 3px 0 0;
      transition: bottom 0.2s;

      &.active {
        transition-timing-function: ease-in;
        bottom: 0px;
      }

      .ant-form-item-control-input-content {
        display: flex;
        align-items: center;
        justify-content: center;
      }
    }
  }

  .disable-block {
    height: 100%;
    width: 100%;
    position: absolute;
    top: 0;
    background: rgba(247, 248, 251, 0.5);
    z-index: 1;
    cursor: not-allowed;
  }
`;

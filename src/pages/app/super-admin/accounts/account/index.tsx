import { useWindowSize } from '@/hooks/use-window-size';
import colors from '@/styles/colors';
import { IAccountPricing } from '@/types/pricing.model';
import { IUserStatus } from '@/types/user-status.model';
import { handleError } from '@/utils';
import { Alert, Button, Col, Form, Row, Spin, message } from 'antd';
import Axios, { AxiosResponse } from 'axios';
import moment from 'moment';
import 'moment-timezone';
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useLocation, useParams } from 'react-router-dom';
import styled from 'styled-components';
import { IIacAccount } from '../../iac/types/iac-account.types';
import AbsoluteYouCore from './components/AbsoluteYouCore';
import Account from './components/Account';
import AccountManager from './components/AccountManager';
import AccountMrr from './components/AccountMrr';
import Actions from './components/Actions';
import Activity from './components/Activity';
import Basics from './components/Basics';
import Billing from './components/Billing';
import Bills from './components/Bills';
import CreditNotes from './components/CreditNotes';
import Department from './components/Department';
import Interim from './components/Interim';
import ModalAccountCreated from './components/ModalAccountCreated';
import ModalInvalidVatConsent from './components/ModalInvalidVatConsent';
import Notes, { NotesRef } from './components/Notes';
import SSA from './components/SSA';
import Stats from './components/Stats';
import Theme from './components/Theme';
moment.tz.setDefault('Atlantic/Reykjavik');

interface Props {
  className?: string;
  role?: string;
}

const AppSuperAdminAccountPage: React.FC<Props> = ({ className, role }) => {
  const { accountId, departmentId } = useParams() as any;
  const [form] = Form.useForm();
  const [formHasChanged, setFormHasChanged] = useState<boolean>(false);
  const [loadingCurrentSettings, setLoadingCurrentSettings] = useState<boolean>(false);
  const [currentSettings, setCurrentSettings] = useState<Partial<IAdminAccountSettings>>({});
  const [pricingRefreshTrigger, setPricingRefreshTrigger] = useState(0);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [newDepartmentValues, setNewDepartmentValues] = useState<any>(null);
  const [statuses, setStatuses] = useState<IUserStatus[]>([]);
  const { t } = useTranslation(undefined, { useSuspense: true });
  const history = useHistory();
  const location = useLocation();
  const { windowSize } = useWindowSize();
  const [valid, setValid] = useState(false);
  const [formatValid, setFormatValid] = useState(false);
  const [modalInvalidVatVisible, setModalInvalidVatVisible] = useState(false);
  const [forceInvalidVat, setForceInvalidVat] = useState(false);
  const [modalAccountCreatedVisible, setModalAccountCreatedVisible] = useState(false);
  const [na, setNa] = useState<boolean>(false);
  const [newAccountPricing, setNewAccountPricing] = useState<any>(null);
  const [prefillOfferId, setPrefillOfferId] = useState<string | null>(null);
  const [prefillDepartmentAddress, setPrefillDepartmentAddress] = useState<string | null>(null);
  const [accountNotes, setAccountNotes] = useState<any[]>([]);
  const notesRef = useRef<NotesRef>(null);

  useEffect(() => {
    setFormHasChanged(true);
  }, [na]);

  useEffect(() => {
    let mounted = true;
    const cancelTokenSource = Axios.CancelToken.source();
    form.resetFields();
    setFormHasChanged(false);
    setNewDepartmentValues(null);
    setFormatValid(false);
    setValid(false);
    setModalInvalidVatVisible(false);
    if (accountId === 'new') {
      setNewAccountPricing(null);
      return;
    }
    setLoadingCurrentSettings(true);
    Axios.get(`${process.env.REACT_APP_API_URL}/v3/super-admin/accounts/${accountId}`, {
      params: {
        departmentId: departmentId !== 'new' ? departmentId : null,
      },
    })
      .then(({ data }) => {
        if (mounted) {
          const formatted = {
            ...data,
            trialDate: data?.trialDate ? moment.unix(data.trialDate!) : null,
            invoiceDate: data?.invoiceDate ? moment.unix(data.invoiceDate!) : null,
            first_invoice: data?.first_run_date ? moment.unix(data?.first_run_date) : null,
            next_invoice: data?.next_run_date ? moment.unix(data?.next_run_date) : null,
            department: {
              ...data?.department,
              ['search-input']: data?.department?.fullAddress,
              interim: {
                ...data.department?.interim,
                active_confirmation_email:
                  data.department?.interim && data.department?.interim.active_confirmation_email == 1 ? true : false,
                grouped_confirmation_email:
                  data.department?.interim && data.department?.interim.grouped_confirmation_email == 1 ? true : false,
                status_confirmation_email:
                  data.department?.interim && data.department?.interim.status_confirmation_email
                    ? data.department?.interim.status_confirmation_email.split(',')
                    : undefined,
              },
            },
            account: {
              ...data.account,
              trial_end_date: data.account.trial_end_date ? moment(data.account.trial_end_date) : null,
              churnDate: data.account.churnDate ? moment(data.account.churnDate) : null,
            },
          };
          setCurrentSettings(formatted);
          form.setFieldsValue(formatted);
          setAccountNotes(data.accountNotes || []);
          if (data.billing.na) {
            setNa(data.billing.na);
          }
          setLoadingCurrentSettings(false);
        }
      })
      .catch((error) => {
        if (!Axios.isCancel(error)) {
          console.log(error);
        }
        if (mounted) {
          setLoadingCurrentSettings(false);
        }
      });

    return () => {
      mounted = false;
      cancelTokenSource.cancel();
    };
  }, [location.pathname]);

  console.log(currentSettings);

  useEffect(() => {
    const fromOffer = new URLSearchParams(location.search).get('fromOffer');
    if (accountId !== 'new' || !fromOffer) {
      setPrefillOfferId(null);
      setPrefillDepartmentAddress(null);
      return;
    }
    setPrefillOfferId(fromOffer);
    setLoadingCurrentSettings(true);
    Axios.get(`${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/offers/${fromOffer}/account-prefill`)
      .then(({ data }) => {
        form.setFieldsValue({
          accountType: data.accountType,
          salesId: data.salesId,
          customerSuccessId: data.customerSuccessId,
          account: { ...data.account },
          billing: { ...data.billing },
          department: { ...data.department, ['search-input']: data.department?.fullAddress },
        });
        setNa(!!data.billing?.na);
        setCurrentSettings((prev) => ({
          ...prev,
          accountType: data.accountType,
          billing: data.billing,
          department: data.department,
          ...data.hubspot,
          hubspot_contact_id: data.account?.hubspot_contact_id,
          hubspot_company_id: data.account?.hubspot_company_id,
        }));
        setNewAccountPricing(data.pricing);
        setPrefillDepartmentAddress(data.department?.fullAddress || null);
        if (data.vatConflict?.exists) {
          message.error(
            `Un compte actif existe déjà avec ce numéro de TVA${
              data.vatConflict.company ? ` (${data.vatConflict.company})` : ''
            }.`,
            8,
          );
        }
      })
      .catch(handleError)
      .finally(() => setLoadingCurrentSettings(false));
  }, [location.search, accountId]);

  const onCreateAccount = (data: any, params: any) => {
    Axios.post(`${process.env.REACT_APP_API_URL}/v3/operations/create-account`, data, {
      params: {
        ...params,
        accountId: accountId !== 'new' ? accountId : null,
      },
    })
      .then((response) => {
        onFinishSuccess(response);
        const { accountId, departmentId } = response.data;
        history.replace(`/app/super-admin/accounts/${accountId}/${departmentId}`);
        setModalAccountCreatedVisible(true);
      })
      .catch(onFinishError);
  };

  const onFinish = (values: any) => {
    if (values.accountType == 'CHURN' && currentSettings.accountType !== 'CHURN' && accountNotes.length === 0) {
      message.error('You must add an internal note before switching to CHURN!');
      return;
    }
    if (
      departmentId === 'new' &&
      accountId !== 'new' &&
      currentSettings.posQuotaScope === 'departments' &&
      currentSettings.posQuota != null &&
      (currentSettings.departmentCount ?? 0) >= currentSettings.posQuota
    ) {
      message.error(
        `Quota point-of-sale atteint : ce compte utilise déjà ${currentSettings.departmentCount ?? 0} department(s) ` +
          `sur ${currentSettings.posQuota} licence(s) point-of-sale. Impossible d'ajouter un department.`,
      );
      return;
    }
    if (values.billing && values.billing.vatNumber) {
      values.billing.vatNumber = values.billing.vatNumber.replace(/[^a-zA-Z0-9]/g, '');
    }
    setIsSaving(true);
    Axios.get(`${process.env.REACT_APP_API_URL}/v3/operations/check-vat`, {
      params: {
        countryCode: values.billing.country,
        vatNumber: values.billing.vatNumber,
      },
    }).then(({ data: res }) => {
      const { valid, format_valid } = res;
      if (
        (!valid || !format_valid) &&
        !forceInvalidVat &&
        values.billing.vatNumber !== currentSettings.billing?.vatNumber &&
        !na
      ) {
        setModalInvalidVatVisible(true);
        setIsSaving(false);
        return;
      }
      const pendingNote = notesRef.current?.getNoteAndClear() || '';
      const data = {
        ...values,
        accountNote: pendingNote || undefined,
        trialDate: values?.trialDate?.unix(),
        invoiceDate: values?.invoiceDate?.unix(),
        first_invoice: values.first_invoice ? moment(values.first_invoice).format('YYYY-MM-DD') : undefined,
        next_invoice: values.next_run_date ? moment(values.next_run_date).format('YYYY-MM-DD') : undefined,
        department: {
          ...values.department,
          ['search-input']: values?.department?.fullAddress,
          constraintId: values?.department?.constraintId || null,
          // dimonaId: values?.department?.dimonaId?.replaceAll('-', ''),
        },
        billing: {
          ...values.billing,
          vatNumber: na ? null : values.billing.vatNumber,
          na: na ? na : false,
        },
        account: {
          ...values.account,
          trial_end_date: values.account.trial_end_date
            ? values.account.trial_end_date.format('YYYY-MM-DD')
            : undefined,
          churnDate: values.account.churnDate ? values.account.churnDate.clone().format('YYYY-MM-DD') : undefined,
        },
      };

      if (departmentId !== 'new') {
        Axios.patch(`${process.env.REACT_APP_API_URL}/v3/super-admin/accounts/${accountId}`, data, {
          params: {
            departmentId,
          },
        })
          .then(onFinishSuccess)
          .catch(onFinishError)
          .finally(() => {
            setForceInvalidVat(false);
            setFormatValid(false);
            setValid(false);
            setFormHasChanged(false);
          });
      } else {
        if (accountId === 'new' && !newAccountPricing) {
          message.error('Veuillez configurer le pricing (bouton "Setup pricing") avant de créer le compte.');
          setIsSaving(false);
          return;
        }
        onCreateAccount(
          { ...data, offerId: prefillOfferId || undefined, ...(newAccountPricing && { pricing: newAccountPricing }) },
          {},
        );
      }
    });
  };

  const onFinishSuccess = (response: AxiosResponse<any>) => {
    const { data } = response;
    const formatted = {
      ...data,
      trialDate: data?.trialDate ? moment.unix(data.trialDate!) : null,
      invoiceDate: data?.invoiceDate ? moment.unix(data.invoiceDate!) : null,
      department: {
        ...data?.department,
        ['search-input']: data?.department?.fullAddress,
        interim: {
          ...data.department?.interim,
          active_confirmation_email:
            data.department.interim && data.department.interim.active_confirmation_email == 1 ? true : false,
          grouped_confirmation_email:
            data.department.interim && data.department.interim.grouped_confirmation_email == 1 ? true : false,
          status_confirmation_email:
            data.department?.interim && data.department?.interim.status_confirmation_email
              ? data.department?.interim.status_confirmation_email.split(',')
              : undefined,
        },
      },
      account: {
        ...data.account,
        absoluteyou_core_key: data.account?.absoluteyou_core_key
          ? data.account.absoluteyou_core_key
          : 'OWIzODQ2ZjgxZTYzOTM3Y2Y0NGIxYTNj',
        absoluteyou_core_pc: 176,
        churnDate: data?.account?.churnDate ? moment(data?.account?.churnDate) : null,
      },
    };
    setCurrentSettings(formatted);
    form.setFieldsValue(formatted);
    if (data.accountNotes) {
      setAccountNotes(data.accountNotes);
    }
    setIsSaving(false);
    setFormHasChanged(false);
  };

  const onFinishError = (error: any) => {
    handleError(error);
    setIsSaving(false);
  };

  const onReset = () => {
    form.setFieldsValue({
      ...currentSettings,
      trialDate: currentSettings?.trialDate ? moment.unix(currentSettings.trialDate!) : null,
      invoiceDate: currentSettings?.invoiceDate ? moment.unix(currentSettings.invoiceDate!) : null,
      department: {
        ...currentSettings?.department,
        ['search-input']: currentSettings?.department?.fullAddress,
        interim: {
          ...currentSettings.department?.interim,
          active_confirmation_email: currentSettings.department?.interim.active_confirmation_email == 1 ? true : false,
          grouped_confirmation_email:
            currentSettings.department?.interim.grouped_confirmation_email == 1 ? true : false,
          status_confirmation_email: currentSettings.department?.interim.status_confirmation_email
            ? JSON.parse(currentSettings.department?.interim.status_confirmation_email)
            : undefined,
        },
      },
      account: {
        ...currentSettings.account,
        absoluteyou_core_key: currentSettings.account?.absoluteyou_core_key
          ? currentSettings.account.absoluteyou_core_key
          : 'OWIzODQ2ZjgxZTYzOTM3Y2Y0NGIxYTNj',
      },
    });
    if (currentSettings.billing?.na) {
      setNa(currentSettings.billing?.na);
    }
    setFormHasChanged(false);
  };

  useEffect(() => {
    if (departmentId !== 'new') {
      Axios.get(`${process.env.REACT_APP_API_URL}/v3/super-admin/statuses/${departmentId}`)
        .then(({ data }) => {
          setStatuses(data);
        })
        .catch((err) => {
          if (err && err.response && err.response.data && err.response.data.errors) {
            message.error(Object.values(err.response.data.errors).flat(1)[0]);
          }
        });
    }
  }, []);

  const addingDepartment = accountId !== 'new' && departmentId === 'new';
  const departmentQuotaReached =
    addingDepartment &&
    currentSettings.posQuotaScope === 'departments' &&
    currentSettings.posQuota != null &&
    (currentSettings.departmentCount ?? 0) >= currentSettings.posQuota;

  return (
    <Spin spinning={loadingCurrentSettings}>
      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        onValuesChange={() => setFormHasChanged(true)}
        size="large"
        className={className}
      >
        <h1>Account</h1>
        {departmentQuotaReached && (
          <Alert
            type="error"
            showIcon
            style={{ marginBottom: 20 }}
            message="Quota point-of-sale atteint"
            description={`Ce compte utilise déjà ${currentSettings.departmentCount ?? 0} / ${
              currentSettings.posQuota
            } department(s) autorisé(s). Impossible d'ajouter un nouveau department.`}
          />
        )}
        <Row gutter={[20, 30]}>
          <Col span={windowSize.innerWidth > 900 ? 12 : 24}>
            <Theme form={form} department={currentSettings?.department} />
          </Col>
          <Col span={windowSize.innerWidth > 900 ? 6 : 24}>
            <Stats currentSettings={currentSettings} />
          </Col>
          <Col span={windowSize.innerWidth > 900 ? 6 : 24}>
            <Actions form={form} currentSettings={currentSettings} setCurrentSettings={setCurrentSettings} />
          </Col>
        </Row>
        <div className="columns">
          <div>
            <Notes ref={notesRef} accountId={accountId} notes={accountNotes} onNotesUpdated={setAccountNotes} />
            <Billing
              form={form}
              setFormatValid={setFormatValid}
              setValid={setValid}
              setModalInvalidVatVisible={setModalInvalidVatVisible}
              na={na}
              setNa={setNa}
            />
            <Department form={form} prefillAddress={prefillDepartmentAddress} />
            <AccountMrr accountId={accountId} />
            {role === 'SUPER-ADMIN' && departmentId !== 'new' && <Bills />}
            {role === 'SUPER-ADMIN' && departmentId !== 'new' && <CreditNotes />}
          </div>
          <div>
            {role === 'SUPER-ADMIN' && (
              <Account
                form={form}
                currentSettings={currentSettings}
                setCurrentSettings={setCurrentSettings}
                onPricingSuccess={() => setPricingRefreshTrigger((k) => k + 1)}
                onSavePricingForNewAccount={setNewAccountPricing}
                newAccountPricing={newAccountPricing}
                seedFromOfferId={prefillOfferId}
              />
            )}
            {role === 'SUPER-ADMIN' && (
              <AccountManager
                form={form}
                currentSettings={currentSettings}
                setCurrentSettings={setCurrentSettings}
                setFormHasChanged={setFormHasChanged}
                isCreateMode={accountId === 'new'}
              />
            )}
            <Basics form={form} currentSettings={currentSettings} />
            {role === 'SUPER-ADMIN' && <SSA currentSettings={currentSettings} />}
            {/* <Dimona currentSettings={currentSettings} /> */}
            <Interim currentSettings={currentSettings} statuses={statuses} />
            <AbsoluteYouCore form={form} currentSettings={currentSettings} />
            {role === 'SUPER-ADMIN' && departmentId !== 'new' && <Activity />}
          </div>
        </div>
        <Form.Item className={`actions ${formHasChanged ? 'active' : ''}`}>
          <Button
            loading={isSaving}
            disabled={departmentQuotaReached}
            type="primary"
            htmlType="submit"
            style={{ marginRight: '10px' }}
          >
            {t('GLOBAL.SAVE')}
          </Button>
          <Button type="default" className="grey" onClick={onReset}>
            {t('GLOBAL.CANCEL')}
          </Button>
        </Form.Item>
      </Form>
      <ModalAccountCreated visible={modalAccountCreatedVisible} setVisible={setModalAccountCreatedVisible} />
      <ModalInvalidVatConsent
        visible={(!formatValid || !valid) && modalInvalidVatVisible}
        setValid={setValid}
        setFormatValid={setFormatValid}
        setVisible={setModalInvalidVatVisible}
        forceInvalidVat={forceInvalidVat}
        setForceInvalidVat={setForceInvalidVat}
      />
    </Spin>
  );
};

export default styled(AppSuperAdminAccountPage)`
  padding: 35px 30px;
  .ant-row {
    margin-bottom: 20px;
  }
  .columns {
    display: flex;
    height: fit-content;
    > div {
      h3 {
        color: ${colors.green};
        font-weight: 800;
        font-size: 16px;
        line-height: 14px;
      }
      width: 100%;
      height: fit-content;
      &:nth-child(n + 2) {
        margin-left: 20px;
        display: flex;
      }
      flex-direction: column;
      > div {
        height: fit-content;
        &:nth-child(n + 2) {
          margin-top: 20px;
        }
      }
    }
  }

  > .actions {
    position: fixed;
    width: calc(100% - 20px);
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

  @media screen and (max-width: 768px) {
    .columns {
      flex-direction: column;

      > div {
        &:nth-child(n + 2) {
          margin-left: 0;
          margin-top: 20px;
        }
      }
    }

    * .card-shadow {
      padding: 25px;
    }
  }
`;

export interface IAdminAccountSettings {
  created_at?: number | null;
  posQuota?: number | null;
  posQuotaScope?: 'sections' | 'departments' | null;
  departmentCount?: number | null;
  account: {
    absoluteyou_core_id: string | null;
    absoluteyou_core_key: string | null;
    absoluteyou_core_pc?: string | number | null;
    absoluteyou_additional_pcs?: (string | number)[] | null;
  };
  accountId: string;
  departmentId: string;
  resourceId: string;
  accountType: 'LEAD' | 'CREDIT_CARD' | 'OFFLINE' | 'INACTIVE' | 'FREE' | 'PAID' | 'BLOCKED' | 'LEAD_EXPIRED' | 'CHURN';
  trialDate: number;
  accountNotes?: { id: number; note: string; created_at: string | null; author_email: string | null }[];
  invoiceDate: number;
  first_run_date?: number | null;
  next_run_date?: number | null;
  hasPaymentMethod?: number | null;
  billing: {
    country: string;
    vatNumber: string;
    na: boolean;
    companyName: string;
    address: string;
    city: string;
    zip: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  department?: {
    companyName: string;
    shortCode: string;
    address: string;
    fullAddress: string;
    zip: string;
    country: string;
    city: string;
    lat: number;
    lng: number;
    currency: string;
    timezone: string;
    userCategorieName: string;
    phone: string;
    enableDimona: boolean;
    clockingOnly: boolean;
    clocking: boolean;
    enableSms: boolean;
    constraintId: string;
    onss: string;
    dimonaId: string;
    nissMapping: string;
    senderNumber: string;
    dimonaLogin: string;
    departmentLogo: string;
    posLogo: string;
    primaryColor: string;
    secondaryColor: string;
    demoContent: boolean;
    stats: IIacAccount;
    interim: {
      active_confirmation_email: number;
      update_confirmation_email: string | null;
      status_confirmation_email: string | null;
      addressfield_confirmation_email: number;
      grouped_confirmation_email: number;
    };
    dimonaKeyId: 3 | 4;
  };
  constraints: {
    id: string;
    name: string;
  }[];
  subscribeDate: number;
  pricing?: IAccountPricing[];
}

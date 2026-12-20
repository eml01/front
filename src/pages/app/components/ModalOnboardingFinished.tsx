import { setToken } from '@/actions';
import AuthContext from '@/context';
import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { IAccountPricing } from '@/types/pricing.model';
import { formatPrice, handleError } from '@/utils';
import { Elements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { Button, Divider, Form, Modal, Select, Spin } from 'antd';
import axios from 'axios';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router';
import styled from 'styled-components';
import { store as manageStore } from '../hours/manage/redux/store';
import CheckoutForm from '../settings/billing/payment-details/CheckoutForm';
import ModalOpenInvoices from './ModalOpenInvoices';

const { Option } = Select;
interface Props {
  className?: string;
  visible: boolean;
}

const ModalOnboardingFinished: React.FC<Props> = ({ className, visible }) => {
  const { t, i18n } = useTranslation(undefined, { useSuspense: true });
  const {
    state: { activeDepartmentId, departments, loadingDepartments, activeDepartment },
    dispatch: appContextDispatch,
  } = useContext(AppContext);
  const {
    dispatch: authContextDispatch,
    state: { impersonate },
  } = useContext(AuthContext);
  const [modalVisible, setModalVisible] = useState<boolean>(visible);
  const [loading, setLoading] = useState<boolean>(false);
  const [showInvoices, setShowInvoices] = useState<boolean>(false);
  const history = useHistory();

  const [changingPaymentMethod, setChangingPaymentMethod] = useState<boolean>(false);
  const [stripePromise, setStripePromise] = useState<any>(null);
  const [clientSecret, setClientSecret] = useState<string>('');

  const myDepartments = departments?.filter((department) => department.role !== 'USER');

  const onboarding_finished_day = moment(activeDepartment?.onboardingFinishedDate).add(3, 'days').unix();
  const current_day = moment().unix();
  const more_than_3_days =
    current_day >= onboarding_finished_day && activeDepartment?.accountType == 'ONBOARDING FINISHED';

  useEffect(() => {
    if (modalVisible && !stripePromise) {
      setStripePromise(loadStripe(process.env.REACT_APP_STRIPE_KEY!));
    }
  }, [modalVisible]);

  useEffect(() => {
    setModalVisible(activeDepartment?.accountType == 'ONBOARDING FINISHED');
  }, [history.location.pathname, activeDepartment]);

  const handleDepartmentChange = (value: string) => {
    if (value && activeDepartmentId !== value) {
      const department = departments?.find((x) => x.id === value);
      if (department) {
        appContextDispatch({
          type: 'SET_ACTIVE_DEPARTMENT',
          payload: department?.id,
        });
        authContextDispatch({
          type: 'SET_TRIAL_END_DATE',
          payload: department?.trialEndDate || null,
        });
        authContextDispatch({
          type: 'SET_BLOCKED',
          payload: department?.accountType === 'BLOCKED' ? true : false,
        });
        history.push('/app/dashboard');
      }
    }
  };

  const handleLogout = () => {
    const accessToken = localStorage.getItem('accessToken');
    if (impersonate && accessToken) {
      sessionStorage.removeItem('impersonateToken');
      history.push('/app');
      setToken(authContextDispatch, accessToken);
    } else {
      history.push('/app');
      localStorage.clear();
      manageStore.dispatch({
        type: 'RESET',
      });
      authContextDispatch({
        type: 'RESET',
      });
      appContextDispatch({
        type: 'RESET',
      });
    }
  };

  const onModalCancel = () => {
    if (!more_than_3_days) {
      setModalVisible(false);
    }
  };

  const createPaymentIntent = (force: boolean = false) => {
    setLoading(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/billing/stripe/create-setup-intent`, {
        params: {
          departmentId: activeDepartmentId,
        },
      })
      .then(({ data }) => {
        setClientSecret(data.clientSecret);
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const onChangePayementMethod = () => {
    setChangingPaymentMethod(true);
    createPaymentIntent();
  };

  const [loadingPricing, setLoadingPricing] = useState<boolean>(false);
  const [pricing, setPricing] = useState<IAccountPricing[]>([]);
  const [onNewPricing, setOnNewPricing] = useState<boolean>(false);
  const [packs, setPacks] = useState<
    { id: number; name: string; price: number | null; priceFormatted: string | null }[]
  >([]);
  const [currentPackId, setCurrentPackId] = useState<number | null>(null);

  useEffect(() => {
    if (!activeDepartmentId) return;
    setLoadingPricing(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/billing/plans`, {
        params: { departmentId: activeDepartmentId },
      })
      .then(({ data }) => {
        const cp = data.currentPricing;
        setOnNewPricing(cp?.onNewPricing ?? false);
        if (cp?.onNewPricing) {
          setPacks(data.packs ?? []);
          setCurrentPackId(cp.currentPackId ?? null);
        } else {
          setPricing(data.oldPricing ?? []);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingPricing(false));
  }, [activeDepartmentId]);

  return (
    <Modal
      className={className}
      width={750}
      forceRender={true}
      visible={modalVisible}
      footer={null}
      onCancel={onModalCancel}
      closable={!more_than_3_days}
      maskClosable={!more_than_3_days}
    >
      <h1 style={{ color: colors.green }}>{t('ACCOUNT.MODAL_ONBOARDING_FINISHED.TITLE')}</h1>
      <p style={{ whiteSpace: 'pre-wrap', fontWeight: 'bold', margin: 0 }}>
        {t('ACCOUNT.MODAL_ONBOARDING_FINISHED.CONTENT')}
      </p>
      {loadingPricing && <Spin style={{ margin: '10px 0' }} />}
      {!loadingPricing && !onNewPricing && pricing.length > 0 && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            border: `1px solid ${colors.greyLight}`,
            borderRadius: 10,
            marginTop: 10,
            padding: 5,
          }}
        >
          {pricing.map((p, i) => {
            // null = no override → fall back to catalogue price ; 0 = real override (free)
            const effective = p.special_price !== null && p.special_price !== undefined ? p.special_price : (p.price ?? 0);
            return (
              <span key={i}>
                <span style={{ fontWeight: 'bold' }}>{formatPrice(effective / 100)}</span>
                <span> - {p.desc}</span>
              </span>
            );
          })}
          <div style={{ marginTop: 10, fontWeight: 'bold', fontSize: 14 }}>
            <span>
              {t('GLOBAL.TOTAL')}:{' '}
              {formatPrice(
                pricing.reduce((value, p) => {
                  const eff = p.special_price !== null && p.special_price !== undefined ? p.special_price : (p.price ?? 0);
                  return value + (p.yearly ? eff * 12 * 0.85 : eff);
                }, 0) / 100,
              )}
              {pricing.find((p: IAccountPricing) => p.yearly) ? `/${t('GLOBAL.YEAR')}` : `/${t('GLOBAL.MONTH')}`}
            </span>
          </div>
        </div>
      )}
      {!loadingPricing && onNewPricing && packs.length > 0 && (
        <div
          style={{
            display: 'flex',
            gap: 10,
            marginTop: 10,
            justifyContent: 'center',
            flexWrap: 'wrap',
          }}
        >
          {packs.map((pack) => {
            const isCurrent = pack.id === currentPackId;
            return (
              <div
                key={pack.id}
                style={{
                  border: isCurrent ? `2px solid ${colors.green}` : `1px solid ${colors.greyLight}`,
                  borderRadius: 10,
                  padding: '12px 16px',
                  minWidth: 120,
                  textAlign: 'center',
                  background: isCurrent ? '#f0faf4' : '#fff',
                }}
              >
                {isCurrent && (
                  <div
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      color: colors.green,
                      textTransform: 'uppercase',
                      marginBottom: 4,
                    }}
                  >
                    {t('SETTINGS.BILLING.PLANS.CURRENT')}
                  </div>
                )}
                <div style={{ fontWeight: 700, fontSize: 15, textTransform: 'capitalize' }}>{pack.name}</div>
                {pack.price != null ? (
                  <div style={{ fontSize: 13, color: colors.grey }}>
                    {pack.priceFormatted} / {t('GLOBAL.MONTH').toLowerCase()}
                  </div>
                ) : (
                  <div style={{ fontSize: 12, color: colors.grey }}>{t('SETTINGS.BILLING.PLANS.CONTACT_SALES')}</div>
                )}
              </div>
            );
          })}
        </div>
      )}
      {!changingPaymentMethod ? (
        <Button
          loading={loading}
          type="primary"
          size="large"
          onClick={onChangePayementMethod}
          style={{ margin: '15px 0', alignSelf: 'center' }}
        >
          {t('ACCOUNT.MODAL_BLOCKED_ACCOUNT.BUTTON')}
        </Button>
      ) : (
        <>
          {stripePromise && clientSecret ? (
            <>
              <Button
                type="link"
                onClick={() => setChangingPaymentMethod(false)}
                style={{ textAlign: 'left', paddingLeft: 20, marginRight: 'auto' }}
              >
                {'< '}
                {t('GLOBAL.BACK')}
              </Button>
              <Elements stripe={stripePromise} options={{ clientSecret, locale: i18n.language as any }}>
                <CheckoutForm
                  setupLoading={loading}
                  style={{ width: '100%', paddingTop: 10 }}
                  return_url="/app/dashboard?pm=true"
                />
              </Elements>
            </>
          ) : (
            <>
              {loading ? (
                <div
                  style={{
                    backgroundColor: '#FFF',
                    padding: 25,
                    borderRadius: 8,
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Spin spinning={loading} />
                </div>
              ) : null}
            </>
          )}
        </>
      )}
      {myDepartments?.length > 1 && (
        <Form layout="vertical">
          <Divider />
          <Form.Item label={t('FORMS.ACCOUNT_PLACEHOLDER')}>
            <Select
              getPopupContainer={(trigger) => trigger}
              disabled={loadingDepartments}
              loading={loadingDepartments}
              placeholder={t('FORMS.ACCOUNT_PLACEHOLDER')}
              onChange={handleDepartmentChange}
            >
              {myDepartments?.map((department) => {
                const { id, company } = department;
                return (
                  <Option key={`dept_${id}`} value={`${id}`}>
                    {company}
                  </Option>
                );
              })}
            </Select>
          </Form.Item>
        </Form>
      )}
      <Button danger size="large" style={{ width: '100%' }} onClick={handleLogout}>
        {t('GLOBAL.LOGOUT')}
      </Button>
      {visible && <ModalOpenInvoices visible={showInvoices} onClose={() => setShowInvoices(false)} />}
    </Modal>
  );
};

export default styled(ModalOnboardingFinished)`
  .ant-modal-body {
    padding-top: 50px;
    text-align: center;
    h1 {
      font-weight: 600;
      margin-bottom: 20px;
    }
  }
`;

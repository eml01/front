import { showsPendingCollaborators } from '@/lib/pendingCollaborators';
import { client } from '@/ReactQueryProvider';
import Error404 from '@/components/Error404';
import SSpin from '@/components/SSpin';
import { AiAgentWidget } from '@/components/ai-agent';
import { useShyftieRoleAccess } from '@/components/ai-agent/useShyftieRoleAccess';
import DimonaCertificateGate from '@/components/dimona-certificate';
import { NpsWidget } from '@/components/nps-widget';
import V4Announcement from '@/components/v4-announcement/V4Announcement';
import V4Banner from '@/components/v4-announcement/V4Banner';
import AuthContext, { InitialStateType as AuthInitialStateType } from '@/context';
import { useAppState } from '@/hooks/use-app-state';
import { useAuthState } from '@/hooks/use-auth-state';
import { useCountries } from '@/hooks/use-countries';
import { useEvents } from '@/hooks/use-events';
import ContainerView from '@/layouts/ContainerView';
import { setMatomoDepartment } from '@/lib/matomo';
import { identifyUser } from '@/lib/posthog';
import ModalTrialOver from '@/pages/app/components/ModalTrialOver';
import { getTags } from '@/pages/app/components/api';
import { setSentryIdentity } from '@/sentry';
import { IDepartment } from '@/types/department.model';
import { FeaturesContext } from '@/types/features-context.model';
import { IFeature } from '@/types/features.model';
import { IQuotaCustomTemplate } from '@/types/insights/quota-custom-template.model';
import { IQuotaCustom } from '@/types/insights/quota-custom.model';
import { IQuotaTemplateDetail } from '@/types/insights/quota-template-detail.model';
import { IQuotaTemplate } from '@/types/insights/quota-template.model';
import { ISection } from '@/types/section.model';
import { IUser } from '@/types/user.model';
import {
  handleError,
  hasFeature,
  hasGroup,
  isAdmin,
  isClockingAccount,
  isCountry,
  isNullOrUndefined,
  isTrial,
  now,
} from '@/utils';
import { message } from 'antd';
import axios from 'axios';
import { Crisp } from 'crisp-sdk-web';
import moment from 'moment';
import 'moment/locale/es';
import 'moment/locale/fr';
import 'moment/locale/nl';
import React, { lazy, Suspense, useContext, useEffect, useReducer, useState } from 'react';
import TagManager from 'react-gtm-module';
import { useTranslation } from 'react-i18next';
import { Redirect, Route, Switch, useRouteMatch } from 'react-router-dom';
import styled from 'styled-components';
import Clockings from './clockings';
import BugTicketButton from './components/BugTicketButton';
import Content from './components/Content';
import Header from './components/Header';
import HeaderSmall from './components/HeaderSmall';
import ImpersonateBar from './components/ImpersonateBar';
import ModalAccountBlocked from './components/ModalAccountBlocked';
import ModalAccountDisabled from './components/ModalAccountDisabled';
import ModalOnboardingFinished from './components/ModalOnboardingFinished';
import ModalOutsourceIntro from './components/ModalOutsourceIntro';
import ModalTrial from './components/ModalTrial';
import PaymentRiskStrip from './components/PaymentRiskStrip';
import TermsModal from './components/TermsModal';
import TrialStrip from './components/TrialStrip';
import WelcomeModal from './components/WelcomeModal';
import AppContext, { getInitialState } from './context';
import Default from './dashboard/Default';
import AppDocumentsPage from './documents';
import AppHoursPage from './hours';
import AppHoursClockingValidationPage from './hours/clocking-validation';
import AppLogsPage from './logs';
import AppPayrollPage from './payroll';
import { canAccessPayroll } from './payroll/levels';
import reducer from './reducer';
import AppReportsPage from './reports';
import AppSettingsPage from './settings';
import SmartAnalyticsPage from './smart-analytics';
import AppTeamPage from './team';

// Confetti import
import { useWindowSize } from '@/hooks/use-window-size';
import { FeatureGroup, FeatureSlug } from '@/types/feature-slugs.generated';
import { trim } from 'lodash';
import Confetti from 'react-confetti';
import ModalTrialVerifyData from './components/ModalTrialVerifyData';
import ConversationsPage from './conversations';
import { ConversationProvider } from './conversations/ConversationContext';

const AppSuperAdminPage = lazy(() => import('./super-admin'));

moment.updateLocale('fr', {
  months: [
    'Janvier',
    'F\u00E9vrier',
    'Mars',
    'Avril',
    'Mai',
    'Juin',
    'Juillet',
    'Ao\u00FBt',
    'Septembre',
    'Octobre',
    'Novembre',
    'D\u00E9cembre',
  ],
  monthsShort: [
    'Janv.',
    'F\u00E9vr.',
    'Mars',
    'Avr.',
    'Mai',
    'Juin',
    'Juil.',
    'Ao\u00FBt',
    'Sept.',
    'Oct.',
    'Nov.',
    'D\u00E9c.',
  ],
});

moment.updateLocale('es', {
  months: [
    'Enero',
    'Febrero',
    'Marzo',
    'Abril',
    'Mayo',
    'Junio',
    'Julio',
    'Agosto',
    'Septiembre',
    'Octubre',
    'Noviembre',
    'Diciembre',
  ],
  monthsShort: ['Ene.', 'Feb.', 'Mar.', 'Abr.', 'May.', 'Jun.', 'Jul.', 'Ago.', 'Sep.', 'Oct.', 'Nov.', 'Dic.'],
});

moment.updateLocale('nl', {
  months: [
    'Januari',
    'Februari',
    'Maart',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Augustus',
    'September',
    'Oktober',
    'November',
    'December',
  ],
  monthsShort: ['Jan.', 'Feb.', 'Mrt.', 'Apr.', 'Mei', 'Jun.', 'Jul.', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dec.'],
});

interface AppLayoutProps {
  className?: string;
  authState: AuthInitialStateType;
  children?: any;
}

const AppLayout: React.FC<AppLayoutProps> = ({ children, className, authState }) => {
  const { dispatch: appContextDispatch, activeDepartment, features } = useAppState();
  const { userDetails } = useAuthState();
  // L'Assistant IA de Shyftie : la feature ai-shyftie du client sur le nouveau pricing, l'app ai-coach
  // installée (marketplace_apps_account, lue par v3/get-features) sur l'ancien.
  // Et le rôle de la personne, que Paramètres › IA (V4) peut couper : collaborateurs off par défaut.
  const planHoldsShyftie = hasFeature(features, FeatureSlug.AI_SHYFTIE);
  const roleAllowed = useShyftieRoleAccess(activeDepartment?.id, planHoldsShyftie);
  const assistantEnabled = planHoldsShyftie && roleAllowed;

  useEvents({
    userId: userDetails?.id,
    activeDepartmentId: activeDepartment?.id,
    dispatch: appContextDispatch,
  });

  message.config({
    top: 35,
  });

  return (
    <div className={className}>
      {authState?.impersonate && <ImpersonateBar authState={authState} />}
      {authState?.impersonate && <BugTicketButton />}
      <V4Banner />
      <span className="header-full">
        <Header />
      </span>
      {activeDepartment?.accountType !== 'RGPD' && (
        <span className="header-small">
          <HeaderSmall />
        </span>
      )}
      <Content>
        <DimonaCertificateGate />
        {children}
      </Content>
      {/* Le drawer d'aide est dispo pour TOUS les comptes ; son onglet Assistant IA, avec la feature et un rôle autorisé. */}
      <AiAgentWidget aiEnabled={assistantEnabled} />
      <NpsWidget />
      <V4Announcement />
    </div>
  );
};

const AppLayoutStyled = styled(AppLayout)`
  width: 100%;
  min-height: 100vh;

  .header-small {
    display: none;
  }

  @media screen and (max-width: 900px) {
    .header-full {
      display: none;
    }

    .header-small {
      display: inline;
    }
  }
`;

const AppPage: React.FC = () => {
  const { path, url } = useRouteMatch();
  const { state: authContextState } = useContext(AuthContext);
  const [state, dispatch] = useReducer(reducer, getInitialState());
  const {
    activeDepartment,
    activeDepartmentId,
    activeSection,
    features,
    featuresContext,
    loadingFeatures,
    departments,
    badges,
  } = state;
  const { i18n, t } = useTranslation(undefined, { useSuspense: false });
  const [loadingFeaturesDone, setLoadingFeaturesDone] = useState(false);
  const [termsAknowledged, setTermsAknowledged] = useState(true);
  const { state: authState, dispatch: authContextDispatch } = useContext(AuthContext);
  const params = new URLSearchParams(window.location.search);
  const pm = params.get('pm');
  const linkedDepartmentId = params.get('departmentId');
  const [payementInfo, setPayementInfo] = useState<{
    pricePerUser: number;
    totalUsers: number;
    currency: string;
    paymentMethods: any[];
  } | null>(null);
  const [loadingPayementInfo, setLoadingPayementInfo] = useState<boolean>(false);

  // Confetti state
  const [showConfetti, setShowConfetti] = useState(false);

  const contextValue = {
    state,
    dispatch,
  };

  const { countries } = useCountries();

  useEffect(() => {
    // Check for trial_confetti in localStorage
    if (
      activeDepartment &&
      isTrial(activeDepartment) &&
      typeof window !== 'undefined' &&
      localStorage.getItem('trial_confetti') === 'true'
    ) {
      setShowConfetti(true);
      localStorage.removeItem('trial_confetti');
      // Hide confetti after a few seconds
      setTimeout(() => setShowConfetti(false), 5000);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    const { userDetails, impersonate } = authContextState;

    if (!mounted || !activeDepartment?.id || !userDetails || (features.old.length == 0 && features.new.length == 0)) {
      return;
    }

    const country = countries.find((country) => country.code == activeDepartment.countryCode);

    TagManager.dataLayer({
      dataLayer: {
        event: 'Message',
        userId: userDetails.id,
        username: userDetails.userName,
        firstname: userDetails.firstname,
        lastname: userDetails.lastname,
        email: userDetails.email,
        avatar: userDetails.picture,
        role: activeDepartment.role,
        userLang: userDetails.userLang,
        userhash: userDetails.userhash,
        accountId: activeDepartment.accountId,
        accountName: activeDepartment.accountCompany,
        accountType: activeDepartment.accountType,
        departmentId: activeDepartment.id,
        departmentName: activeDepartment.company,
        address: activeDepartment.fullAddress,
        clockings: activeDepartment.clockings,
        countryCode: activeDepartment.countryCode,
        country: country ? country.label : null,
        zip: activeDepartment.zip,
        currency: activeDepartment.currency,
        langcode: activeDepartment.userLanguageCode,
        dateCreated: activeDepartment.dateCreated
          ? moment(activeDepartment.dateCreated * 1000).format('DD/MM/YYYY HH:mm:ss')
          : null,
        phone: activeDepartment.phone,
        features,
        partner: activeDepartment.partner,
        paymentRisk: activeDepartment.paymentRisk,
        timezone: activeDepartment.timezone,
        support: activeDepartment.support,
        testAlone: activeDepartment.params?.testAlone,
        api_key: activeDepartment.apiKey,
        impersonate,
      },
    });

    if (process.env.REACT_APP_CRISP_WEBSITE_ID && !impersonate) {
      Crisp.configure(process.env.REACT_APP_CRISP_WEBSITE_ID, { locale: activeDepartment.userLanguageCode });
      Crisp.chat.hide();

      if (activeDepartment.landphone && activeDepartment.landphone !== '') {
        Crisp.user.setPhone(trim(activeDepartment.landphone));
      }
      if (userDetails.picture && userDetails.picture !== '') {
        Crisp.user.setAvatar(userDetails.picture);
      }
      if (userDetails.email && userDetails.email !== '') {
        Crisp.user.setEmail(userDetails.email);
      }
      if (userDetails.userName && userDetails.userName !== '') {
        Crisp.user.setNickname(userDetails.userName);
      }
      if (activeDepartment.accountCompany && activeDepartment.accountCompany !== '') {
        Crisp.user.setCompany(activeDepartment.accountCompany, {});
      }

      Crisp.session.setData({
        mainId: String(userDetails.id),
        userRecordId: String(activeDepartment.userRecordId),
        // Signed by V3 with mainId + departmentId: lets the support bot trust this identity
        crispIdentity: activeDepartment.crispIdentity || '',
        username: userDetails.userName || '',
        email: userDetails.email || '',
        avatar: userDetails.picture || '',
        role: activeDepartment.role || '',
        userLang: userDetails.userLang || '',
        userhash: userDetails.userhash || '',
        accountId: String(activeDepartment.accountId),
        accountType: activeDepartment.accountType || '',
        departmentId: String(activeDepartment.id),
        departmentName: activeDepartment.company || '',
        address: activeDepartment.fullAddress || '',
        countryCode: activeDepartment.countryCode || '',
        currency: activeDepartment.currency || '',
        langcode: activeDepartment.userLanguageCode || '',
        dateCreated: activeDepartment.dateCreated
          ? moment(activeDepartment.dateCreated * 1000).format('DD/MM/YYYY HH:mm:ss')
          : '',
        phone: activeDepartment.phone || '',
        partner: activeDepartment.partner || '',
        paymentRisk: activeDepartment.paymentRisk || '',
        timezone: activeDepartment.timezone || '',
        testAlone: activeDepartment.params?.testAlone || '',
        api_key: activeDepartment.apiKey || '',
        super_admin_url: `${process.env.REACT_APP_APP_URL}/app/super-admin/accounts/${activeDepartment.accountId}/${activeDepartment.id}`,
        impersonate: `${process.env.REACT_APP_APP_URL}/app/super-admin/impersonate?email=${userDetails.email}`,
        // the web app this chat comes from: V3 stores it on the conversation (the V4 app sets « V4 »)
        appVersion: 'V3',
      });
    }

    return () => {
      mounted = false;
    };
  }, [activeDepartment?.id && authContextState.userDetails, features]);

  // Analytics identity, kept in its own effect on purpose. The dataLayer effect above depends on
  // `features`, and only re-runs on a department switch because refetching them happens to hand it
  // a new object. The same person can be ADMIN on one account and USER on another, so a stale role
  // would mislabel everything they do until the features come back. This one declares exactly what
  // it reads, and fires as soon as the department changes rather than waiting on a round trip.
  useEffect(() => {
    const { userDetails } = authContextState;

    if (!activeDepartment?.id || !userDetails) {
      return;
    }

    identifyUser({
      userId: userDetails.id,
      role: activeDepartment.role,
      accountId: activeDepartment.accountId,
      accountName: activeDepartment.accountCompany,
      accountType: activeDepartment.accountType,
      departmentId: activeDepartment.id,
      departmentName: activeDepartment.company,
      countryCode: activeDepartment.countryCode,
      uiLanguage: userDetails.userLang,
      // The API sends a 0/1 flag, the property is a boolean.
      clockingsEnabled: !!activeDepartment.clockings,
      accountCreatedAt: activeDepartment.dateCreated ? moment(activeDepartment.dateCreated * 1000).toISOString() : null,
    });

    setSentryIdentity({
      userId: userDetails.id,
      email: userDetails.email,
      userName: userDetails.userName,
      uiLanguage: userDetails.userLang,
      role: activeDepartment.role,
      accountId: activeDepartment.accountId,
      accountName: activeDepartment.accountCompany,
      accountType: activeDepartment.accountType,
      departmentId: activeDepartment.id,
      departmentName: activeDepartment.company,
      countryCode: activeDepartment.countryCode,
      timezone: activeDepartment.timezone,
    });
  }, [activeDepartment?.id, activeDepartment?.role, authContextState.userDetails?.id]);

  // Traffic analytics counts which client uses this app. Keyed on the values, so a refetch of the
  // same department sends nothing new.
  useEffect(() => {
    if (!activeDepartment?.id) {
      return;
    }
    setMatomoDepartment({
      accountId: activeDepartment.accountId,
      accountName: activeDepartment.accountCompany,
      departmentId: activeDepartment.id,
      departmentName: activeDepartment.company,
    });
  }, [activeDepartment?.id, activeDepartment?.company, activeDepartment?.accountId, activeDepartment?.accountCompany]);

  useEffect(() => {
    if (!activeDepartment?.id || !activeDepartment?.scheduleParams?.shift_tags_enabled) {
      return;
    }

    // Set loading states to true
    dispatch({
      type: 'SET_LOADING_TAGS',
      payload: true,
    });

    client
      .fetchQuery({
        queryKey: ['get-tags', activeDepartment.id],
        queryFn: () => getTags(),
      })
      .then((data) => {
        dispatch({
          type: 'SET_TAGS',
          payload: data,
        });
        dispatch({
          type: 'SET_LOADING_TAGS',
          payload: false,
        });
      })
      .catch(() => {
        message.error(t('tags.fetch-failed-message'));
        dispatch({
          type: 'SET_LOADING_TAGS',
          payload: false,
        });
      });
  }, [activeDepartment]);

  // Catalog of installed outsource agencies for this department. Used by shift
  // pills, the agency dropdown and the agency badges on worker names. Kept out
  // of the tags effect above: that one bails out when shift_tags_enabled is
  // off, which has nothing to do with whether an agency is installed.
  useEffect(() => {
    if (!activeDepartment?.id) {
      dispatch({ type: 'SET_INSTALLED_AGENCIES', payload: [] });
      return;
    }

    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/installed-agencies`, {
        params: { departmentId: activeDepartment.id },
      })
      .then(({ data }) => {
        dispatch({
          type: 'SET_INSTALLED_AGENCIES',
          payload: Array.isArray(data) ? data : [],
        });
      })
      .catch(() => {
        dispatch({ type: 'SET_INSTALLED_AGENCIES', payload: [] });
      });
  }, [activeDepartment?.id]);

  useEffect(() => {
    if (loadingFeatures || !activeDepartment || !hasFeature(features, FeatureSlug.PERFORMANCE)) return;

    dispatch({
      type: 'SET_LOADING_QUOTA_TEMPLATES',
      payload: true,
    });
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/quotas/quota-templates`, {
        params: {
          departmentId: activeDepartment.id,
        },
      })
      .then(({ data }) => {
        dispatch({
          type: 'SET_QUOTA_TEMPLATES',
          payload: data
            .filter((item: IQuotaTemplate) =>
              !hasFeature(features, FeatureSlug.SECTIONS)
                ? item.details.every((detail: IQuotaTemplateDetail) => detail.section_id === null)
                : true,
            )
            .sort((a: IQuotaTemplate, b: IQuotaTemplate) =>
              a.name.toLowerCase().localeCompare(b.name.toLowerCase()),
            ) as IQuotaTemplate[],
        });
      })
      .catch((err) => {
        handleError(err);
      })
      .finally(() => {
        dispatch({
          type: 'SET_LOADING_QUOTA_TEMPLATES',
          payload: false,
        });
      });
  }, [loadingFeatures, activeDepartmentId]);

  useEffect(() => {
    if (!activeDepartment || loadingFeatures) return;
    dispatch({
      type: 'SET_LOADING_FEATURES',
      payload: true,
    });
    // payment-info is independent, fire in parallel
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/operations/payment-info`, {
        params: {
          departmentId: activeDepartmentId,
        },
      })
      .then(({ data }) => {
        setPayementInfo({
          ...data,
        });
        setLoadingPayementInfo(false);
      })
      .catch((error) => {
        console.error(error);
        setLoadingPayementInfo(false);
      });

    const fetchGetFeatures = () =>
      axios
        .get(`${process.env.REACT_APP_API_URL}/v3/get-features`, {
          params: {
            departmentId: activeDepartmentId,
          },
        })
        .then(({ data }) => {
          dispatch({
            type: 'SET_FEATURES',
            payload: { old: data as IFeature[], new: [] },
          });
          if (!hasFeature(data, FeatureSlug.POINT_OF_SALE)) {
            dispatch({
              type: 'SET_ACTIVE_SECTION',
              payload: undefined,
            });
          }
          localStorage.removeItem('activeSection');
        })
        .catch((err) => {
          handleError(err);
        });

    // Call accounting/features first, then conditionally call get-features
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/accounting/features`, {
        params: {
          departmentId: activeDepartmentId,
        },
      })
      .then(({ data }) => {
        dispatch({
          type: 'SET_FEATURES_CONTEXT',
          payload: data as FeaturesContext,
        });
        if (data.newPricing) {
          dispatch({
            type: 'SET_FEATURES',
            payload: { old: [], new: data.features },
          });
          return;
        }
        return fetchGetFeatures();
      })
      .catch(() => {
        dispatch({
          type: 'SET_FEATURES_CONTEXT',
          payload: null,
        });
        // Fallback: if accounting/features fails, call get-features
        return fetchGetFeatures();
      })
      .finally(() => {
        dispatch({
          type: 'SET_LOADING_FEATURES',
          payload: false,
        });
        setLoadingFeaturesDone(true);
      });
  }, [activeDepartment]);

  useEffect(() => {
    if (!activeDepartmentId) {
      dispatch({ type: 'SET_FEATURES_CONTEXT', payload: null });
    }
  }, [activeDepartmentId]);

  useEffect(() => {
    if (!activeDepartment || (features.old.length == 0 && features.new.length == 0)) return;
    let mounted = true;
    if (!mounted) return;
    const cancelTokenSource = axios.CancelToken.source();
    if (hasFeature(features, FeatureSlug.WEEK_VIEW)) {
      // WEEKLY_VIEWS
      dispatch({
        type: 'SET_LOADING_WEEKLY_VIEWS',
        payload: true,
      });
      axios
        .get(`${process.env.REACT_APP_API_URL}/v3/shifts/views`, {
          params: {
            departmentId: activeDepartment.id,
          },
          cancelToken: cancelTokenSource.token,
        })
        .then((response) => {
          if (mounted) {
            dispatch({
              type: 'SET_WEEKLY_VIEWS',
              payload: response.data,
            });
            dispatch({
              type: 'SET_LOADING_WEEKLY_VIEWS',
              payload: false,
            });
          }
        })
        .catch((error) => {
          if (!axios.isCancel(error)) {
            message.error(t('WEEKLY_VIEWS.MESSAGE_LOADING_ERROR'));
          }
          if (mounted) {
            dispatch({
              type: 'SET_LOADING_WEEKLY_VIEWS',
              payload: false,
            });
          }
        });
    }

    if (hasFeature(features, FeatureSlug.SECTIONS)) {
      // SECTIONS
      dispatch({
        type: 'SET_LOADING_SECTIONS',
        payload: true,
      });
      axios
        .get(`${process.env.REACT_APP_API_URL}/v3/sections`, {
          params: {
            departmentId: activeDepartment.id,
          },
          cancelToken: cancelTokenSource.token,
        })
        .then((response) => {
          if (mounted) {
            // Anything but a list (e.g. a "Not authorized." payload) means no section in this department
            const sections: ISection[] = Array.isArray(response.data.sections) ? response.data.sections : [];
            dispatch({
              type: 'SET_SECTIONS',
              payload: sections,
            });
            // The remembered section must still exist here (it can have been deleted, or belong to no access)
            if (activeSection && !sections.some((section) => section.id === activeSection)) {
              dispatch({
                type: 'SET_ACTIVE_SECTION',
                payload: undefined,
              });
            }
            dispatch({
              type: 'SET_LOADING_SECTIONS',
              payload: false,
            });
          }
        })
        .catch((error) => {
          if (!axios.isCancel(error)) {
            message.error(t('SECTIONS.MESSAGE_LOADING_ERROR'));
          }
          if (mounted) {
            dispatch({
              type: 'SET_LOADING_SECTIONS',
              payload: false,
            });
          }
        });
    } else if (activeSection) {
      // Without the sections feature, no section can stay active
      dispatch({
        type: 'SET_ACTIVE_SECTION',
        payload: undefined,
      });
    }

    if (hasFeature(features, FeatureSlug.SKILLS)) {
      // SKILLS
      dispatch({
        type: 'SET_LOADING_SKILLS',
        payload: true,
      });
      axios
        .get(`${process.env.REACT_APP_API_URL}/v3/skills`, {
          params: {
            departmentId: activeDepartment.id,
          },
          cancelToken: cancelTokenSource.token,
        })
        .then((response) => {
          if (mounted) {
            dispatch({
              type: 'SET_SKILLS',
              payload: response.data.skills,
            });
            dispatch({
              type: 'SET_LOADING_SKILLS',
              payload: false,
            });
          }
        })
        .catch((error) => {
          if (!axios.isCancel(error)) {
            console.log(error);
            message.error(t('SKILLS.MESSAGE_LOADING_ERROR'));
          }
          if (mounted) {
            dispatch({
              type: 'SET_LOADING_SKILLS',
              payload: false,
            });
          }
        });
    }

    if (hasFeature(features, FeatureSlug.CLOCKING)) {
      // COSTS
      dispatch({
        type: 'SET_LOADING_COSTS',
        payload: true,
      });
      axios
        .get(`${process.env.REACT_APP_API_URL}/v3/costs`, {
          params: {
            departmentId: activeDepartment.id,
          },
          cancelToken: cancelTokenSource.token,
        })
        .then(({ data }) => {
          if (mounted) {
            dispatch({
              type: 'SET_COSTS',
              payload: data,
            });
            dispatch({
              type: 'SET_LOADING_COSTS',
              payload: false,
            });
          }
        })
        .catch((error) => {
          if (!axios.isCancel(error)) {
            console.log(error);
            message.error(t('COSTS.MESSAGE_LOADING_ERROR'));
          }
          if (mounted) {
            dispatch({
              type: 'SET_LOADING_COSTS',
              payload: false,
            });
          }
        });
    }

    if (hasFeature(features, FeatureSlug.TASKS)) {
      // TASKS
      dispatch({
        type: 'SET_LOADING_TASKS',
        payload: true,
      });
      axios
        .get(`${process.env.REACT_APP_API_URL}/v3/tasks`, {
          params: {
            departmentId: activeDepartment.id,
          },
          cancelToken: cancelTokenSource.token,
        })
        .then((response) => {
          if (mounted) {
            dispatch({
              type: 'SET_TASKS',
              payload: response.data.tasks,
            });
            dispatch({
              type: 'SET_LOADING_TASKS',
              payload: false,
            });
          }
        })
        .catch((error) => {
          if (!axios.isCancel(error)) {
            console.log(error);
            message.error(t('TASKS.MESSAGE_LOADING_ERROR'));
          }
          if (mounted) {
            dispatch({
              type: 'SET_LOADING_TASKS',
              payload: false,
            });
          }
        });
    }

    if (hasFeature(features, FeatureSlug.ATTRIBUTES)) {
      // RESOURCES
      dispatch({
        type: 'SET_LOADING_RESOURCES',
        payload: true,
      });
      axios
        .get(`${process.env.REACT_APP_API_URL}/v3/resources`, {
          params: {
            departmentId: activeDepartment.id,
          },
          cancelToken: cancelTokenSource.token,
        })
        .then((response) => {
          if (mounted) {
            dispatch({
              type: 'SET_RESOURCES',
              payload: response.data.resources,
            });
            dispatch({
              type: 'SET_LOADING_RESOURCES',
              payload: false,
            });
          }
        })
        .catch((error) => {
          if (!axios.isCancel(error)) {
            message.error(t('RESOURCES.MESSAGE_LOADING_ERROR'));
          }
          if (mounted) {
            dispatch({
              type: 'SET_LOADING_RESOURCES',
              payload: false,
            });
          }
        });
    }

    if (hasGroup(features, FeatureGroup.PLANNING)) {
      // PACKAGES
      dispatch({
        type: 'SET_LOADING_PACKAGES',
        payload: true,
      });
      axios
        .get(`${process.env.REACT_APP_API_URL}/v3/packages`, {
          params: {
            departmentId: activeDepartment.id,
          },
          cancelToken: cancelTokenSource.token,
        })
        .then((response) => {
          if (mounted) {
            const { data } = response;
            dispatch({
              type: 'SET_PACKAGES',
              payload: data.packages,
            });
            dispatch({
              type: 'SET_LOADING_PACKAGES',
              payload: false,
            });
          }
        })
        .catch((error) => {
          if (!axios.isCancel(error)) {
            message.error(t('PACKAGES.MESSAGE_LOADING_ERROR'));
          }
          if (mounted) {
            dispatch({
              type: 'SET_LOADING_PACKAGES',
              payload: false,
            });
          }
        });
    }

    if (hasGroup(features, FeatureGroup.PLANNING)) {
      // SHORTCUTS
      dispatch({
        type: 'SET_LOADING_SHORTCUTS',
        payload: true,
      });
      axios
        .get(`${process.env.REACT_APP_API_URL}/v3/shortcuts`, {
          params: {
            departmentId: activeDepartment.id,
          },
          cancelToken: cancelTokenSource.token,
        })
        .then((response) => {
          if (mounted) {
            const { data } = response;
            dispatch({
              type: 'SET_SHORTCUTS',
              payload: data.shortcuts,
            });
            dispatch({
              type: 'SET_LOADING_SHORTCUTS',
              payload: false,
            });
          }
        })
        .catch((error) => {
          if (!axios.isCancel(error)) {
            message.error(t('SHORTCUTS.MESSAGE_LOADING_ERROR'));
          }
          if (mounted) {
            dispatch({
              type: 'SET_LOADING_SHORTCUTS',
              payload: false,
            });
          }
        });
    }

    // HR PARTNERS
    dispatch({
      type: 'SET_LOADING_HR_PARTNERS',
      payload: true,
    });
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/operations/hr-partners`, {
        params: {
          departmentId: activeDepartment.id,
        },
        cancelToken: cancelTokenSource.token,
      })
      .then((response) => {
        if (mounted) {
          const { data } = response;
          dispatch({
            type: 'SET_HR_PARTNERS',
            payload: data,
          });
          dispatch({
            type: 'SET_LOADING_HR_PARTNERS',
            payload: false,
          });
        }
      })
      .catch((error) => {
        if (!axios.isCancel(error)) {
          message.error(t('HR.PARTNERS.MESSAGE_LOADING_ERROR'));
        }
        if (mounted) {
          dispatch({
            type: 'SET_LOADING_HR_PARTNERS',
            payload: false,
          });
        }
      });

    // CUSTOM HR CODES
    dispatch({
      type: 'SET_LOADING_CUSTOM_HR_CODES',
      payload: true,
    });
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/custom-hr-codes`, {
        params: {
          departmentId: activeDepartment.id,
        },
        cancelToken: cancelTokenSource.token,
      })
      .then((response) => {
        if (mounted) {
          const { data } = response;
          dispatch({
            type: 'SET_CUSTOM_HR_CODES',
            payload: data,
          });
          dispatch({
            type: 'SET_LOADING_CUSTOM_HR_CODES',
            payload: false,
          });
        }
      })
      .catch((error) => {
        if (!axios.isCancel(error)) {
          message.error(t('CUSTOM_HR_CODES.MESSAGE_LOADING_ERROR'));
        }
        if (mounted) {
          dispatch({
            type: 'SET_LOADING_CUSTOM_HR_CODES',
            payload: false,
          });
        }
      });

    if (hasFeature(features, FeatureSlug.PERFORMANCE)) {
      dispatch({
        type: 'SET_LOADING_QUOTA_CUSTOM',
        payload: true,
      });
      axios
        .get(`${process.env.REACT_APP_API_URL}/v3/quotas/quota-custom`, {
          params: {
            departmentId: activeDepartmentId,
          },
        })
        .then(({ data }) => {
          dispatch({
            type: 'SET_QUOTA_CUSTOM',
            payload: data as IQuotaCustom[],
          });
        })
        .catch((err) => {
          handleError(err);
        })
        .finally(() => {
          dispatch({
            type: 'SET_LOADING_QUOTA_CUSTOM',
            payload: false,
          });
        });
    }

    if (hasFeature(features, FeatureSlug.PERFORMANCE)) {
      dispatch({
        type: 'SET_LOADING_QUOTA_CUSTOM_TEMPLATES',
        payload: true,
      });
      axios
        .get(`${process.env.REACT_APP_API_URL}/v3/quotas/quota-custom-templates`, {
          params: {
            departmentId: activeDepartmentId,
          },
        })
        .then(({ data }) => {
          dispatch({
            type: 'SET_QUOTA_CUSTOM_TEMPLATES',
            payload: data as IQuotaCustomTemplate[],
          });
        })
        .catch((err) => {
          handleError(err);
        })
        .finally(() => {
          dispatch({
            type: 'SET_LOADING_QUOTA_CUSTOM_TEMPLATES',
            payload: false,
          });
        });
    }

    if (isCountry(activeDepartment, ['FR'])) {
      dispatch({
        type: 'SET_LOADING_PAY_PERIODS',
        payload: true,
      });
      axios
        .get(`${process.env.REACT_APP_API_URL}/v3/pay-periods`, {
          params: {
            departmentId: activeDepartmentId,
          },
        })
        .then(({ data }) => {
          dispatch({
            type: 'SET_PAY_PERIODS',
            payload: data,
          });
        })
        .catch((err) => {
          handleError(err);
        })
        .finally(() => {
          dispatch({
            type: 'SET_LOADING_PAY_PERIODS',
            payload: false,
          });
        });
    }

    return () => {
      mounted = false;
    };
  }, [activeDepartment, loadingFeatures]);

  useEffect(() => {
    let mounted = true;
    resetState();
    const cancelTokenSource = axios.CancelToken.source();
    if (!activeDepartment?.id || !mounted) {
      return;
    }

    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/operations/getBadges`, {
        params: {
          departmentId: activeDepartmentId,
          sectionId: activeSection ? activeSection : undefined,
        },
        cancelToken: cancelTokenSource.token,
      })
      .then(({ data }) => {
        dispatch({
          type: 'SET_BADGES',
          payload: data,
        });
      })
      .catch((err) => {
        console.log(err);
      });

    // USERS
    dispatch({
      type: 'SET_LOADING_USERS',
      payload: true,
    });
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/users`, {
        params: {
          departmentId: activeDepartment.id,
        },
        cancelToken: cancelTokenSource.token,
      })
      .then((response) => {
        if (mounted) {
          const { data } = response;
          if (authState.userDetails) {
            const loggedUser = data.users.find((user: IUser) => user.mainId === authState.userDetails?.id);
            axios
              .get(`${process.env.REACT_APP_API_URL}/v3/users/${loggedUser?.recordId}/params`, {
                params: {
                  departmentId: activeDepartment.id,
                },
              })
              .then((res) => {
                const { data } = res;
                authContextDispatch({
                  type: 'SET_USER_DETAILS',
                  payload: { ...authState.userDetails!, params: data },
                });
              })
              .catch((error) => {
                console.log(error);
              });
          }
          dispatch({
            type: 'SET_USERS',
            payload: data.users,
          });
          dispatch({
            type: 'SET_USERS_FIELDS',
            payload: data.fields,
          });
          dispatch({
            type: 'SET_LOADING_USERS',
            payload: false,
          });
        }
      })
      .catch((error) => {
        if (!axios.isCancel(error)) {
          message.error(t('USERS.MESSAGE_LOADING_ERROR'));
        }
        if (mounted) {
          dispatch({
            type: 'SET_LOADING_USERS',
            payload: false,
          });
        }
      });

    dispatch({
      type: 'SET_LOADING_INACTIVE_USERS',
      payload: true,
    });
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/users`, {
        params: {
          departmentId: activeDepartment.id,
          inactive: true,
        },
        cancelToken: cancelTokenSource.token,
      })
      .then(({ data }) => {
        if (mounted) {
          dispatch({
            type: 'SET_INACTIVE_USERS',
            payload: data.users,
          });
          dispatch({
            type: 'SET_LOADING_INACTIVE_USERS',
            payload: false,
          });
        }
      })
      .catch((error) => {
        handleError(error);
      });

    // DAYOFFS
    dispatch({
      type: 'SET_LOADING_DAYOFFS',
      payload: true,
    });
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/dayoffs`, {
        params: {
          departmentId: activeDepartment.id,
        },
        cancelToken: cancelTokenSource.token,
      })
      .then((response) => {
        if (mounted) {
          const { data } = response;
          dispatch({
            type: 'SET_DAYOFFS',
            payload: data.dayoffs,
          });
          dispatch({
            type: 'SET_DAYOFFS_TYPES',
            payload: data.types,
          });
          dispatch({
            type: 'SET_LOADING_DAYOFFS',
            payload: false,
          });
        }
      })
      .catch((error) => {
        if (!axios.isCancel(error)) {
          message.error(t('DAYOFFS.MESSAGE_LOADING_ERROR'));
        }
        if (mounted) {
          dispatch({
            type: 'SET_LOADING_DAYOFFS',
            payload: false,
          });
        }
      });

    // BONUS TEMPLATES
    dispatch({
      type: 'SET_LOADING_BONUS_TEMPLATES',
      payload: true,
    });
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/bonus-templates`, {
        params: {
          departmentId: activeDepartment.id,
        },
        cancelToken: cancelTokenSource.token,
      })
      .then((response) => {
        if (mounted) {
          const { data } = response;
          dispatch({
            type: 'SET_BONUS_TEMPLATES',
            payload: data,
          });
          dispatch({
            type: 'SET_LOADING_BONUS_TEMPLATES',
            payload: false,
          });
        }
      })
      .catch((error) => {
        handleError(error);
        if (mounted) {
          dispatch({
            type: 'SET_LOADING_BONUS_TEMPLATES',
            payload: false,
          });
        }
      });

    // USER-CATEGORIES
    dispatch({
      type: 'SET_LOADING_USER_CATEGORIES',
      payload: true,
    });
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/user-categories`, {
        params: {
          departmentId: activeDepartment.id,
        },
        cancelToken: cancelTokenSource.token,
      })
      .then(({ data }) => {
        if (mounted) {
          dispatch({
            type: 'SET_USER_CATEGORIES',
            payload: data.userCategories,
          });
          dispatch({
            type: 'SET_LOADING_USER_CATEGORIES',
            payload: false,
          });
        }
      })
      .catch((error) => {
        if (!axios.isCancel(error)) {
          message.error(t('USER_CATEGORIES.MESSAGE_LOADING_ERROR'));
        }
        if (mounted) {
          dispatch({
            type: 'SET_LOADING_USER_CATEGORIES',
            payload: false,
          });
        }
      });

    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/operations/get-help`, {
        params: {
          departmentId: activeDepartment.id,
        },
        cancelToken: cancelTokenSource.token,
      })
      .then((response) => {
        (window as any).onBoardVideoList = response.data;
      })
      .catch((error) => {
        (window as any).onBoardVideoList = {};
        if (axios.isCancel(error)) {
        }
      });

    dispatch({
      type: 'SET_LOADING_HR_FIELDS',
      payload: true,
    });
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/ay/fields`, {
        params: {
          departmentId: activeDepartment.id,
        },
        cancelToken: cancelTokenSource.token,
      })
      .then(({ data }) => {
        dispatch({
          type: 'SET_HR_FIELDS',
          payload: data,
        });
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        dispatch({
          type: 'SET_LOADING_HR_FIELDS',
          payload: false,
        });
      });

    dispatch({
      type: 'SET_LOADING_PC_CATEGORIES',
      payload: true,
    });
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/ay/pc-categories`, {
        params: {
          departmentId: activeDepartment.id,
        },
        cancelToken: cancelTokenSource.token,
      })
      .then(({ data }) => {
        dispatch({
          type: 'SET_PC_CATEGORIES',
          payload: data,
        });
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        dispatch({
          type: 'SET_LOADING_PC_CATEGORIES',
          payload: false,
        });
      });

    dispatch({
      type: 'SET_LOADING_AY_WORKER_TYPES',
      payload: true,
    });
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/ay/worker-type`, {
        params: {
          departmentId: activeDepartment.id,
        },
        cancelToken: cancelTokenSource.token,
      })
      .then(({ data }) => {
        dispatch({
          type: 'SET_AY_WORKER_TYPES',
          payload: data,
        });
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        dispatch({
          type: 'SET_LOADING_AY_WORKER_TYPES',
          payload: false,
        });
      });

    return () => {
      mounted = false;
    };
  }, [activeDepartment]);

  const resetState = () => {
    dispatch({
      type: 'SET_SECTIONS',
      payload: [],
    });
    dispatch({
      type: 'SET_SKILLS',
      payload: [],
    });
    dispatch({
      type: 'SET_TASKS',
      payload: [],
    });
    dispatch({
      type: 'SET_RESOURCES',
      payload: [],
    });
    dispatch({
      type: 'SET_USERS',
      payload: [],
    });
    dispatch({
      type: 'SET_DAYOFFS',
      payload: [],
    });
    dispatch({
      type: 'SET_PACKAGES',
      payload: [],
    });
    dispatch({
      type: 'SET_SHORTCUTS',
      payload: [],
    });
    dispatch({
      type: 'SET_USER_CATEGORIES',
      payload: [],
    });
  };

  useEffect(() => {
    if (!activeDepartment) return;
    if (activeDepartment.accountType == 'TRIAL') return;
    const cancelTokenSource = axios.CancelToken.source();
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/legal/terms-aknowledge`, {
        cancelToken: cancelTokenSource.token,
      })
      .then(({ data }) => {
        setTermsAknowledged(data.aknowledged);
      })
      .catch((error) => {
        handleError(error);
      });
  }, [activeDepartment]);

  useEffect(() => {
    let mounted = true;
    const cancelTokenSource = axios.CancelToken.source();
    dispatch({
      type: 'SET_DEPARTMENTS',
      payload: [],
    });
    dispatch({
      type: 'SET_LOADING_DEPARTMENTS',
      payload: true,
    });
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/departments`, {
        cancelToken: cancelTokenSource.token,
      })
      .then((response) => {
        if (mounted) {
          const departments = response.data.departments as IDepartment[];
          dispatch({
            type: 'SET_DEPARTMENTS',
            payload: departments,
          });
          dispatch({
            type: 'SET_LOADING_DEPARTMENTS',
            payload: false,
          });
          const impersonateDepartmentId = sessionStorage.getItem('impersonateDepartmentId');
          const previousDepartmentId = localStorage.getItem('activeDepartmentId');
          if (departments && departments.length && !activeDepartmentId) {
            const linkedDepartment =
              linkedDepartmentId && departments.some((department) => department.id == linkedDepartmentId)
                ? linkedDepartmentId
                : null;
            const department = departments.find((department) =>
              linkedDepartment
                ? department.id == linkedDepartment
                : impersonateDepartmentId && impersonateDepartmentId !== ''
                ? department.id == impersonateDepartmentId
                : previousDepartmentId &&
                  previousDepartmentId != '' &&
                  departments.map((department) => department.id).includes(previousDepartmentId)
                ? department.id == previousDepartmentId
                : department.role !== 'USER',
            );
            dispatch({
              type: 'SET_ACTIVE_DEPARTMENT',
              payload: department?.id,
            });
            authContextDispatch({
              type: 'SET_TRIAL_END_DATE',
              payload: department?.trialEndDate || null,
            });
            if (department && department.accountType == 'BLOCKED') {
              if (pm && pm == 'true') {
                authContextDispatch({
                  type: 'SET_BLOCKED',
                  payload: false,
                });
                dispatch({
                  type: 'SET_DEPARTMENTS',
                  payload: departments.map((department) =>
                    department.id == department.id ? { ...department, accountType: 'PAID' } : department,
                  ),
                });
              } else {
                authContextDispatch({
                  type: 'SET_BLOCKED',
                  payload: true,
                });
                dispatch({
                  type: 'SET_DEPARTMENTS',
                  payload: departments.map((department) =>
                    department.id == department.id ? { ...department, accountType: 'BLOCKED' } : department,
                  ),
                });
              }
            }
          } else {
            const department = departments.find((department) =>
              impersonateDepartmentId && impersonateDepartmentId !== ''
                ? department.id == impersonateDepartmentId
                : previousDepartmentId &&
                  previousDepartmentId != '' &&
                  departments.map((department) => department.id).includes(previousDepartmentId)
                ? department.id == previousDepartmentId
                : department.id === activeDepartmentId,
            );
            if (department) {
              dispatch({
                type: 'SET_ACTIVE_DEPARTMENT',
                payload: department?.id,
              });
              authContextDispatch({
                type: 'SET_TRIAL_END_DATE',
                payload: department?.trialEndDate || null,
              });
              if (department && department.accountType == 'BLOCKED') {
                if (pm && pm == 'true') {
                  authContextDispatch({
                    type: 'SET_BLOCKED',
                    payload: false,
                  });
                  dispatch({
                    type: 'SET_DEPARTMENTS',
                    payload: departments.map((department) =>
                      department.id == department.id ? { ...department, accountType: 'PAID' } : department,
                    ),
                  });
                } else {
                  authContextDispatch({
                    type: 'SET_BLOCKED',
                    payload: true,
                  });
                  dispatch({
                    type: 'SET_DEPARTMENTS',
                    payload: departments.map((department) =>
                      department.id == department.id ? { ...department, accountType: 'BLOCKED' } : department,
                    ),
                  });
                }
              }
            } else {
              const department = departments.find((department) =>
                previousDepartmentId &&
                previousDepartmentId != '' &&
                departments.map((department) => department.id).includes(previousDepartmentId)
                  ? department.id == previousDepartmentId
                  : department.role !== 'USER',
              );
              dispatch({
                type: 'SET_ACTIVE_DEPARTMENT',
                payload: department?.id,
              });
              authContextDispatch({
                type: 'SET_TRIAL_END_DATE',
                payload: department?.trialEndDate || null,
              });
              if (department && department.accountType == 'BLOCKED') {
                if (pm && pm == 'true') {
                  authContextDispatch({
                    type: 'SET_BLOCKED',
                    payload: false,
                  });
                  dispatch({
                    type: 'SET_DEPARTMENTS',
                    payload: departments.map((department) =>
                      department.id == department.id ? { ...department, accountType: 'PAID' } : department,
                    ),
                  });
                } else {
                  authContextDispatch({
                    type: 'SET_BLOCKED',
                    payload: true,
                  });
                  dispatch({
                    type: 'SET_DEPARTMENTS',
                    payload: departments.map((department) =>
                      department.id == department.id ? { ...department, accountType: 'BLOCKED' } : department,
                    ),
                  });
                }
              }
            }
          }
        }
      })
      .catch((error) => {
        if (axios.isCancel(error)) {
          message.error(t('DEPARTMENTS.MESSAGE_LOADING_ERROR'));
        }
        if (mounted) {
          dispatch({
            type: 'SET_LOADING_DEPARTMENTS',
            payload: false,
          });
        }
      });

    return () => {
      mounted = false;
      cancelTokenSource.cancel();
    };
    // eslint-disable-next-line
  }, []);

  const showModalTrialOver =
    !isNullOrUndefined(activeDepartment?.trialEndDate) &&
    activeDepartment?.trialEndDate! < moment().unix() &&
    payementInfo &&
    payementInfo.paymentMethods.length == 0;
  const [showWelcomeModal, setShowWelcomeModal] = useState(false);
  const [modalTrialVisible, setModalTrialVisible] = useState(false);
  const [modalTrialVerifyDataVisible, setModalTrialVerifyDataVisible] = useState(false);

  if (process.env.REACT_APP_MAINTENANCE && process.env.REACT_APP_MAINTENANCE == 'true') {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100vh',
          width: '75%',
          margin: '0 auto',
        }}
      >
        <img
          src={process.env.PUBLIC_URL + '/shyfter-logo.svg'}
          alt="Shyfter"
          style={{ width: 200, marginBottom: 50 }}
        />
        <h1 style={{ fontSize: 32 }}>{t('MAINTENANCE.TITLE')}</h1>
        <p style={{ fontSize: 18, textAlign: 'center' }}>{t('MAINTENANCE.TEXT')}</p>
      </div>
    );
  }

  useEffect(() => {
    if (!activeDepartmentId) return;
    const modalClosed = localStorage.getItem(`trials.${activeDepartmentId}.modal-closed`);
    if (!modalClosed || modalClosed == 'false') {
      setModalTrialVisible(true);
    } else {
      setModalTrialVisible(false);
    }
  }, [localStorage, activeDepartmentId]);

  useEffect(() => {
    if (!activeDepartmentId) return;
    const modalClosed = localStorage.getItem(`trials.${activeDepartmentId}.modal-verify-data-closed`);
    if (!modalClosed || modalClosed == 'false') {
      setModalTrialVerifyDataVisible(true);
    } else {
      setModalTrialVerifyDataVisible(false);
    }
  }, [localStorage, activeDepartmentId]);

  const { windowSize } = useWindowSize();

  return (
    <AppContext.Provider value={contextValue}>
      <ConversationProvider>
        {showConfetti && <Confetti width={windowSize.innerWidth} height={windowSize.innerHeight} recycle={false} />}
        {!termsAknowledged && !authState.impersonate && <TermsModal />}
        {activeDepartment && (
          <AppLayoutStyled authState={authState}>
            <Suspense fallback={<SSpin spinning={true} style={{ width: '100%', height: '100vh' }} />}>
              <ModalOutsourceIntro />
              <ModalTrial
                visible={isTrial(activeDepartment!) && modalTrialVisible && !modalTrialVerifyDataVisible}
                setVisible={setModalTrialVisible}
              />
              <ModalTrialVerifyData
                visible={isTrial(activeDepartment!) && modalTrialVerifyDataVisible}
                setVisible={setModalTrialVerifyDataVisible}
              />
              {showWelcomeModal && <WelcomeModal visible={showWelcomeModal} setVisible={setShowWelcomeModal} />}
              {loadingFeaturesDone ? (
                <Switch>
                  <Route
                    exact
                    path={`${path}`}
                    render={() => (
                      <Redirect
                        to={
                          activeDepartment.accountType == 'RGPD'
                            ? `${url}/reports/timesheets`
                            : isClockingAccount(features)
                            ? `${url}/clockings/${now().format('YYYY-MM-DD')}`
                            : `${url}/dashboard`
                        }
                      />
                    )}
                  />
                  {activeDepartment.accountType !== 'RGPD' && (
                    <Route exact path={`${path}/dashboard`}>
                      {(isClockingAccount(features) || activeDepartment?.params?.clockingDashboard) &&
                      authContextState?.userDetails?.role === 'PLANNING' ? (
                        <Redirect to={`${path}/hours/manage`} />
                      ) : (
                        <Default
                          departmentId={activeDepartment.id!}
                          clockingOnly={activeDepartment?.params?.clockingDashboard}
                        />
                      )}
                    </Route>
                  )}
                  {activeDepartment.accountType !== 'RGPD' &&
                    hasFeature(features, FeatureSlug.CLOCKING_VALIDATION) &&
                    activeDepartment.access?.clockings &&
                    !activeDepartment?.clockinParams?.approveFreeclockin && (
                      <Route exact path={`${path}/clockings/clocking-validation`}>
                        <ContainerView>
                          <AppHoursClockingValidationPage />
                        </ContainerView>
                      </Route>
                    )}
                  {activeDepartment.accountType !== 'RGPD' &&
                    hasFeature(features, FeatureSlug.CLOCKING) &&
                    activeDepartment.access?.clockings && (
                      <Route exact path={`${path}/clockings/:start`}>
                        <Clockings />
                      </Route>
                    )}
                  {activeDepartment.accountType !== 'RGPD' &&
                    activeDepartment?.access?.shifts &&
                    hasGroup(features, FeatureGroup.PLANNING) && (
                      <Route path={`${path}/hours`}>
                        <AppHoursPage access={activeDepartment?.access} department={activeDepartment} />
                      </Route>
                    )}
                  {activeDepartment.accountType !== 'RGPD' && (
                    <Route path={`${path}/team`}>
                      <AppTeamPage
                        userSubscription={showsPendingCollaborators(activeDepartment, badges)}
                        resourceSubscription={true}
                      />
                    </Route>
                  )}
                  {activeDepartment?.access?.reports && (
                    <Route path={`${path}/reports`}>
                      <AppReportsPage department={activeDepartment} />
                    </Route>
                  )}
                  {canAccessPayroll(activeDepartment) && (
                    <Route path={`${path}/payroll`}>
                      <AppPayrollPage department={activeDepartment} />
                    </Route>
                  )}
                  {activeDepartment.accountType !== 'RGPD' && (
                    <Route path={`${path}/settings`}>
                      <AppSettingsPage />
                    </Route>
                  )}
                  {((hasFeature(features, FeatureSlug.CONTRACTS_DOCUMENTS) && activeDepartment?.access?.documents) ||
                    !!activeDepartment?.weeklyReports?.length ||
                    (hasFeature(features, FeatureSlug.DIMONA) &&
                      activeDepartment?.params?.dimona &&
                      activeDepartment?.access?.dimona)) && (
                    <Route path={`${path}/documents`}>
                      <AppDocumentsPage department={activeDepartment} />
                    </Route>
                  )}
                  {activeDepartment.accountType !== 'RGPD' && isAdmin(activeDepartment?.role!) && (
                    <Route path={`${path}/logs`}>
                      <AppLogsPage />
                    </Route>
                  )}
                  {activeDepartment.accountType !== 'RGPD' &&
                    ['SUPER-ADMIN'].includes(authState.userDetails?.role || '') && (
                      <Route path={`${path}/super-admin`}>
                        <AppSuperAdminPage
                          role={authState.userDetails?.role!}
                          level={authState.userDetails?.customLevel}
                        />
                      </Route>
                    )}
                  {activeDepartment?.params?.shyfter_talk !== false && (
                    <Route path={`${path}/conversations/:conversationId?`}>
                      <ConversationsPage />
                    </Route>
                  )}
                  {hasFeature(features, FeatureSlug.SMART_ANALYTICS) && (
                    <Route path={`${path}/smart-analytics`}>
                      <SmartAnalyticsPage />
                    </Route>
                  )}
                  <Route component={() => <Error404 />} />
                </Switch>
              ) : (
                <SSpin spinning={true} style={{ width: '100%', height: '100vh' }} />
              )}
            </Suspense>
          </AppLayoutStyled>
        )}
        {!showWelcomeModal && activeDepartment?.trialEndDate && activeDepartment.trialEndDate! > moment().unix() && (
          <TrialStrip date={activeDepartment.trialEndDate!} />
        )}
        {(activeDepartment?.accountType == 'BANKRUPT' || activeDepartment?.accountType == 'BAILIFF') && (
          <ModalAccountDisabled />
        )}
        {(!!activeDepartment?.paymentRisk ||
          activeDepartment?.accountType == 'ONBOARDING' ||
          activeDepartment?.accountType == 'ONBOARDING FINISHED') &&
          !showWelcomeModal && <PaymentRiskStrip department={activeDepartment} />}
        {!showWelcomeModal && (
          <ModalTrialOver
            payementInfo={payementInfo}
            loadingPayementInfo={loadingPayementInfo}
            visible={!!showModalTrialOver}
          />
        )}
        {!showWelcomeModal && authState.userDetails && <ModalAccountBlocked visible={authState?.blocked} />}
        {!showWelcomeModal && (
          <ModalOnboardingFinished visible={activeDepartment?.accountType == 'ONBOARDING FINISHED'} />
        )}
        {!activeDepartment && <SSpin spinning={true} style={{ width: '100%', height: '100vh' }} />}
      </ConversationProvider>
    </AppContext.Provider>
  );
};

export default AppPage;

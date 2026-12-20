import { usePusher } from '@/components/PusherProvider';
import AuthContext from '@/context';
import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { getContrast } from '@/utils';
import {
  ArrowLeftOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  HistoryOutlined,
  LoadingOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  MinusCircleOutlined,
} from '@ant-design/icons';
import {
  Input as AntInput,
  Button,
  Checkbox,
  Collapse,
  Form,
  Input,
  message,
  Progress,
  Select,
  Table,
  Tag,
  Upload,
} from 'antd';
import { Store } from 'antd/es/form/interface';
import Axios from 'axios';
import type { Channel } from 'pusher-js';
import React, { useContext, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled, { keyframes } from 'styled-components';
const { Option } = Select;
const { TextArea } = Input;
const { Panel } = Collapse;

interface Props {
  className?: string;
}

type StepStatus = 'wait' | 'process' | 'finish' | 'error' | 'skip';

interface StepState {
  status: StepStatus;
  data: any[];
  selectedItems: number[];
  loading: boolean;
  error: boolean;
  editedData?: any[]; // Pour stocker les données modifiées
}

interface AccountManagementHistory {
  id: string;
  accountId: string;
  departmentId: string;
  accountName?: string;
  departmentName?: string;
  currentStep: number;
  stepsState: Record<string, StepState>;
  createdAt: string;
  updatedAt: string;
}

interface AccountDetails {
  company: string;
  vat: string;
  address: string;
  city: string;
  zip: string;
  email: string;
  phone: string;
  firstname: string;
  lastname: string;
  country: string;
}

interface ImportProgress {
  onboardingId: number;
  stepKey: string;
  percentage: number;
  message: string;
  status: 'processing' | 'ready' | 'failed';
  currentStep: string;
  error?: string;
}

// L'API renvoie soit { error: string }, soit { errors: { champ: string[] } } (validation).
// Sans ça, toute erreur serveur est masquée derrière un message générique.
const extractApiError = (error: any): string | null => {
  const data = error?.response?.data;
  if (!data) return null;

  if (typeof data.message === 'string' && data.message) return data.message;
  if (typeof data.error === 'string' && data.error) return data.error;

  if (data.errors && typeof data.errors === 'object') {
    const messages: string[] = [];
    Object.keys(data.errors).forEach((key) => {
      const value = data.errors[key];
      if (Array.isArray(value)) {
        messages.push(...value.map((item: any) => String(item)));
      } else if (value) {
        messages.push(String(value));
      }
    });
    if (messages.length > 0) return messages.join(' ');
  }

  return null;
};

const fadeIn = keyframes`
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
`;

const pulse = keyframes`
  0%, 100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.05);
  }
`;

const AppSuperAdminUsersImportPage: React.FC<Props> = ({ className }) => {
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);
  const {
    state: { userDetails },
  } = useContext(AuthContext);
  const pusher = usePusher();
  const { t } = useTranslation();
  const [form] = Form.useForm();
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [loadingAccounts, setLoadingAccounts] = useState<boolean>(false);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<string | null>(null);
  const [accountDetails, setAccountDetails] = useState<AccountDetails | null>(null);
  const [loadingAccountDetails, setLoadingAccountDetails] = useState<boolean>(false);
  const [historySidebarCollapsed, setHistorySidebarCollapsed] = useState<boolean>(true);
  const [accountManagementHistory, setAccountManagementHistory] = useState<AccountManagementHistory[]>([]);
  const [loadingHistory, setLoadingHistory] = useState<boolean>(false);
  const [currentAccountManagementId, setCurrentAccountManagementId] = useState<string | null>(null);
  const [importProgress, setImportProgress] = useState<Record<number, ImportProgress>>({});
  const pusherChannelRef = useRef<Channel | null>(null);

  const steps = [
    {
      key: 'general',
      title: t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.STEPS.GENERAL'),
      description: t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.STEPS.GENERAL_DESCRIPTION'),
    },
    {
      key: 'users',
      title: t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.STEPS.USERS'),
      description: t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.STEPS.USERS_DESCRIPTION'),
      endpoint: 'users',
      fields: ['email', 'first_name', 'last_name'],
    },
    {
      key: 'status',
      title: t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.STEPS.USER_STATUS'),
      description: t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.STEPS.USER_STATUS_DESCRIPTION'),
      endpoint: 'status',
      fields: ['name', 'color'],
    },
    {
      key: 'skills',
      title: t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.STEPS.SKILLS'),
      description: t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.STEPS.SKILLS_DESCRIPTION'),
      endpoint: 'skills',
      fields: ['name', 'color'],
    },
    {
      key: 'sections',
      title: t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.STEPS.SECTIONS'),
      description: t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.STEPS.SECTIONS_DESCRIPTION'),
      endpoint: 'sections',
      fields: ['name', 'color'],
    },
    {
      key: 'final',
      title: t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.STEPS.FINAL'),
      description: t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.STEPS.FINAL_DESCRIPTION'),
    },
  ];

  const [stepsState, setStepsState] = useState<Record<string, StepState>>({
    general: { status: 'wait', data: [], selectedItems: [], loading: false, error: false },
    users: { status: 'wait', data: [], selectedItems: [], loading: false, error: false, editedData: [] },
    status: { status: 'wait', data: [], selectedItems: [], loading: false, error: false, editedData: [] },
    skills: { status: 'wait', data: [], selectedItems: [], loading: false, error: false, editedData: [] },
    sections: { status: 'wait', data: [], selectedItems: [], loading: false, error: false, editedData: [] },
    final: { status: 'wait', data: [], selectedItems: [], loading: false, error: false },
  });

  const [onboardingId, setOnboardingId] = useState<number | null>(null);

  // Charger les comptes
  useEffect(() => {
    let mounted = true;
    const cancelTokenSource = Axios.CancelToken.source();
    setLoadingAccounts(true);
    setAccounts([]);
    Axios.get(`${process.env.REACT_APP_API_URL}/v3/admin/accounts`, {
      cancelToken: cancelTokenSource.token,
    })
      .then(({ data }) => {
        if (mounted) {
          setAccounts(data);
          setLoadingAccounts(false);
        }
      })
      .catch((error) => {
        if (Axios.isCancel(error)) {
          console.error(error);
        }
        if (mounted) {
          setLoadingAccounts(false);
        }
      });
    return () => {
      mounted = false;
      cancelTokenSource.cancel();
    };
  }, []);

  // Charger l'historique
  useEffect(() => {
    loadAccountManagementHistory();
  }, []);

  // Récupérer le statut d'un onboarding
  const checkOnboardingStatus = async (id: number) => {
    try {
      const response = await Axios.get(`${process.env.REACT_APP_API_URL}/v3/super-admin/onboarding/${id}/status`);
      const onboarding = response.data?.onboarding;
      const selectedItems = response.data?.selected_items || {};
      if (!onboarding) return;

      if (onboarding.status === 'ready') {
        // L'import est terminé, récupérer les données
        // Charger toutes les données disponibles
        const newStepsState: any = {};

        // Charger les users
        if (onboarding.users_json && (Array.isArray(onboarding.users_json) || onboarding.users_json.length > 0)) {
          const usersData = Array.isArray(onboarding.users_json) ? onboarding.users_json : JSON.parse(onboarding.users_json);
          newStepsState.users = {
            loading: false,
            error: false,
            status: 'finish',
            data: usersData,
            editedData: usersData,
            selectedItems: selectedItems.users || usersData.map((_: any, index: number) => index),
          };
        }

        // Charger les status
        if (onboarding.statuses_json && (Array.isArray(onboarding.statuses_json) || onboarding.statuses_json.length > 0)) {
          const statusesData = Array.isArray(onboarding.statuses_json)
            ? onboarding.statuses_json
            : JSON.parse(onboarding.statuses_json);
          newStepsState.status = {
            loading: false,
            error: false,
            status: 'finish',
            data: statusesData,
            editedData: statusesData,
            selectedItems: selectedItems.status || statusesData.map((_: any, index: number) => index),
          };
        }

        // Charger les skills
        if (onboarding.skills_json && (Array.isArray(onboarding.skills_json) || onboarding.skills_json.length > 0)) {
          const skillsData = Array.isArray(onboarding.skills_json)
            ? onboarding.skills_json
            : JSON.parse(onboarding.skills_json);
          newStepsState.skills = {
            loading: false,
            error: false,
            status: 'finish',
            data: skillsData,
            editedData: skillsData,
            selectedItems: selectedItems.skills || skillsData.map((_: any, index: number) => index),
          };
        }

        // Charger les sections
        if (onboarding.sections_json && (Array.isArray(onboarding.sections_json) || onboarding.sections_json.length > 0)) {
          const sectionsData = Array.isArray(onboarding.sections_json)
            ? onboarding.sections_json
            : JSON.parse(onboarding.sections_json);
          newStepsState.sections = {
            loading: false,
            error: false,
            status: 'finish',
            data: sectionsData,
            editedData: sectionsData,
            selectedItems: selectedItems.sections || sectionsData.map((_: any, index: number) => index),
          };
        }

        // Mettre à jour le state avec toutes les données
        if (Object.keys(newStepsState).length > 0) {
          setStepsState((prev) => ({
            ...prev,
            ...newStepsState,
          }));
        }

        // Mettre à jour account_id et department_id si disponibles
        if (onboarding.account_id) {
          setSelectedAccountId(onboarding.account_id);
        }
        if (onboarding.department_id) {
          setSelectedDepartmentId(onboarding.department_id);
        }
        if (onboarding.id) {
          setOnboardingId(onboarding.id);
        }

        // Supprimer la progression de l'import
        setImportProgress((prev) => {
          const newProgress = { ...prev };
          delete newProgress[id];
          return newProgress;
        });
      } else if (onboarding.status === 'processing') {
        // L'import est en cours - déterminer la step depuis current_step ou utiliser 'users' par défaut
        let stepKeyToUse = steps.find((step) => step.endpoint === onboarding.current_step)?.key;
        if (!stepKeyToUse || onboarding.current_step === 'review') {
          // Si current_step est 'review' ou non trouvé, utiliser 'users' par défaut pour un import de users
          stepKeyToUse = 'users';
        }
        const processingInfo = onboarding.processing_info || {};
        setImportProgress((prev) => ({
          ...prev,
          [id]: {
            onboardingId: id,
            stepKey: stepKeyToUse,
            percentage: processingInfo.percentage || 0,
            message: processingInfo.message || 'Traitement en cours...',
            status: 'processing',
            currentStep: onboarding.current_step || '',
          },
        }));
      } else if (onboarding.status === 'failed') {
        // L'import a échoué - déterminer la step depuis current_step ou utiliser 'users' par défaut
        let stepKeyToUse = steps.find((step) => step.endpoint === onboarding.current_step)?.key;
        if (!stepKeyToUse || onboarding.current_step === 'review') {
          stepKeyToUse = 'users';
        }
        setImportProgress((prev) => ({
          ...prev,
          [id]: {
            onboardingId: id,
            stepKey: stepKeyToUse,
            percentage: 0,
            message: onboarding.error_message || 'Erreur lors du traitement',
            status: 'failed',
            currentStep: onboarding.current_step || '',
            error: onboarding.error_message || 'Erreur lors du traitement',
          },
        }));
      }
    } catch (error) {
      console.error('Error checking onboarding status:', error);
    }
  };

  // Écouter les événements WebSocket
  useEffect(() => {
    if (!pusher || !userDetails || !selectedDepartmentId) return;

    const channelName = `private-App.User.${userDetails.id}.Department.${selectedDepartmentId}`;
    let channel = pusherChannelRef.current;

    if (!channel || channel.name !== channelName) {
      channel = pusher.channel(channelName);
      if (!channel) {
        channel = pusher.subscribe(channelName);
      }
      pusherChannelRef.current = channel;
    }

    const handleProgressUpdate = (data: any) => {
      // Parser les données si elles sont une chaîne JSON
      let eventData = data;
      if (typeof data === 'string') {
        try {
          eventData = JSON.parse(data);
        } catch (e) {
          console.error('Error parsing WebSocket data:', e);
          return;
        }
      }

      const { onboarding_id, percentage, message: progressMessage, status, current_step } = eventData;
      if (!onboarding_id) return;

      // Déterminer la step - si current_step est 'review', utiliser 'users' par défaut
      let currentStepKey = steps.find((step) => step.endpoint === current_step)?.key;
      if (!currentStepKey) {
        // Si current_step est 'review' ou non trouvé, utiliser 'users' par défaut pour un import de users
        if (current_step === 'review' || status === 'ready') {
          currentStepKey = 'users';
        } else {
          // Si on ne peut pas déterminer la step, utiliser 'users' par défaut
          currentStepKey = 'users';
        }
      }

      if (status === 'ready' || current_step === 'review' || percentage === 100) {
        // L'import est terminé, récupérer les données
        checkOnboardingStatus(onboarding_id);
      } else if (status === 'failed') {
        // L'import a échoué
        setStepsState((prev) => ({
          ...prev,
          [currentStepKey]: {
            ...prev[currentStepKey],
            loading: false,
            error: true,
            status: 'error',
          },
        }));
        setImportProgress((prev) => ({
          ...prev,
          [onboarding_id]: {
            onboardingId: onboarding_id,
            stepKey: currentStepKey,
            percentage: percentage || 0,
            message: progressMessage || 'Erreur lors du traitement',
            status: 'failed',
            currentStep: current_step || '',
            error: progressMessage || 'Erreur lors du traitement',
          },
        }));
      } else {
        // L'import est en cours
        setImportProgress((prev) => ({
          ...prev,
          [onboarding_id]: {
            onboardingId: onboarding_id,
            stepKey: currentStepKey,
            percentage: percentage || 0,
            message: progressMessage || 'Traitement en cours...',
            status: 'processing',
            currentStep: current_step || '',
          },
        }));
      }
    };

    channel.bind('onboarding.progress.updated', handleProgressUpdate);

    return () => {
      if (channel) {
        channel.unbind('onboarding.progress.updated', handleProgressUpdate);
      }
    };
  }, [pusher, userDetails, selectedDepartmentId]);

  const loadAccountManagementHistory = async () => {
    setLoadingHistory(true);
    try {
      const response = await Axios.get(`${process.env.REACT_APP_API_URL}/v3/super-admin/account-management-history`);
      setAccountManagementHistory(response.data || []);
    } catch (error) {
      console.error('Error loading account management history:', error);
    } finally {
      setLoadingHistory(false);
    }
  };

  // Charger les détails du compte
  const loadAccountDetails = async (accountId: string, departmentId?: string | null) => {
    setLoadingAccountDetails(true);
    try {
      const response = await Axios.get(`${process.env.REACT_APP_API_URL}/v3/super-admin/accounts/${accountId}`, {
        params: {
          departmentId: departmentId || null,
        },
      });
      const accountData = response.data;
      setAccountDetails({
        company: accountData.billing.companyName || '',
        vat: accountData.billing.vatNumber || '',
        address: accountData.billing.address || '',
        city: accountData.billing.city || '',
        zip: accountData.billing.zip || '',
        email: accountData.billing.email || '',
        phone: accountData.billing.phone || '',
        firstname: accountData.billing.firstName || '',
        lastname: accountData.billing.lastName || '',
        country: accountData.billing.country || '',
      });
    } catch (error) {
      console.error('Error loading account details:', error);
      message.error(t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.MESSAGES.LOAD_ACCOUNT_ERROR'));
    } finally {
      setLoadingAccountDetails(false);
    }
  };

  // Sauvegarder l'état actuel dans la DB
  const saveAccountManagementState = async () => {
    if (!selectedAccountId || !selectedDepartmentId) return;

    try {
      const account = accounts.find((a) => a.accountId === selectedAccountId);
      const department = accounts.find(
        (a) => a.accountId === selectedAccountId && a.departmentId === selectedDepartmentId,
      );

      const accountManagementData = {
        accountId: selectedAccountId,
        departmentId: selectedDepartmentId,
        accountName: account?.accountName,
        departmentName: department?.departmentName,
        currentStep,
        stepsState,
      };

      if (currentAccountManagementId) {
        await Axios.put(
          `${process.env.REACT_APP_API_URL}/v3/super-admin/account-management-history/${currentAccountManagementId}`,
          accountManagementData,
        );
      } else {
        const response = await Axios.post(
          `${process.env.REACT_APP_API_URL}/v3/super-admin/account-management-history`,
          accountManagementData,
        );
        setCurrentAccountManagementId(response.data.id);
      }
    } catch (error) {
      console.error('Error saving account management state:', error);
    }
  };

  // Charger un account management depuis l'historique
  const loadAccountManagementFromHistory = async (accountManagementId: string) => {
    try {
      // Utiliser le endpoint /status pour récupérer toutes les données de l'onboarding
      const response = await Axios.get(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/onboarding/${accountManagementId}/status`,
      );
      const onboarding = response.data?.onboarding;
      const selectedItems = response.data?.selected_items || {};
      
      if (!onboarding) {
        message.error(t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.MESSAGES.LOAD_ACCOUNT_MANAGEMENT_ERROR'));
        return;
      }

      // Charger toutes les données disponibles
      const newStepsState: any = {};

      // Charger les users
      if (onboarding.users_json && (Array.isArray(onboarding.users_json) || onboarding.users_json.length > 0)) {
        const usersData = Array.isArray(onboarding.users_json) ? onboarding.users_json : JSON.parse(onboarding.users_json);
        newStepsState.users = {
          loading: false,
          error: false,
          status: 'finish',
          data: usersData,
          editedData: usersData,
          selectedItems: selectedItems.users || usersData.map((_: any, index: number) => index),
        };
      }

      // Charger les status
      if (onboarding.statuses_json && (Array.isArray(onboarding.statuses_json) || onboarding.statuses_json.length > 0)) {
        const statusesData = Array.isArray(onboarding.statuses_json)
          ? onboarding.statuses_json
          : JSON.parse(onboarding.statuses_json);
        newStepsState.status = {
          loading: false,
          error: false,
          status: 'finish',
          data: statusesData,
          editedData: statusesData,
          selectedItems: selectedItems.status || statusesData.map((_: any, index: number) => index),
        };
      }

      // Charger les skills
      if (onboarding.skills_json && (Array.isArray(onboarding.skills_json) || onboarding.skills_json.length > 0)) {
        const skillsData = Array.isArray(onboarding.skills_json)
          ? onboarding.skills_json
          : JSON.parse(onboarding.skills_json);
        newStepsState.skills = {
          loading: false,
          error: false,
          status: 'finish',
          data: skillsData,
          editedData: skillsData,
          selectedItems: selectedItems.skills || skillsData.map((_: any, index: number) => index),
        };
      }

      // Charger les sections
      if (onboarding.sections_json && (Array.isArray(onboarding.sections_json) || onboarding.sections_json.length > 0)) {
        const sectionsData = Array.isArray(onboarding.sections_json)
          ? onboarding.sections_json
          : JSON.parse(onboarding.sections_json);
        newStepsState.sections = {
          loading: false,
          error: false,
          status: 'finish',
          data: sectionsData,
          editedData: sectionsData,
          selectedItems: selectedItems.sections || sectionsData.map((_: any, index: number) => index),
        };
      }

      // Mettre à jour les states
      setSelectedAccountId(onboarding.account_id);
      setSelectedDepartmentId(onboarding.department_id);
      setOnboardingId(onboarding.id);
      setCurrentAccountManagementId(accountManagementId);
      setStepsState((prev) => ({
        ...prev,
        ...newStepsState,
      }));

      // Déterminer la step actuelle
      if (onboarding.current_step) {
        const stepIndex = steps.findIndex((step) => step.endpoint === onboarding.current_step);
        if (stepIndex !== -1) {
          setCurrentStep(stepIndex);
        }
      }

      form.setFieldsValue({
        accountId: onboarding.account_id,
        departmentId: onboarding.department_id,
      });

      if (onboarding.account_id) {
        await loadAccountDetails(onboarding.account_id, onboarding.department_id);
      }

      message.success(t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.MESSAGES.ACCOUNT_MANAGEMENT_LOADED'));
    } catch (error) {
      console.error('Error loading account management:', error);
      message.error(t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.MESSAGES.LOAD_ACCOUNT_MANAGEMENT_ERROR'));
    }
  };

  // Sauvegarder automatiquement après chaque changement
  useEffect(() => {
    if (selectedAccountId && selectedDepartmentId) {
      const timeoutId = setTimeout(() => {
        saveAccountManagementState();
      }, 1000);
      return () => clearTimeout(timeoutId);
    }
  }, [selectedAccountId, selectedDepartmentId, currentStep, stepsState]);

  const onValuesChange = (changedValues: Store, values: Store) => {
    if (changedValues.hasOwnProperty('accountId')) {
      form.setFieldsValue({
        departmentId: null,
      });
      setSelectedAccountId(changedValues.accountId);
      setSelectedDepartmentId(null);
      setAccountDetails(null);
      // Réinitialiser l'onboarding_id car on change de compte
      setOnboardingId(null);
      // Réinitialiser la step "general" à son état par défaut
      setStepsState((prev) => ({
        ...prev,
        general: { status: 'wait', data: [], selectedItems: [], loading: false, error: false },
      }));
      if (changedValues.accountId) {
        loadAccountDetails(changedValues.accountId);
      }
    } else if (changedValues.hasOwnProperty('departmentId')) {
      setSelectedDepartmentId(changedValues.departmentId);
      // Réinitialiser l'onboarding_id car on change de département
      setOnboardingId(null);
      // Charger les détails du compte avec le département sélectionné
      if (selectedAccountId && changedValues.departmentId) {
        loadAccountDetails(selectedAccountId, changedValues.departmentId);
      }
    }
  };

  const handleGeneralContinue = () => {
    if (!selectedAccountId || !selectedDepartmentId) {
      message.warning(t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.VALIDATION.SELECT_ACCOUNT_DEPARTMENT'));
      return;
    }

    setStepsState((prev) => ({
      ...prev,
      general: {
        ...prev.general,
        status: 'finish',
      },
    }));

    setCurrentStep(1);
  };

  const handleSkip = () => {
    const currentStepKey = steps[currentStep].key;
    setStepsState((prev) => ({
      ...prev,
      [currentStepKey]: {
        ...prev[currentStepKey],
        status: 'skip',
        data: [],
        selectedItems: [],
        editedData: [],
      },
    }));

    form.setFieldsValue({
      textData: '',
      file: [],
    });

    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleParse = async () => {
    const currentStepKey = steps[currentStep].key;
    const currentStepData = steps[currentStep];

    if (!selectedAccountId || !selectedDepartmentId) {
      message.warning(t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.VALIDATION.SELECT_ACCOUNT_DEPARTMENT'));
      return;
    }

    setStepsState((prev) => ({
      ...prev,
      [currentStepKey]: {
        ...prev[currentStepKey],
        loading: true,
        error: false,
        status: 'process',
      },
    }));

    try {
      const formValues = form.getFieldsValue();
      const hasFile = formValues.file && formValues.file.length > 0;
      const hasTextData = formValues.textData && formValues.textData.trim().length > 0;

      // Validation : au moins fulltext ou file doit être fourni
      if (!hasTextData && !hasFile) {
        message.warning('Veuillez fournir soit du texte, soit un fichier');
        setStepsState((prev) => ({
          ...prev,
          [currentStepKey]: {
            ...prev[currentStepKey],
            loading: false,
            error: false,
            status: 'wait',
          },
        }));
        return;
      }

      let requestData: any;
      let headers: any = {};

      // Pour users avec fichier, utiliser FormData
      // Pour les autres endpoints ou users avec texte, utiliser JSON
      if (currentStepData.endpoint === 'users' && hasFile) {
        const formData = new FormData();
        // FormData envoie tout comme string, le serveur convertira en integer
        formData.append('account_id', selectedAccountId);
        formData.append('department_id', selectedDepartmentId);

        if (onboardingId) {
          formData.append('onboarding_id', onboardingId.toString());
        }

        const file = formValues.file[0].originFileObj || formValues.file[0];
        formData.append('file', file);

        requestData = formData;
        headers['Content-Type'] = 'multipart/form-data';
      } else {
        // Utiliser JSON pour tous les autres cas
        requestData = {
          account_id: parseInt(selectedAccountId, 10),
          department_id: parseInt(selectedDepartmentId, 10),
        };

        if (onboardingId) {
          requestData.onboarding_id = onboardingId;
        }

        // Envoyer fulltext (un seul paramètre selon la doc)
        if (hasTextData) {
          requestData.fulltext = formValues.textData.trim();
        }

        headers['Content-Type'] = 'application/json';
      }

      const response = await Axios.post(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/onboarding/${currentStepData.endpoint}/parse`,
        requestData,
        { headers },
      );

      // Récupérer l'onboarding_id (le traitement est asynchrone)
      const newOnboardingId = response.data?.onboarding_id;
      if (!newOnboardingId) {
        throw new Error('Aucun onboarding_id retourné');
      }

      // Sauvegarder onboarding_id si retourné
      if (newOnboardingId) {
        setOnboardingId(newOnboardingId);
      }

      // Initialiser la progression pour cet import
      setImportProgress((prev) => ({
        ...prev,
        [newOnboardingId]: {
          onboardingId: newOnboardingId,
          stepKey: currentStepKey,
          percentage: 0,
          message: 'Démarrage du traitement...',
          status: 'processing',
          currentStep: currentStepData.endpoint || '',
        },
      }));

      // Marquer l'étape comme en cours de traitement
      setStepsState((prev) => ({
        ...prev,
        [currentStepKey]: {
          ...prev[currentStepKey],
          loading: true,
          error: false,
          status: 'process',
        },
      }));

      // Vérifier le statut initial au cas où le traitement serait déjà terminé
      checkOnboardingStatus(newOnboardingId);
    } catch (error: any) {
      setStepsState((prev) => ({
        ...prev,
        [currentStepKey]: {
          ...prev[currentStepKey],
          loading: false,
          error: true,
          status: 'error',
        },
      }));
      message.error(extractApiError(error) || t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.MESSAGES.PARSE_ERROR'));
    }
  };

  // Marquer l'étape comme complétée après sélection (pas besoin d'endpoint confirm selon la doc)
  const handleConfirm = () => {
    const currentStepKey = steps[currentStep].key;
    const stepState = stepsState[currentStepKey];

    if (stepState.selectedItems.length === 0) {
      message.warning(t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.VALIDATION.SELECT_AT_LEAST_ONE'));
      return;
    }

    // Marquer comme finish (les données sont déjà sauvegardées lors du parse avec temp_id)
    setStepsState((prev) => ({
      ...prev,
      [currentStepKey]: {
        ...prev[currentStepKey],
        status: 'finish',
      },
    }));

    message.success(
      t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.MESSAGES.SUCCESS', {
        count: stepState.selectedItems.length,
      }),
    );

    form.setFieldsValue({
      textData: '',
      file: [],
    });

    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleSelectAll = () => {
    const currentStepKey = steps[currentStep].key;
    const stepState = stepsState[currentStepKey];
    const allSelected = stepState.selectedItems.length === stepState.data.length;

    setStepsState((prev) => ({
      ...prev,
      [currentStepKey]: {
        ...prev[currentStepKey],
        selectedItems: allSelected ? [] : stepState.data.map((_: any, index: number) => index),
      },
    }));
  };

  const handleToggleItem = (index: number) => {
    const currentStepKey = steps[currentStep].key;
    const stepState = stepsState[currentStepKey];
    const isSelected = stepState.selectedItems.includes(index);

    setStepsState((prev) => ({
      ...prev,
      [currentStepKey]: {
        ...prev[currentStepKey],
        selectedItems: isSelected
          ? stepState.selectedItems.filter((i) => i !== index)
          : [...stepState.selectedItems, index],
      },
    }));
  };

  // Modifier une valeur dans le tableau
  const handleEditData = (index: number, field: string, value: any) => {
    const currentStepKey = steps[currentStep].key;
    const stepState = stepsState[currentStepKey];
    const editedData = stepState.editedData || stepState.data;

    const newEditedData = [...editedData];
    newEditedData[index] = {
      ...newEditedData[index],
      [field]: value,
    };

    setStepsState((prev) => ({
      ...prev,
      [currentStepKey]: {
        ...prev[currentStepKey],
        editedData: newEditedData,
      },
    }));
  };

  // Finaliser l'account management en utilisant /assignments selon la doc
  const handleFinalizeAccountManagement = async () => {
    if (!selectedAccountId || !selectedDepartmentId || !onboardingId) {
      message.warning(t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.VALIDATION.SELECT_ACCOUNT_DEPARTMENT'));
      return;
    }

    // Récupérer les users sélectionnés avec leurs affectations
    const users =
      stepsState.users.editedData?.filter((_: any, index: number) => stepsState.users.selectedItems.includes(index)) ||
      [];

    // Récupérer les lignes cochées (et éventuellement éditées) des autres étapes.
    // Une étape peut être vide: on doit pouvoir finaliser avec uniquement des skills et/ou des status.
    const getSelectedRows = (stepKey: string) =>
      stepsState[stepKey].editedData?.filter((_: any, index: number) =>
        stepsState[stepKey].selectedItems.includes(index),
      ) || [];

    const skills = getSelectedRows('skills');
    const statuses = getSelectedRows('status');
    const sections = getSelectedRows('sections');

    if (users.length === 0 && skills.length === 0 && statuses.length === 0 && sections.length === 0) {
      message.warning(t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.VALIDATION.SELECT_AT_LEAST_ONE'));
      return;
    }

    // Construire les assignments selon la doc
    const assignments = users.map((user: any) => {
      const assignment: any = {
        user_temp_id: user.temp_id,
      };

      // Ajouter skill_temp_ids si assignés
      if (user.assigned_skills && user.assigned_skills.length > 0) {
        assignment.skill_temp_ids = user.assigned_skills;
      }

      // Ajouter status_temp_id si assigné
      if (user.assigned_status) {
        assignment.status_temp_id = user.assigned_status;
      }

      // Ajouter section_temp_ids si assignés
      if (user.assigned_sections && user.assigned_sections.length > 0) {
        assignment.section_temp_ids = user.assigned_sections;
      }

      return assignment;
    });

    setStepsState((prev) => ({
      ...prev,
      final: {
        ...prev.final,
        loading: true,
      },
    }));

    try {
      const response = await Axios.post(`${process.env.REACT_APP_API_URL}/v3/super-admin/onboarding/assignments`, {
        onboarding_id: onboardingId,
        assignments: assignments,
        skills: skills,
        statuses: statuses,
        sections: sections,
      });

      setStepsState((prev) => ({
        ...prev,
        final: {
          ...prev.final,
          loading: false,
          status: 'finish',
        },
      }));

      message.success(t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.MESSAGES.ACCOUNT_MANAGEMENT_FINALIZED'));
    } catch (error: any) {
      setStepsState((prev) => ({
        ...prev,
        final: {
          ...prev.final,
          loading: false,
          error: true,
          status: 'error',
        },
      }));
      message.error(extractApiError(error) || t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.MESSAGES.FINALIZE_ERROR'));
    }
  };

  const getStepStatus = (stepIndex: number): StepStatus => {
    const stepKey = steps[stepIndex].key;
    return stepsState[stepKey].status;
  };

  const handleStepClick = (clickedStepIndex: number) => {
    if (clickedStepIndex === currentStep) {
      return;
    }

    // Si on est sur la step "general" (index 0) et que account et department sont sélectionnés,
    // marquer automatiquement la step comme "finish" avant de changer
    if (currentStep === 0 && selectedAccountId && selectedDepartmentId) {
      setStepsState((prev) => ({
        ...prev,
        general: {
          ...prev.general,
          status: 'finish',
        },
      }));
    }

    // Si on clique sur une étape autre que "general", vérifier que account et department sont sélectionnés
    if (clickedStepIndex > 0 && (!selectedAccountId || !selectedDepartmentId)) {
      message.warning(t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.VALIDATION.SELECT_ACCOUNT_DEPARTMENT'));
      return;
    }

    setStepsState((prev) => {
      const newState = { ...prev };

      // Si on quitte la step actuelle pour aller vers une autre
      if (clickedStepIndex !== currentStep) {
        const currentStepKey = steps[currentStep].key;
        const currentStepState = prev[currentStepKey];

        // Pour la step "general", si account et department sont sélectionnés, marquer comme "finish"
        // Sinon, marquer comme "skip" seulement si elle n'est pas déjà "finish"
        if (currentStepKey === 'general') {
          if (selectedAccountId && selectedDepartmentId) {
            newState[currentStepKey] = {
              ...currentStepState,
              status: 'finish' as StepStatus,
            };
          } else if (currentStepState.status !== 'finish') {
            newState[currentStepKey] = {
              ...currentStepState,
              status: 'skip' as StepStatus,
            };
          }
        } else {
          // Pour les autres steps, marquer comme "skipped" seulement si elles ne sont pas "finish"
          if (currentStepState.status !== 'finish') {
            newState[currentStepKey] = {
              ...currentStepState,
              status: 'skip' as StepStatus,
              data: [],
              selectedItems: [],
              editedData: currentStepState.editedData || [],
            };
          }
        }

        // Marquer toutes les étapes intermédiaires comme "skipped" seulement si elles ne sont pas "finish"
        // Les étapes complétées gardent leur statut "finish"
        const startIndex = Math.min(currentStep, clickedStepIndex);
        const endIndex = Math.max(currentStep, clickedStepIndex);

        for (let i = startIndex + 1; i < endIndex; i++) {
          const stepKey = steps[i].key;
          const stepState = prev[stepKey];
          if (stepState.status !== 'finish') {
            newState[stepKey] = {
              ...stepState,
              status: 'skip' as StepStatus,
              data: [],
              selectedItems: [],
              editedData: stepState.editedData || [],
            };
          }
        }
      }

      return newState;
    });

    setCurrentStep(clickedStepIndex);
    form.setFieldsValue({
      textData: '',
      file: [],
    });
  };

  const currentStepKey = steps[currentStep].key;
  const currentStepState = stepsState[currentStepKey];

  const getStepIcon = (stepIndex: number) => {
    const status = getStepStatus(stepIndex);
    if (status === 'finish') {
      return <CheckCircleOutlined />;
    } else if (status === 'skip') {
      return <MinusCircleOutlined />;
    } else if (status === 'error') {
      return <CloseCircleOutlined />;
    } else if (status === 'process' && stepIndex === currentStep) {
      return <LoadingOutlined />;
    }
    return <div className="step-number">{stepIndex + 1}</div>;
  };

  // Rendre la barre de progression pour les imports actifs
  const renderProgressBar = () => {
    const currentStepKey = steps[currentStep].key;
    // Afficher les imports actifs pour la step actuelle
    const activeImports = Object.values(importProgress).filter(
      (progress) => progress.stepKey === currentStepKey && progress.status === 'processing',
    );

    if (activeImports.length === 0) return null;

    return (
      <div className="progress-bars-container">
        {activeImports.map((progress) => (
          <div key={progress.onboardingId} className="progress-bar-wrapper">
            <Progress percent={progress.percentage} status="active" />
            <div className="progress-message">{progress.message}</div>
          </div>
        ))}
      </div>
    );
  };

  // Rendre la barre d'erreur pour les imports échoués
  const renderErrorBar = () => {
    const currentStepKey = steps[currentStep].key;
    const failedImports = Object.values(importProgress).filter(
      (progress) => progress.stepKey === currentStepKey && progress.status === 'failed',
    );

    if (failedImports.length === 0) return null;

    return (
      <div className="error-bars-container">
        {failedImports.map((progress) => (
          <div key={progress.onboardingId} className="error-bar-wrapper">
            <div className="error-message">
              <CloseCircleOutlined style={{ color: colors.red, marginRight: 8 }} />
              {progress.error || progress.message}
            </div>
            <Button
              type="link"
              size="small"
              onClick={() => {
                setImportProgress((prev) => {
                  const newProgress = { ...prev };
                  delete newProgress[progress.onboardingId];
                  return newProgress;
                });
              }}
            >
              Fermer
            </Button>
          </div>
        ))}
      </div>
    );
  };

  // Rendre le tableau éditable pour les étapes avec données JSON
  const renderEditableTable = () => {
    const currentStepData = steps[currentStep];
    const stepState = stepsState[currentStepKey];
    const editedData = stepState.editedData || stepState.data;
    const fields = currentStepData.fields || [];

    if (editedData.length === 0) return null;

    // Détecter toutes les colonnes disponibles dans les données
    const allFields = new Set<string>();
    editedData.forEach((item: any) => {
      if (item && typeof item === 'object') {
        Object.keys(item).forEach((key) => {
          // Exclure les champs spéciaux qui ne doivent pas être affichés comme colonnes
          if (!['temp_id', 'assigned_skills', 'assigned_status', 'assigned_sections'].includes(key)) {
            allFields.add(key);
          }
        });
      }
    });

    // Utiliser toutes les colonnes disponibles, ou les champs définis si aucune donnée
    const fieldsToDisplay = allFields.size > 0 ? Array.from(allFields) : fields;

    const columns = [
      {
        title: '',
        key: 'checkbox',
        width: 50,
        render: (_: any, record: any, index: number) => (
          <Checkbox checked={stepState.selectedItems.includes(index)} onChange={() => handleToggleItem(index)} />
        ),
      },
      ...fieldsToDisplay.map((field: string) => ({
        title: field.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
        dataIndex: field,
        key: field,
        render: (text: any, record: any, index: number) => {
          // Gérer les tableaux et objets
          const displayValue = Array.isArray(text)
            ? text.join(', ')
            : typeof text === 'object' && text !== null
            ? JSON.stringify(text)
            : text ?? '';

          return (
            <AntInput
              value={displayValue}
              onChange={(e) => handleEditData(index, field, e.target.value)}
              style={{ border: 'none', padding: 0 }}
            />
          );
        },
      })),
    ];

    return (
      <div className="editable-table-container">
        <div className="table-header">
          <h3>
            {t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.SELECTION.TITLE', {
              count: editedData.length,
            })}
          </h3>
          <Button type="link" onClick={handleSelectAll} className="select-all-btn">
            {stepState.selectedItems.length === editedData.length
              ? t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.SELECTION.DESELECT_ALL')
              : t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.SELECTION.SELECT_ALL')}
          </Button>
        </div>
        <Table
          dataSource={editedData}
          columns={columns}
          rowKey={(record, index) => index?.toString() || ''}
          pagination={false}
          scroll={{ x: 'max-content', y: 400 }}
        />
        <div className="confirm-actions">
          <Button
            type="primary"
            size="large"
            onClick={handleConfirm}
            loading={stepState.loading}
            disabled={stepState.selectedItems.length === 0}
            className="confirm-btn"
          >
            {t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.SELECTION.CONFIRM_BUTTON', {
              count: stepState.selectedItems.length,
            })}
          </Button>
        </div>
      </div>
    );
  };

  // Rendre l'étape final avec les users et leurs liens
  const renderFinalStep = () => {
    const users =
      stepsState.users.editedData?.filter((_: any, index: number) => stepsState.users.selectedItems.includes(index)) ||
      [];
    const sections =
      stepsState.sections.editedData?.filter((_: any, index: number) =>
        stepsState.sections.selectedItems.includes(index),
      ) || [];
    const skills =
      stepsState.skills.editedData?.filter((_: any, index: number) =>
        stepsState.skills.selectedItems.includes(index),
      ) || [];
    const userStatus =
      stepsState.status.editedData?.filter((_: any, index: number) =>
        stepsState.status.selectedItems.includes(index),
      ) || [];

    // Détecter toutes les colonnes disponibles dans les données utilisateur
    const allUserFields = new Set<string>();
    users.forEach((user: any) => {
      if (user && typeof user === 'object') {
        Object.keys(user).forEach((key) => {
          // Exclure les champs spéciaux d'affectation et temp_id qui sont gérés séparément
          if (!['assigned_skills', 'assigned_status', 'assigned_sections', 'temp_id'].includes(key)) {
            allUserFields.add(key);
          }
        });
      }
    });

    // Construire les colonnes dynamiquement selon les données disponibles
    const columns: any[] = [
      {
        title: '',
        key: 'checkbox',
        width: 50,
        fixed: 'left' as const,
      },
      // Ajouter toutes les colonnes de données utilisateur
      ...Array.from(allUserFields).map((field: string) => ({
        title: field.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
        dataIndex: field,
        key: field,
        width: 150,
        render: (text: any) => {
          if (text === null || text === undefined) return '';
          if (Array.isArray(text)) return text.join(', ');
          if (typeof text === 'object') return JSON.stringify(text);
          return String(text);
        },
      })),
    ];

    // Ajouter la colonne Sections seulement s'il y a des sections
    if (sections.length > 0) {
      columns.push({
        title: t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.FINAL.SECTIONS'),
        key: 'sections',
        render: (record: any) => {
          const tagRender = (props: any) => {
            const { label, value, closable, onClose } = props;
            const section = sections.find((s: any) => s.temp_id === value);
            const bgColor = section?.color || '#A7C7E7';
            const textColor = getContrast(bgColor);

            return (
              <Tag
                closable={closable}
                onClose={onClose}
                style={{
                  backgroundColor: bgColor,
                  color: textColor,
                  border: 'none',
                  margin: '2px',
                  width: 'fit-content',
                  display: 'inline-block',
                }}
              >
                {label}
              </Tag>
            );
          };

          return (
            <Select
              mode="multiple"
              placeholder={t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.FINAL.SELECT_SECTIONS')}
              style={{ width: '100%', maxWidth: '300px' }}
              value={record.assigned_sections || []}
              tagRender={tagRender}
              dropdownStyle={{ minWidth: '400px' }}
              dropdownMatchSelectWidth={false}
              onChange={(values: string[]) => {
                const userIndex = users.findIndex((u: any) => u.temp_id === record.temp_id);
                if (userIndex !== -1) {
                  const newUsers = [...users];
                  newUsers[userIndex] = {
                    ...newUsers[userIndex],
                    assigned_sections: values,
                  };
                  setStepsState((prev) => ({
                    ...prev,
                    users: {
                      ...prev.users,
                      editedData: newUsers,
                    },
                  }));
                }
              }}
            >
              {sections.map((section: any) => {
                const bgColor = section?.color || '#A7C7E7';
                const textColor = getContrast(bgColor);
                return (
                  <Option key={section.temp_id} value={section.temp_id}>
                    <Tag
                      style={{
                        backgroundColor: bgColor,
                        color: textColor,
                        border: 'none',
                        marginRight: '0 !important',
                      }}
                    >
                      {section.name}
                    </Tag>
                  </Option>
                );
              })}
            </Select>
          );
        },
      });
    }

    // Ajouter la colonne Skills seulement s'il y a des skills
    if (skills.length > 0) {
      columns.push({
        title: t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.FINAL.SKILLS'),
        key: 'skills',
        render: (record: any) => {
          const tagRender = (props: any) => {
            const { label, value, closable, onClose } = props;
            const skill = skills.find((s: any) => s.temp_id === value);
            const bgColor = skill?.color || '#A7C7E7';
            const textColor = getContrast(bgColor);

            return (
              <Tag
                closable={closable}
                onClose={onClose}
                style={{
                  backgroundColor: bgColor,
                  color: textColor,
                  border: 'none',
                  margin: '2px',
                  width: 'fit-content',
                  display: 'inline-block',
                }}
              >
                {label}
              </Tag>
            );
          };

          return (
            <Select
              mode="multiple"
              placeholder={t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.FINAL.SELECT_SKILLS')}
              style={{ width: '100%', maxWidth: '300px' }}
              value={record.assigned_skills || []}
              tagRender={tagRender}
              dropdownStyle={{ minWidth: '400px' }}
              dropdownMatchSelectWidth={false}
              onChange={(values: string[]) => {
                const userIndex = users.findIndex((u: any) => u.temp_id === record.temp_id);
                if (userIndex !== -1) {
                  const newUsers = [...users];
                  newUsers[userIndex] = {
                    ...newUsers[userIndex],
                    assigned_skills: values,
                  };
                  setStepsState((prev) => ({
                    ...prev,
                    users: {
                      ...prev.users,
                      editedData: newUsers,
                    },
                  }));
                }
              }}
            >
              {skills.map((skill: any) => {
                const bgColor = skill?.color || '#A7C7E7';
                const textColor = getContrast(bgColor);
                return (
                  <Option key={skill.temp_id} value={skill.temp_id}>
                    <Tag
                      style={{
                        backgroundColor: bgColor,
                        color: textColor,
                        border: 'none',
                        marginRight: '0 !important',
                      }}
                    >
                      {skill.name}
                    </Tag>
                  </Option>
                );
              })}
            </Select>
          );
        },
      });
    }

    // Ajouter la colonne Status
    columns.push({
      title: t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.FINAL.STATUS'),
      key: 'status',
      render: (record: any) => (
        <Select
          placeholder={t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.FINAL.SELECT_STATUS')}
          style={{ width: '100%' }}
          value={record.assigned_status || undefined}
          onChange={(value: string) => {
            const userIndex = users.findIndex((u: any) => u.temp_id === record.temp_id);
            if (userIndex !== -1) {
              const newUsers = [...users];
              newUsers[userIndex] = {
                ...newUsers[userIndex],
                assigned_status: value,
              };
              setStepsState((prev) => ({
                ...prev,
                users: {
                  ...prev.users,
                  editedData: newUsers,
                },
              }));
            }
          }}
        >
          {userStatus.map((status: any) => (
            <Option key={status.temp_id} value={status.temp_id}>
              {status.name}
            </Option>
          ))}
        </Select>
      ),
    });

    return (
      <div className="final-step-container">
        <Table
          dataSource={users}
          columns={columns}
          rowKey={(record) => record.temp_id || record.email}
          pagination={false}
          scroll={{ x: 'max-content', y: 600 }}
        />
      </div>
    );
  };

  return (
    <div>
      <div className={className}>
        <div className="import-layout">
          {/* History Sidebar */}
          <div className={`history-sidebar ${historySidebarCollapsed ? 'collapsed' : ''}`}>
            <div className="history-sidebar-header">
              <Button
                type="text"
                icon={historySidebarCollapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
                onClick={() => setHistorySidebarCollapsed(!historySidebarCollapsed)}
                className="collapse-button"
              />
              {!historySidebarCollapsed && (
                <>
                  <h3 className="history-title">
                    <HistoryOutlined /> {t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.HISTORY.TITLE')}
                  </h3>
                </>
              )}
            </div>
            {!historySidebarCollapsed && (
              <div className="history-list">
                {loadingHistory ? (
                  <div className="loading-history">Chargement...</div>
                ) : accountManagementHistory.length === 0 ? (
                  <div className="empty-history">Aucun account management</div>
                ) : (
                  accountManagementHistory.map((accountManagementItem) => (
                    <div
                      key={accountManagementItem.id}
                      className={`history-item ${
                        currentAccountManagementId === accountManagementItem.id ? 'active' : ''
                      }`}
                      onClick={() => loadAccountManagementFromHistory(accountManagementItem.id)}
                    >
                      <div className="history-item-header">
                        <strong>{accountManagementItem.accountName}</strong>
                        <span className="history-date">
                          {new Date(accountManagementItem.updatedAt).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="history-item-details">
                        {accountManagementItem.departmentName} - Étape {accountManagementItem.currentStep + 1}/
                        {steps.length}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Main Sidebar */}
          <div className="sidebar">
            <div className="sidebar-header">
              <h1 className="sidebar-title">{t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.TITLE')}</h1>
              <p className="sidebar-subtitle">{t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.SIDEBAR_SUBTITLE')}</p>
            </div>
            <div className="steps-list">
              {steps.map((step, index) => {
                const status = getStepStatus(index);
                const isActive = index === currentStep;
                const isCompleted = status === 'finish';
                const isSkipped = status === 'skip';
                const isError = status === 'error';
                // Désactiver les étapes (sauf "general") si account et department ne sont pas sélectionnés
                const isDisabled = index > 0 && (!selectedAccountId || !selectedDepartmentId);

                return (
                  <div
                    key={step.key}
                    className={`step-item ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''} ${
                      isSkipped ? 'skipped' : ''
                    } ${isError ? 'error' : ''} ${isDisabled ? 'disabled' : ''}`}
                    onClick={() => !isDisabled && handleStepClick(index)}
                  >
                    <div className="step-icon-wrapper">{getStepIcon(index)}</div>
                    <div className="step-content">
                      <div className="step-title">{step.title}</div>
                      <div className="step-description">{step.description}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Content Area */}
          <div className="content-area">
            <div className="content-header">
              <div>
                <div className="step-indicator">
                  {t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.STEP_INDICATOR', {
                    step: currentStep + 1,
                    total: steps.length,
                  })}
                </div>
                <h2 className="content-title">{steps[currentStep].title}</h2>
              </div>
              {currentStepKey === 'final' && (
                <Button
                  type="primary"
                  size="large"
                  onClick={handleFinalizeAccountManagement}
                  loading={stepsState.final.loading}
                  className="finalize-btn"
                >
                  {t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.FINAL.FINALIZE_BUTTON')}
                </Button>
              )}
            </div>
            <div className="form-container">
              {currentStepKey === 'general' ? (
                <Form form={form} onValuesChange={onValuesChange} layout="vertical" size="large">
                  <div className="form-row">
                    <Form.Item
                      name="accountId"
                      label={<span className="form-label">{t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.FORM.ACCOUNT')}</span>}
                      rules={[
                        {
                          required: true,
                          message: t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.VALIDATION.SELECT_ACCOUNT_DEPARTMENT'),
                        },
                      ]}
                      className="form-item-inline"
                    >
                      <Select
                        placeholder={t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.FORM.ACCOUNT_PLACEHOLDER')}
                        showSearch
                        loading={loadingAccounts}
                        optionFilterProp="children"
                        filterOption={(input, option) => {
                          if (!option || !option.children) return false;
                          const children = String(option.children);
                          return children.toLowerCase().indexOf(input.toLowerCase()) >= 0;
                        }}
                      >
                        {[...new Map(accounts?.map((item) => [item['accountId'], item])).values()]?.map((account) => {
                          const { accountId, accountName } = account;
                          return (
                            <Option key={`account_${accountId}`} value={`${accountId}`}>
                              ({accountId}) - {accountName}
                            </Option>
                          );
                        })}
                      </Select>
                    </Form.Item>
                    <Form.Item
                      name="departmentId"
                      label={<span className="form-label">{t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.FORM.DEPARTMENT')}</span>}
                      rules={[
                        {
                          required: true,
                          message: t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.VALIDATION.SELECT_ACCOUNT_DEPARTMENT'),
                        },
                      ]}
                      className="form-item-inline"
                    >
                      <Select
                        placeholder={t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.FORM.DEPARTMENT_PLACEHOLDER')}
                        showSearch
                        loading={loadingAccounts}
                        optionFilterProp="children"
                        filterOption={(input, option) => {
                          if (!option || !option.children) return false;
                          const children = String(option.children);
                          return children.toLowerCase().indexOf(input.toLowerCase()) >= 0;
                        }}
                      >
                        {accounts
                          ?.filter((account) => account.accountId == selectedAccountId)
                          .map((account) => {
                            const { departmentId, departmentName } = account;
                            return (
                              <Option key={`department_${departmentId}`} value={`${departmentId}`}>
                                {departmentName}
                              </Option>
                            );
                          })}
                      </Select>
                    </Form.Item>
                  </div>

                  {accountDetails && (
                    <div className="account-details">
                      <h3>{t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.GENERAL.ACCOUNT_DETAILS')}</h3>
                      <div className="account-details-grid">
                        <div className="detail-item">
                          <label>{t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.GENERAL.COMPANY')}</label>
                          <div>{accountDetails.company}</div>
                        </div>
                        <div className="detail-item">
                          <label>{t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.GENERAL.VAT')}</label>
                          <div>{accountDetails.vat}</div>
                        </div>
                        <div className="detail-item">
                          <label>{t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.GENERAL.ADDRESS')}</label>
                          <div>{accountDetails.address}</div>
                        </div>
                        <div className="detail-item">
                          <label>{t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.GENERAL.CITY')}</label>
                          <div>{accountDetails.city}</div>
                        </div>
                        <div className="detail-item">
                          <label>{t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.GENERAL.ZIP')}</label>
                          <div>{accountDetails.zip}</div>
                        </div>
                        <div className="detail-item">
                          <label>{t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.GENERAL.EMAIL')}</label>
                          <div>{accountDetails.email}</div>
                        </div>
                        <div className="detail-item">
                          <label>{t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.GENERAL.PHONE')}</label>
                          <div>{accountDetails.phone}</div>
                        </div>
                        <div className="detail-item">
                          <label>{t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.GENERAL.CONTACT')}</label>
                          <div>
                            {accountDetails.firstname} {accountDetails.lastname}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="actions">
                    <Button
                      type="primary"
                      onClick={handleGeneralContinue}
                      disabled={!selectedAccountId || !selectedDepartmentId}
                      className="continue-button"
                    >
                      {t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.FORM.CONTINUE_BUTTON')}
                    </Button>
                  </div>
                </Form>
              ) : currentStepKey === 'final' ? (
                renderFinalStep()
              ) : (
                <>
                  <Form form={form} layout="vertical" size="large">
                    <Form.Item
                      name="textData"
                      label={
                        <span className="form-label">{t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.FORM.TEXT_DATA_LABEL')}</span>
                      }
                    >
                      <TextArea
                        rows={6}
                        placeholder={t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.FORM.TEXT_DATA_PLACEHOLDER')}
                        style={{ fontFamily: 'monospace' }}
                      />
                    </Form.Item>

                    <Form.Item
                      name="file"
                      label={<span className="form-label">{t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.FORM.FILE_LABEL')}</span>}
                      valuePropName="fileList"
                      getValueFromEvent={(e) => {
                        if (Array.isArray(e)) {
                          return e;
                        }
                        return e?.fileList;
                      }}
                    >
                      <Upload beforeUpload={() => false} maxCount={1} accept=".csv,.xlsx,.xls,.txt">
                        <Button icon={<i className="icon-upload" />}>
                          {t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.FORM.FILE_BUTTON')}
                        </Button>
                      </Upload>
                    </Form.Item>

                    <div className="actions">
                      {currentStep > 0 && (
                        <Button
                          type="text"
                          icon={<ArrowLeftOutlined />}
                          onClick={() => setCurrentStep(currentStep - 1)}
                          disabled={currentStepState.loading}
                          className="back-button"
                        >
                          {t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.FORM.BACK_BUTTON')}
                        </Button>
                      )}
                      <div className="actions-right">
                        <Button
                          type="default"
                          onClick={handleSkip}
                          disabled={currentStepState.loading}
                          className="skip-button"
                        >
                          {t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.FORM.SKIP_BUTTON')}
                        </Button>
                        <Button
                          type="primary"
                          onClick={handleParse}
                          loading={currentStepState.loading}
                          className="parse-button"
                        >
                          {t('SUPER_ADMIN.ACCOUNT_MANAGEMENT.FORM.PARSE_BUTTON')}
                        </Button>
                      </div>
                    </div>
                  </Form>

                  {renderProgressBar()}
                  {renderErrorBar()}
                  {currentStepState.data.length > 0 && renderEditableTable()}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default styled(AppSuperAdminUsersImportPage)`
  position: relative;
  height: calc(100vh - 64px);
  background: linear-gradient(135deg, #f0f9ff 0%, #faf5ff 100%);
  overflow: hidden;

  .import-layout {
    display: flex;
    height: 100%;
    animation: ${fadeIn} 0.4s ease-in;
  }

  /* History Sidebar */
  .history-sidebar {
    width: 280px;
    height: 100%;
    background: white;
    border-right: 1px solid ${colors.blueLight};
    display: flex;
    flex-direction: column;
    transition: width 0.3s ease;
    box-shadow: 2px 0 8px rgba(0, 0, 0, 0.04);
    overflow: hidden;

    &.collapsed {
      width: 60px;
    }
  }

  .history-sidebar-header {
    padding: 16px;
    border-bottom: 1px solid ${colors.blueLight};
    display: flex;
    align-items: center;
    gap: 12px;

    .collapse-button {
      min-width: 32px;
    }

    .history-title {
      margin: 0;
      font-size: 16px;
      font-weight: 600;
      color: ${colors.blue};
      display: flex;
      align-items: center;
      gap: 8px;
    }
  }

  .history-list {
    flex: 1;
    overflow-y: auto;
    overflow-x: hidden;
    padding: 16px;
    min-height: 0;
    scrollbar-width: none; /* Firefox */
    -ms-overflow-style: none; /* IE and Edge */

    &::-webkit-scrollbar {
      display: none; /* Chrome, Safari, Opera */
    }
  }

  .history-item {
    padding: 12px;
    margin-bottom: 8px;
    border: 1px solid ${colors.blueLight};
    border-radius: 8px;
    cursor: pointer;
    transition: all 0.2s ease;

    &:hover {
      border-color: ${colors.bluePastel};
      background: #f8f9fa;
    }

    &.active {
      border-color: ${colors.bluePastel};
      background: linear-gradient(135deg, #f3f4f6 0%, #e5e7eb 100%);
    }

    .history-item-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 4px;

      strong {
        color: ${colors.blue};
        font-size: 14px;
      }

      .history-date {
        font-size: 12px;
        color: ${colors.grey};
      }
    }

    .history-item-details {
      font-size: 12px;
      color: ${colors.grey};
    }
  }

  .loading-history,
  .empty-history {
    text-align: center;
    padding: 24px;
    color: ${colors.grey};
    font-size: 14px;
  }

  /* Main Sidebar */
  .sidebar {
    width: 380px;
    height: 100%;
    background: white;
    border-right: 1px solid ${colors.blueLight};
    display: flex;
    flex-direction: column;
    box-shadow: 2px 0 8px rgba(0, 0, 0, 0.04);
    overflow: hidden;
  }

  .sidebar-header {
    padding: 32px 24px;
    border-bottom: 1px solid ${colors.blueLight};
  }

  .sidebar-title {
    font-size: 24px;
    font-weight: 700;
    color: ${colors.blue};
    margin: 0 0 8px 0;
    line-height: 1.3;
  }

  .sidebar-subtitle {
    font-size: 14px;
    color: ${colors.grey};
    margin: 0;
    line-height: 1.5;
  }

  .steps-list {
    flex: 1;
    padding: 24px;
    overflow-y: auto;
    overflow-x: hidden;
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-height: 0;
    scrollbar-width: none; /* Firefox */
    -ms-overflow-style: none; /* IE and Edge */

    &::-webkit-scrollbar {
      display: none; /* Chrome, Safari, Opera */
    }
  }

  .step-item {
    display: flex;
    gap: 16px;
    padding: 20px;
    border-radius: 12px;
    transition: all 0.3s ease;
    cursor: pointer;
    border: 2px solid transparent;
    background: #fafafa;

    &:hover {
      background: #f5f5f5;
      transform: translateX(4px);
    }

    &.active {
      background: linear-gradient(135deg, #f3f4f6 0%, #e5e7eb 100%);
      border-color: ${colors.bluePastel};
      box-shadow: 0 4px 12px rgba(130, 134, 246, 0.15);

      .step-icon-wrapper {
        background: ${colors.bluePastel};
        color: white;
        border-color: ${colors.bluePastel};
      }

      .step-title {
        color: ${colors.bluePastel};
        font-weight: 700;
      }
    }

    &.completed {
      .step-icon-wrapper {
        background: ${colors.green};
        color: white;
        border-color: ${colors.green};
      }

      .step-title {
        color: ${colors.green};
      }
    }

    &.skipped {
      .step-icon-wrapper {
        background: ${colors.orange};
        color: white;
        border-color: ${colors.orange};
      }

      .step-title {
        color: ${colors.orange};
      }
    }

    &.error {
      .step-icon-wrapper {
        background: ${colors.red};
        color: white;
        border-color: ${colors.red};
      }

      .step-title {
        color: ${colors.red};
      }
    }

    &.disabled {
      cursor: not-allowed;
      opacity: 0.5;

      &:hover {
        background: #fafafa;
        transform: none;
      }
    }
  }

  .step-icon-wrapper {
    width: 40px;
    height: 40px;
    min-width: 40px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: ${colors.greyLight};
    border: 2px solid ${colors.grey};
    transition: all 0.3s ease;
    font-size: 16px;
    color: ${colors.grey};

    .anticon {
      font-size: 20px;
    }
  }

  .step-number {
    font-size: 16px;
    font-weight: 600;
    color: #000;
  }

  .step-content {
    flex: 1;
    min-width: 0;
  }

  .step-title {
    font-size: 16px;
    font-weight: 600;
    color: ${colors.blue};
    margin-bottom: 6px;
    line-height: 1.4;
  }

  .step-description {
    font-size: 13px;
    color: ${colors.grey};
    line-height: 1.5;
  }

  .content-area {
    flex: 1;
    height: 100%;
    display: flex;
    flex-direction: column;
    background: white;
    margin: 24px;
    border-radius: 16px;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
    overflow: hidden;
    min-width: 0;
  }

  .content-header {
    padding: 32px 40px 24px;
    border-bottom: 1px solid ${colors.blueLight};
    background: linear-gradient(135deg, #fafafa 0%, #ffffff 100%);
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 24px;
  }

  .step-indicator {
    font-size: 14px;
    color: ${colors.bluePastel};
    font-weight: 600;
    margin-bottom: 8px;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }

  .content-title {
    font-size: 28px;
    font-weight: 700;
    color: ${colors.blue};
    margin: 0;
    line-height: 1.3;
  }

  .form-container {
    flex: 1;
    padding: 40px;
    overflow-y: auto;
    overflow-x: hidden;
    animation: ${fadeIn} 0.5s ease-in;
    min-height: 0;
    scrollbar-width: none; /* Firefox */
    -ms-overflow-style: none; /* IE and Edge */

    &::-webkit-scrollbar {
      display: none; /* Chrome, Safari, Opera */
    }
  }

  .form-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 24px;
    margin-bottom: 24px;

    @media (max-width: 768px) {
      grid-template-columns: 1fr;
    }
  }

  .form-label {
    font-weight: 600;
    color: ${colors.blue};
    font-size: 14px;
  }

  .ant-form-item-label > label {
    font-weight: 600;
    color: ${colors.blue};
    font-size: 14px;
  }

  .ant-form-item {
    margin-bottom: 24px;
  }

  .account-details {
    margin-top: 32px;
    padding: 24px;
    background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
    border-radius: 12px;
    border: 1px solid ${colors.blueLight};

    h3 {
      margin: 0 0 20px 0;
      color: ${colors.blue};
      font-size: 18px;
      font-weight: 700;
    }

    .account-details-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 16px;

      .detail-item {
        label {
          display: block;
          font-weight: 600;
          color: ${colors.grey};
          font-size: 12px;
          margin-bottom: 4px;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        div {
          color: ${colors.blue};
          font-size: 14px;
        }
      }
    }
  }

  .editable-table-container {
    margin-top: 32px;
    padding: 24px;
    background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
    border-radius: 12px;
    border: 1px solid ${colors.blueLight};

    .table-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;

      h3 {
        margin: 0;
        color: ${colors.blue};
        font-size: 18px;
        font-weight: 700;
      }

      .select-all-btn {
        font-weight: 600;
        color: ${colors.bluePastel};
        padding: 0;
        height: auto;
        font-size: 14px;

        &:hover {
          color: ${colors.bluePastel};
        }
      }
    }
  }

  .final-step-container {
    h3 {
      margin: 0 0 24px 0;
      color: ${colors.blue};
      font-size: 20px;
      font-weight: 700;
    }
  }

  .final-actions {
    margin-top: 32px;
    display: flex;
    justify-content: center;
    padding-top: 24px;
    border-top: 1px solid ${colors.blueLight};

    .finalize-btn {
      min-width: 220px;
      height: 48px;
      font-size: 16px;
      font-weight: 700;
      background: ${colors.bluePastel};
      border-color: ${colors.bluePastel};
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(130, 134, 246, 0.3);
      transition: all 0.2s ease;

      &:hover:not(:disabled) {
        background: ${colors.bluePastel};
        border-color: ${colors.bluePastel};
        transform: translateY(-2px);
        box-shadow: 0 6px 16px rgba(130, 134, 246, 0.4);
      }

      &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    }
  }

  .ant-input,
  .ant-select-selector,
  .ant-input-affix-wrapper {
    border-radius: 8px;
    border-color: ${colors.blueLight};
    transition: all 0.2s ease;

    &:hover {
      border-color: ${colors.bluePastel};
    }

    &:focus,
    &.ant-input-affix-wrapper-focused {
      border-color: ${colors.bluePastel};
      box-shadow: 0 0 0 2px rgba(130, 134, 246, 0.1);
    }
  }

  .ant-select-selector {
    border-radius: 8px !important;
  }

  .actions {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 32px;
    padding-top: 24px;
    border-top: 1px solid ${colors.blueLight};

    .back-button {
      color: ${colors.grey};
      font-weight: 500;
      padding: 0;
      height: auto;
      display: flex;
      align-items: center;
      gap: 6px;

      &:hover {
        color: ${colors.bluePastel};
      }
    }

    .actions-right {
      display: flex;
      gap: 12px;
    }

    .skip-button {
      min-width: 120px;
      height: 44px;
      font-weight: 600;
      border-radius: 8px;
      border-color: ${colors.blueLight};
      color: ${colors.grey};
      transition: all 0.2s ease;

      &:hover {
        border-color: ${colors.bluePastel};
        color: ${colors.bluePastel};
        transform: translateY(-1px);
      }
    }

    .parse-button,
    .continue-button {
      min-width: 140px;
      height: 44px;
      font-weight: 600;
      border-radius: 8px;
      background: ${colors.bluePastel};
      border-color: ${colors.bluePastel};
      box-shadow: 0 2px 8px rgba(130, 134, 246, 0.3);
      transition: all 0.2s ease;

      &:hover:not(:disabled) {
        background: ${colors.bluePastel};
        border-color: ${colors.bluePastel};
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(130, 134, 246, 0.4);
      }

      &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    }
  }

  .confirm-actions {
    display: flex;
    justify-content: center;
    padding-top: 24px;
    border-top: 1px solid ${colors.blueLight};

    .confirm-btn {
      min-width: 220px;
      height: 48px;
      font-size: 16px;
      font-weight: 700;
      background: ${colors.bluePastel};
      border-color: ${colors.bluePastel};
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(130, 134, 246, 0.3);
      transition: all 0.2s ease;

      &:hover:not(:disabled) {
        background: ${colors.bluePastel};
        border-color: ${colors.bluePastel};
        transform: translateY(-2px);
        box-shadow: 0 6px 16px rgba(130, 134, 246, 0.4);
      }

      &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    }
  }

  .ant-upload {
    .ant-btn {
      border-radius: 8px;
      border-color: ${colors.blueLight};
      color: ${colors.grey};
      font-weight: 500;
      transition: all 0.2s ease;

      &:hover {
        border-color: ${colors.bluePastel};
        color: ${colors.bluePastel};
      }
    }
  }

  .progress-bars-container {
    margin-top: 24px;
    padding: 24px;
    background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
    border-radius: 12px;
    border: 1px solid ${colors.blueLight};

    .progress-bar-wrapper {
      margin-bottom: 16px;

      &:last-child {
        margin-bottom: 0;
      }

      .progress-message {
        margin-top: 8px;
        font-size: 14px;
        color: ${colors.grey};
      }
    }
  }

  .error-bars-container {
    margin-top: 24px;
    padding: 24px;
    background: linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%);
    border-radius: 12px;
    border: 1px solid ${colors.red};

    .error-bar-wrapper {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;

      &:last-child {
        margin-bottom: 0;
      }

      .error-message {
        display: flex;
        align-items: center;
        font-size: 14px;
        color: ${colors.red};
        flex: 1;
      }
    }
  }

  @media (max-width: 1024px) {
    .import-layout {
      flex-direction: column;
    }

    .history-sidebar,
    .sidebar {
      width: 100%;
      border-right: none;
      border-bottom: 1px solid ${colors.blueLight};
    }

    .steps-list {
      flex-direction: row;
      overflow-x: auto;
      padding: 16px 24px;
    }

    .step-item {
      min-width: 280px;
    }
  }
`;

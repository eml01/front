import {
  apiErrorMessage } from '@/pages/app/team/recruitment/utils';
import { useMutation,
  useQuery } from '@tanstack/react-query';
import { client } from '@/ReactQueryProvider';
import { Form,
  message } from 'antd';
import moment from 'moment';
import { useEffect,
  useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  portalAuthenticate,
  portalCancelInterview,
  portalGdprDelete,
  portalGdprExport,
  portalRequestAccess,
  portalRescheduleInterview,
  portalStatus,
  portalUpdateProfile,
  portalUploadDocument,
} from '../api';
import { PortalDocumentType, PortalProfilePayload, PortalSession, PortalStep } from '../types';

const STATUS_KEY = 'portal-status';

export const usePortalSession = () => {
  const { t } = useTranslation('recruitment');
  const [step, setStep] = useState<PortalStep>('request');

  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [session, setSession] = useState<PortalSession | null>(null);

  const [profile, setProfile] = useState<PortalProfilePayload>({});
  const [docType, setDocType] = useState<PortalDocumentType>('cv');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [cancelId, setCancelId] = useState<string | null>(null);

  const [rescheduleForm] = Form.useForm();
  const [cancelForm] = Form.useForm();

  const onError = (e: unknown) => message.error(apiErrorMessage(e, t('COMMON.LOAD_ERROR')));

  const statusQuery = useQuery({
    queryKey: [STATUS_KEY, session?.application.id],
    queryFn: () => portalStatus((session as PortalSession).sessionToken, (session as PortalSession).application.id),
    enabled: !!session,
    staleTime: Infinity,
    cacheTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    onError,
  });
  const status = statusQuery.data ?? null;

  useEffect(() => {
    if (rescheduleId == null) return;
    const iv = status?.interviews.find((x) => x.id === rescheduleId);
    rescheduleForm.setFieldsValue({ scheduledAt: iv ? moment(iv.scheduledAt) : null });
  }, [rescheduleId, status, rescheduleForm]);

  useEffect(() => {
    if (cancelId == null) return;
    cancelForm.setFieldsValue({ cancellationReason: '' });
  }, [cancelId, cancelForm]);

  const requestMutation = useMutation({
    mutationFn: (value: string) => portalRequestAccess(value),
    onSuccess: () => setStep('authenticate'),
    onError: (e) => message.error(apiErrorMessage(e, t('PUBLIC.PORTAL.REQUEST_ERROR'))),
  });

  const authenticateMutation = useMutation({
    mutationFn: async (value: string) => {
      const newSession = await portalAuthenticate(value);
      const initialStatus = await portalStatus(newSession.sessionToken, newSession.application.id);
      return { newSession, initialStatus };
    },
    onSuccess: ({ newSession, initialStatus }) => {
      setSession(newSession);
      setProfile({
        phone: newSession.candidate.phone ?? undefined,
        address: newSession.candidate.address ?? undefined,
        city: newSession.candidate.city ?? undefined,
        zip: newSession.candidate.zip ?? undefined,
        country: newSession.candidate.country ?? undefined,
        languageId: newSession.candidate.languageId ?? undefined,
      });
      client.setQueryData([STATUS_KEY, newSession.application.id], initialStatus);
      setStep('status');
    },
    onError: (e) => message.error(apiErrorMessage(e, t('PUBLIC.PORTAL.AUTH_ERROR'))),
  });

  const saveProfileMutation = useMutation({
    mutationFn: ({ sessionToken, payload }: { sessionToken: string; payload: PortalProfilePayload }) =>
      portalUpdateProfile(sessionToken, payload),
    onSuccess: () => message.success(t('PUBLIC.PORTAL.PROFILE_SAVED')),
    onError,
  });

  const uploadDocMutation = useMutation({
    mutationFn: ({
      sessionToken,
      applicationId,
      file,
      type,
    }: {
      sessionToken: string;
      applicationId: string;
      file: File;
      type: PortalDocumentType;
    }) => portalUploadDocument(sessionToken, { file, type, applicationId }),
    onSuccess: () => {
      message.success(t('PUBLIC.PORTAL.UPLOAD_DONE'));
      setDocFile(null);
    },
    onError,
  });

  const rescheduleMutation = useMutation({
    mutationFn: ({ sessionToken, id, scheduledAt }: { sessionToken: string; id: string; scheduledAt: string }) =>
      portalRescheduleInterview(sessionToken, id, scheduledAt),
    onSuccess: () => {
      message.success(t('PUBLIC.PORTAL.RESCHEDULE_DONE'));
      setRescheduleId(null);
      client.invalidateQueries({ queryKey: [STATUS_KEY] });
    },
    onError,
  });

  const cancelMutation = useMutation({
    mutationFn: ({ sessionToken, id, reason }: { sessionToken: string; id: string; reason: string }) =>
      portalCancelInterview(sessionToken, id, reason),
    onSuccess: () => {
      message.success(t('PUBLIC.PORTAL.CANCEL_DONE'));
      setCancelId(null);
      client.invalidateQueries({ queryKey: [STATUS_KEY] });
    },
    onError,
  });

  const gdprExportMutation = useMutation({
    mutationFn: (sessionToken: string) => portalGdprExport(sessionToken),
    onSuccess: () => message.success(t('PUBLIC.PORTAL.EXPORT_DONE')),
    onError,
  });

  const gdprDeleteMutation = useMutation({
    mutationFn: (sessionToken: string) => portalGdprDelete(sessionToken),
    onSuccess: () => {
      message.success(t('PUBLIC.PORTAL.DELETE_DONE'));
      client.removeQueries({ queryKey: [STATUS_KEY] });
      setSession(null);
      setProfile({});
      setEmail('');
      setToken('');
      setStep('request');
    },
    onError,
  });

  const request = () => {
    if (!email.trim()) {
      message.error(t('COMMON.REQUIRED_FIELDS'));
      return;
    }
    requestMutation.mutate(email.trim());
  };

  const authenticate = () => {
    if (!token.trim()) {
      message.error(t('COMMON.REQUIRED_FIELDS'));
      return;
    }
    authenticateMutation.mutate(token.trim());
  };

  const saveProfile = () => {
    if (!session) {
      message.error(t('PUBLIC.PORTAL.SESSION_EXPIRED'));
      return;
    }
    saveProfileMutation.mutate({ sessionToken: session.sessionToken, payload: profile });
  };

  const uploadDoc = () => {
    if (!session) {
      message.error(t('PUBLIC.PORTAL.SESSION_EXPIRED'));
      return;
    }
    if (!docFile) {
      message.error(t('COMMON.REQUIRED_FIELDS'));
      return;
    }
    uploadDocMutation.mutate({
      sessionToken: session.sessionToken,
      applicationId: session.application.id,
      file: docFile,
      type: docType,
    });
  };

  const submitReschedule = async () => {
    if (!session || !rescheduleId) return;
    let values: Record<string, unknown>;
    try {
      values = await rescheduleForm.validateFields();
    } catch {
      return;
    }
    rescheduleMutation.mutate({
      sessionToken: session.sessionToken,
      id: rescheduleId,
      scheduledAt: (values.scheduledAt as moment.Moment).clone().utc().format('YYYY-MM-DDTHH:mm:ss'),
    });
  };

  const submitCancel = async () => {
    if (!session || !cancelId) return;
    let values: Record<string, unknown>;
    try {
      values = await cancelForm.validateFields();
    } catch {
      return;
    }
    cancelMutation.mutate({
      sessionToken: session.sessionToken,
      id: cancelId,
      reason: (values.cancellationReason as string).trim(),
    });
  };

  const gdprExport = () => {
    if (!session) return;
    gdprExportMutation.mutate(session.sessionToken);
  };

  const gdprDelete = () => {
    if (!session) return;
    gdprDeleteMutation.mutate(session.sessionToken);
  };

  const busy =
    requestMutation.isLoading ||
    authenticateMutation.isLoading ||
    saveProfileMutation.isLoading ||
    uploadDocMutation.isLoading ||
    rescheduleMutation.isLoading ||
    cancelMutation.isLoading ||
    gdprExportMutation.isLoading ||
    gdprDeleteMutation.isLoading ||
    statusQuery.isFetching;

  return {
    step,
    busy,
    email,
    setEmail,
    token,
    setToken,
    status,
    profile,
    setProfile,
    docType,
    setDocType,
    docFile,
    setDocFile,
    rescheduleId,
    setRescheduleId,
    cancelId,
    setCancelId,
    rescheduleForm,
    cancelForm,
    saveProfile,
    uploadDoc,
    submitReschedule,
    submitCancel,
    request,
    authenticate,
    gdprExport,
    gdprDelete,
  };
};

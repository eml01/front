import { Spin } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { NEUTRAL_BRANDING } from '../api';
import PublicRecruitmentLayout from '../PublicRecruitmentLayout';
import { usePortalSession } from '../hooks/usePortalSession';
import { PortalRequestStep } from './PortalAccessSteps';
import { PortalAuthenticateStep } from './PortalAuthenticateStep';
import PortalModals from './PortalModals';
import PortalStatusView from './PortalStatusView';

const CandidatePortalPage: React.FC = () => {
  const { t } = useTranslation('recruitment');
  const {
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
  } = usePortalSession();

  return (
    <PublicRecruitmentLayout branding={NEUTRAL_BRANDING}>
      <PageTitle>{t('PUBLIC.PORTAL.TITLE')}</PageTitle>

      <Spin spinning={busy}>
        {step === 'request' && <PortalRequestStep email={email} onEmailChange={setEmail} onRequest={request} />}

        {step === 'authenticate' && (
          <PortalAuthenticateStep token={token} onTokenChange={setToken} onAuthenticate={authenticate} />
        )}

        {step === 'status' && status && (
          <PortalStatusView
            status={status}
            profile={profile}
            setProfile={setProfile}
            docType={docType}
            setDocType={setDocType}
            docFile={docFile}
            setDocFile={setDocFile}
            setRescheduleId={setRescheduleId}
            setCancelId={setCancelId}
            saveProfile={saveProfile}
            uploadDoc={uploadDoc}
            gdprExport={gdprExport}
            gdprDelete={gdprDelete}
          />
        )}
      </Spin>

      <PortalModals
        busy={busy}
        rescheduleId={rescheduleId}
        cancelId={cancelId}
        rescheduleForm={rescheduleForm}
        cancelForm={cancelForm}
        setRescheduleId={setRescheduleId}
        setCancelId={setCancelId}
        submitReschedule={submitReschedule}
        submitCancel={submitCancel}
      />
    </PublicRecruitmentLayout>
  );
};

const PageTitle = styled.h2`
  font-weight: 800;
`;

export default CandidatePortalPage;

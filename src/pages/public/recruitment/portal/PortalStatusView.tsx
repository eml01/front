import Icon from '@/components/icon/Icon';
import { CONTENT_LANGUAGES } from '@/pages/app/team/recruitment/constants';
import colors from '@/styles/colors';
import { Button, Form, Input, Select, Tag, Upload, message } from 'antd';
import moment from 'moment';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { PortalDocumentType, PortalProfilePayload, PortalStatus } from '../types';
import { PortalSectionStyled } from './PortalAccessSteps';

type Props = {
  status: PortalStatus;
  profile: PortalProfilePayload;
  setProfile: React.Dispatch<React.SetStateAction<PortalProfilePayload>>;
  docType: PortalDocumentType;
  setDocType: (docType: PortalDocumentType) => void;
  docFile: File | null;
  setDocFile: (docFile: File | null) => void;
  setRescheduleId: (id: string | null) => void;
  setCancelId: (id: string | null) => void;
  saveProfile: () => void;
  uploadDoc: () => void;
  gdprExport: () => void;
  gdprDelete: () => void;
};

const PortalStatusView: React.FC<Props> = ({
  status,
  profile,
  setProfile,
  docType,
  setDocType,
  docFile,
  setDocFile,
  setRescheduleId,
  setCancelId,
  saveProfile,
  uploadDoc,
  gdprExport,
  gdprDelete,
}) => {
  const { t } = useTranslation('recruitment');
  const DOC_TYPES: PortalDocumentType[] = ['cv', 'cover_letter', 'certificate', 'other'];
  const CLOSED_INTERVIEW = ['cancelled', 'completed'];
  const DOC_EXTENSIONS = ['pdf', 'doc', 'docx'];
  const DOC_MAX_BYTES = 10 * 1024 * 1024;

  const row = (label: string, value: React.ReactNode) => (
    <div className="info-row">
      <span className="row-label">{label}</span>
      <span className="row-value">{value}</span>
    </div>
  );

  return (
    <PortalStatusViewStyled>
      <div className="portal-card mb">
        <div className="section-title">{t('PUBLIC.PORTAL.STATUS')}</div>
        {row(t('PUBLIC.CAREERS_TITLE'), status.job?.title ?? '—')}
        {row(
          t('COMMON.STATUS'),
          <Tag color={colors.green}>
            {t(`PUBLIC.PORTAL.APPLICATION_STATUS.${status.status.toUpperCase()}`, status.status)}
          </Tag>,
        )}
        {status.offer &&
          row(t('OFFERS.TITLE_EDIT'), t(`OFFERS.STATUS.${status.offer.status.toUpperCase()}`, status.offer.status))}
      </div>

      {status.interviews.length > 0 && (
        <div className="portal-card mb">
          <div className="section-title">{t('DRAWER.TABS.TIMELINE')}</div>
          {status.interviews.map((iv) => (
            <div className="interview-item" key={iv.id}>
              <div className="interview-head">
                <span className="interview-type">{t(`INTERVIEWS.TYPE.${iv.type.toUpperCase()}`, iv.type)}</span>
                <span className="row-value">{moment(iv.scheduledAt).format('LLL')}</span>
              </div>
              {!CLOSED_INTERVIEW.includes(iv.status) ? (
                <div className="interview-actions">
                  <Button className="small-link-green" type="link" size="small" onClick={() => setRescheduleId(iv.id)}>
                    {t('PUBLIC.PORTAL.RESCHEDULE')}
                  </Button>
                  <Button
                    className="small-link-danger"
                    type="link"
                    size="small"
                    danger
                    onClick={() => setCancelId(iv.id)}
                  >
                    {t('PUBLIC.PORTAL.CANCEL_INTERVIEW')}
                  </Button>
                </div>
              ) : (
                <Tag className="status-tag">{t(`INTERVIEWS.STATUS.${iv.status.toUpperCase()}`, iv.status)}</Tag>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="portal-card mb">
        <div className="section-title">{t('PUBLIC.PORTAL.MY_DETAILS')}</div>
        <Form layout="vertical">
          <div className="field-row">
            <Form.Item label={t('REFERENCE.PHONE')} style={{ flex: 1 }}>
              <Input
                value={profile.phone ?? ''}
                onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
              />
            </Form.Item>
            <Form.Item label={t('PUBLIC.PORTAL.LANGUAGE')} style={{ flex: 1 }}>
              <Select
                allowClear
                value={profile.languageId ?? undefined}
                onChange={(v) => setProfile((p) => ({ ...p, languageId: (v as string) ?? null }))}
                options={CONTENT_LANGUAGES.map((l) => ({ value: l.id, label: l.label }))}
              />
            </Form.Item>
          </div>
          <Form.Item label={t('PUBLIC.PORTAL.ADDRESS')}>
            <Input
              value={profile.address ?? ''}
              onChange={(e) => setProfile((p) => ({ ...p, address: e.target.value }))}
            />
          </Form.Item>
          <div className="field-row">
            <Form.Item label={t('PUBLIC.PORTAL.CITY')} style={{ flex: 2 }}>
              <Input
                value={profile.city ?? ''}
                onChange={(e) => setProfile((p) => ({ ...p, city: e.target.value }))}
              />
            </Form.Item>
            <Form.Item label={t('PUBLIC.PORTAL.ZIP')} style={{ flex: 1 }}>
              <Input
                value={profile.zip ?? ''}
                onChange={(e) => setProfile((p) => ({ ...p, zip: e.target.value }))}
              />
            </Form.Item>
            <Form.Item label={t('PUBLIC.PORTAL.COUNTRY')} style={{ width: 90 }}>
              <Input
                maxLength={2}
                value={profile.country ?? ''}
                onChange={(e) => setProfile((p) => ({ ...p, country: e.target.value.toUpperCase() }))}
              />
            </Form.Item>
          </div>
          <Button className="green-button" type="primary" onClick={saveProfile}>
            {t('COMMON.SAVE')}
          </Button>
        </Form>
      </div>

      <div className="portal-card mb">
        <div className="section-title">{t('PUBLIC.PORTAL.UPLOAD_DOCUMENT')}</div>
        <div className="upload-row">
          <Select
            className="doc-select"
            value={docType}
            onChange={(v) => setDocType(v as PortalDocumentType)}
            options={DOC_TYPES.map((d) => ({ value: d, label: t(`PUBLIC.PORTAL.DOC_TYPE.${d.toUpperCase()}`) }))}
          />
          <Upload
            maxCount={1}
            accept=".pdf,.doc,.docx"
            beforeUpload={(file) => {
              const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
              if (!DOC_EXTENSIONS.includes(ext)) {
                message.error(t('PUBLIC.UPLOAD_INVALID_TYPE'));
                return Upload.LIST_IGNORE;
              }
              if (file.size > DOC_MAX_BYTES) {
                message.error(t('PUBLIC.UPLOAD_TOO_LARGE'));
                return Upload.LIST_IGNORE;
              }
              setDocFile(file);
              return false;
            }}
            onRemove={() => setDocFile(null)}
            fileList={docFile ? [{ uid: '-1', name: docFile.name }] : []}
          >
            <Button icon={<Icon icon={['fas', 'upload']} />}>{t('PUBLIC.PORTAL.CHOOSE_FILE')}</Button>
          </Upload>
          <Button className="green-button" type="primary" disabled={!docFile} onClick={uploadDoc}>
            {t('PUBLIC.PORTAL.UPLOAD')}
          </Button>
        </div>
      </div>

      <div className="portal-card">
        <div className="gdpr-col">
          <Button className="gdpr-link-green" type="link" onClick={gdprExport}>
            {t('PUBLIC.PORTAL.GDPR_EXPORT')}
          </Button>
          <Button className="gdpr-link-danger" type="link" danger onClick={gdprDelete}>
            {t('PUBLIC.PORTAL.GDPR_DELETE')}
          </Button>
        </div>
      </div>
    </PortalStatusViewStyled>
  );
};

const PortalStatusViewStyled = styled(PortalSectionStyled)`
  .section-title {
    font-weight: 800;
    margin-bottom: 8px;
  }

  .info-row {
    display: flex;
    justify-content: space-between;
    padding: 8px 0;
    border-bottom: 1px solid ${colors.greyLight};
  }

  .row-label {
    color: ${colors.grey};
  }

  .row-value {
    font-weight: 600;
  }

  .interview-item {
    padding: 8px 0;
    border-bottom: 1px solid ${colors.greyLight};
  }

  .interview-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .interview-type {
    color: ${colors.grey};
  }

  .interview-actions {
    display: flex;
    gap: 12px;
    margin-top: 4px;
  }

  .status-tag {
    margin-top: 4px;
  }

  .small-link-green {
    padding: 0;
    color: ${colors.green};
  }

  .small-link-danger {
    padding: 0;
  }

  .field-row {
    display: flex;
    gap: 12px;
  }

  .upload-row {
    display: flex;
    gap: 12px;
    align-items: center;
    flex-wrap: wrap;
  }

  .doc-select {
    width: 180px;
  }

  .gdpr-col {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
  }

  .gdpr-link-green {
    padding-left: 0;
    color: ${colors.green};
  }

  .gdpr-link-danger {
    padding-left: 0;
  }
`;

export default PortalStatusView;

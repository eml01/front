import AppContext from '@/pages/app/context';
import {
  EasyOnlineSendOutcome,
  easyOnlineSendOutcome,
  fetchProfileEasyOnline,
  ProfileEasyOnline,
  SentEmployee,
  sendProfileToEasyOnline,
} from '@/pages/app/settings/integrations/easy-online/api';
import { secretariatName } from '@/pages/app/settings/integrations/easy-online/installed';
import { IUser } from '@/types/user.model';
import { isAdminOrHr } from '@/utils';
import { Alert, Button, Modal, Spin, Tag } from 'antd';
import moment from 'moment-timezone';
import React, { FC, useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

/** EasyPay's field names, as the backend sends them, to their label. */
const FIELD_LABELS: Record<string, string> = {
  firstName: 'EASY_ONLINE.PROFILE.FIELDS.FIRST_NAME',
  surname: 'EASY_ONLINE.PROFILE.FIELDS.SURNAME',
  birthDate: 'EASY_ONLINE.PROFILE.FIELDS.BIRTH_DATE',
  socialSecurityNbr: 'EASY_ONLINE.PROFILE.FIELDS.SOCIAL_SECURITY_NBR',
  nationalityCountryCode: 'EASY_ONLINE.PROFILE.FIELDS.NATIONALITY_COUNTRY_CODE',
  email: 'EASY_ONLINE.PROFILE.FIELDS.EMAIL',
  privateMobileNbr: 'EASY_ONLINE.PROFILE.FIELDS.PRIVATE_MOBILE_NBR',
  maritalStatus: 'EASY_ONLINE.PROFILE.FIELDS.MARITAL_STATUS',
  street: 'EASY_ONLINE.PROFILE.FIELDS.STREET',
  houseNbr: 'EASY_ONLINE.PROFILE.FIELDS.HOUSE_NBR',
  boxNbr: 'EASY_ONLINE.PROFILE.FIELDS.BOX_NBR',
  postalCode: 'EASY_ONLINE.PROFILE.FIELDS.POSTAL_CODE',
  city: 'EASY_ONLINE.PROFILE.FIELDS.CITY',
  countryCode: 'EASY_ONLINE.PROFILE.FIELDS.COUNTRY_CODE',
};

const REASON_LABELS: Record<string, string> = {
  missing: 'EASY_ONLINE.PROFILE.REASON.MISSING',
  too_long: 'EASY_ONLINE.PROFILE.REASON.TOO_LONG',
  unmapped: 'EASY_ONLINE.PROFILE.REASON.UNMAPPED',
  invalid: 'EASY_ONLINE.PROFILE.REASON.INVALID',
};

const STATUSES: Record<string, { labelKey: string; color: string }> = {
  completed: { labelKey: 'EASY_ONLINE.PROFILE.STATUS.COMPLETED', color: 'green' },
  failed: { labelKey: 'EASY_ONLINE.PROFILE.STATUS.FAILED', color: 'red' },
  retry: { labelKey: 'EASY_ONLINE.PROFILE.STATUS.RETRY', color: 'orange' },
  ignored: { labelKey: 'EASY_ONLINE.PROFILE.STATUS.IGNORED', color: 'default' },
  pending: { labelKey: 'EASY_ONLINE.PROFILE.STATUS.PENDING', color: 'default' },
};

const LINK_STATES: Record<ProfileEasyOnline['linkState'], { labelKey: string; color: string }> = {
  linked: { labelKey: 'EASY_ONLINE.PROFILE.LINK.LINKED', color: 'green' },
  toCreate: { labelKey: 'EASY_ONLINE.PROFILE.LINK.TO_CREATE', color: 'orange' },
  pendingApproval: { labelKey: 'EASY_ONLINE.PROFILE.LINK.PENDING_APPROVAL', color: 'default' },
};

type Props = {
  user: IUser;
  className?: string;
  /** Opens the profile's own data, where what is missing is entered. */
  onOpenProfileData?: () => void;
};

/**
 * The profile's social-secretariat tab, for the secretariats on the EasyPay
 * engine (Horecafocus first). It replaces the legacy Easy Pay tab once the
 * account is linked through EasyOnline, and is read-only by design: what
 * Shyfter sends is edited in the profile's own fields, the payroll data
 * (IBAN, payment method, children) only at the secretariat.
 */
const EasyOnline: FC<Props> = ({ user, className, onOpenProfileData }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartment },
  } = useContext(AppContext);
  const [easyOnline, setEasyOnline] = useState<ProfileEasyOnline | null>(null);
  const [failed, setFailed] = useState(false);
  const [reload, setReload] = useState(0);
  // Sending the person to the secretariat: on a click only, the answer shown in a dialog.
  const [sendOpen, setSendOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<SentEmployee | null>(null);
  const [outcome, setOutcome] = useState<EasyOnlineSendOutcome | null>(null);
  const canSend = isAdminOrHr(activeDepartment?.role ?? '');

  const onSend = () => {
    setSending(true);
    setOutcome(null);
    sendProfileToEasyOnline(user.recordId!)
      .then((created) => setSent(created))
      .catch((error: any) => setOutcome(easyOnlineSendOutcome(error?.status, error?.response, error?.message)))
      .finally(() => setSending(false));
  };

  const closeSend = () => {
    setSendOpen(false);
    setOutcome(null);
    if (sent) {
      setSent(null);
      setReload((value) => value + 1);
    }
  };

  useEffect(() => {
    let current = true;
    setEasyOnline(null);
    setFailed(false);
    fetchProfileEasyOnline(user.recordId!)
      .then((data) => current && setEasyOnline(data))
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [user.recordId, reload]);

  if (failed) return null;
  if (!easyOnline) {
    return (
      <div className={className}>
        <Spin />
      </div>
    );
  }

  const timezone = activeDepartment?.timezone || 'Europe/Brussels';
  const when = (iso: string | null | undefined) =>
    iso ? moment(iso).tz(timezone).format('DD/MM/YYYY HH:mm') : t('EASY_ONLINE.NEVER');
  const fieldLabel = (field: string) => (FIELD_LABELS[field] ? t(FIELD_LABELS[field]) : field);
  const link = LINK_STATES[easyOnline.linkState];
  const secretariat = secretariatName(easyOnline.secretariat);

  return (
    <div className={className}>
      <section className="card">
        <div className="card-head">
          <h3>{t('EASY_ONLINE.PROFILE.TITLE')}</h3>
          <Tag color={link.color}>{t(link.labelKey)}</Tag>
        </div>
        <p className="subtitle">{t('EASY_ONLINE.PROFILE.SUBTITLE', { secretariat })}</p>
        <dl>
          <dt>{t('EASY_ONLINE.PROFILE.SECRETARIAT')}</dt>
          <dd className="strong">{secretariat || '-'}</dd>
          <dt>{t('EASY_ONLINE.PROFILE.EMPLOYEE_NUMBER')}</dt>
          <dd>{easyOnline.employeeNumber || '-'}</dd>
          <dt>{t('EASY_ONLINE.LAST_IMPORT')}</dt>
          <dd>{when(easyOnline.lastImportAt)}</dd>
          <dt>{t('EASY_ONLINE.LAST_PUSH')}</dt>
          <dd>{when(easyOnline.lastPushAt)}</dd>
        </dl>
        {easyOnline.linkState === 'toCreate' && (
          <Alert
            type="info"
            showIcon
            message={t('EASY_ONLINE.PROFILE.LINK.TO_CREATE_HINT')}
            description={
              canSend ? (
                <Button type="primary" className="send-btn" onClick={() => setSendOpen(true)}>
                  <i className="icon-paper-plane" /> {t('EASY_ONLINE.SEND.BUTTON', { secretariat })}
                </Button>
              ) : undefined
            }
          />
        )}
        {easyOnline.errors.length > 0 && (
          <Alert
            type="warning"
            showIcon
            message={t('EASY_ONLINE.PROFILE.ERRORS_TITLE')}
            description={
              <ul>
                {easyOnline.errors.map((error) => (
                  <li key={error.field}>
                    {fieldLabel(error.field)}
                    {REASON_LABELS[error.reason] ? ` : ${t(REASON_LABELS[error.reason])}` : ''}
                  </li>
                ))}
              </ul>
            }
          />
        )}
      </section>

      <Modal
        visible={sendOpen}
        title={t('EASY_ONLINE.SEND.TITLE', { secretariat })}
        onCancel={closeSend}
        destroyOnClose
        footer={
          sent ? (
            <Button type="primary" onClick={closeSend}>
              {t('GLOBAL.CLOSE')}
            </Button>
          ) : (
            <>
              <Button onClick={closeSend}>{t('GLOBAL.CANCEL')}</Button>
              <Button type="primary" loading={sending} onClick={onSend}>
                {t('EASY_ONLINE.SEND.ACTION')}
              </Button>
            </>
          )
        }
      >
        <p>{t('EASY_ONLINE.SEND.CONFIRM', { secretariat, number: user.recordId })}</p>
        {sending && <p role="status">{t('EASY_ONLINE.SEND.SENDING', { secretariat })}</p>}
        {sent && (
          <Alert
            type="success"
            showIcon
            message={t('EASY_ONLINE.SEND.SUCCESS', { secretariat: sent.secretariat, number: sent.employeeNumber })}
          />
        )}
        {outcome?.kind === 'incomplete' && (
          <Alert
            type="warning"
            showIcon
            message={t('EASY_ONLINE.SEND.MISSING_TITLE')}
            description={
              <>
                <ul>
                  {outcome.problems.map((problem) => (
                    <li key={problem.field}>
                      {fieldLabel(problem.field)}
                      {REASON_LABELS[problem.reason] ? ` : ${t(REASON_LABELS[problem.reason])}` : ''}
                      {' — '}
                      {t(
                        problem.place === 'address'
                          ? 'EASY_ONLINE.SEND.WHERE.ADDRESS'
                          : 'EASY_ONLINE.SEND.WHERE.IDENTITY',
                      )}
                    </li>
                  ))}
                </ul>
                {onOpenProfileData && (
                  <Button
                    type="link"
                    className="open-profile"
                    onClick={() => {
                      closeSend();
                      onOpenProfileData();
                    }}
                  >
                    {t('EASY_ONLINE.SEND.OPEN_PROFILE')}
                  </Button>
                )}
              </>
            }
          />
        )}
        {outcome?.kind === 'refused' && (
          <Alert
            type="error"
            showIcon
            message={t('EASY_ONLINE.SEND.REFUSED_TITLE', { secretariat })}
            description={
              <ul>
                {outcome.reasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            }
          />
        )}
        {outcome?.kind === 'failed' && (
          <Alert type="error" showIcon message={t('EASY_ONLINE.SEND.FAILED_TITLE')} description={outcome.message} />
        )}
      </Modal>

      <section className="card">
        <h3>{t('EASY_ONLINE.PROFILE.EVENTS_TITLE')}</h3>
        {easyOnline.events.length === 0 ? (
          <p className="subtitle">{t('EASY_ONLINE.PROFILE.EVENTS_EMPTY')}</p>
        ) : (
          <ul className="events">
            {easyOnline.events.map((event, index) => {
              const status = STATUSES[event.status] || STATUSES.pending;
              return (
                <li key={`${event.changedAt}-${index}`}>
                  <span className="date">{when(event.changedAt)}</span>
                  <span className="fields">{event.fields.map(fieldLabel).join(', ')}</span>
                  <Tag color={status.color}>{t(status.labelKey)}</Tag>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};

export default styled(EasyOnline)`
  display: flex;
  flex-direction: column;
  gap: 16px;

  .card {
    display: flex;
    flex-direction: column;
    gap: 12px;
    background: #fff;
    border: 1px solid #e2e6ef;
    border-radius: 12px;
    padding: 20px;

    h3 {
      margin: 0;
      font-size: 15px;
      font-weight: 600;
    }
  }

  .send-btn {
    margin-top: 12px;
  }

  .card-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .subtitle {
    margin: 0;
    font-size: 13px;
    color: #7f8894;
  }

  dl {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: 8px 24px;
    margin: 0;
    font-size: 13px;

    dt {
      color: #7f8894;
    }
    dd {
      margin: 0;
    }
    .strong {
      font-weight: 600;
    }
  }

  ul {
    margin: 0;
    padding-left: 18px;
  }

  .events {
    list-style: none;
    padding: 0;

    li {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 8px 0;
      font-size: 13px;
      border-top: 1px solid #f0f2f5;

      &:first-child {
        border-top: 0;
      }
    }
    .date {
      width: 130px;
      flex-shrink: 0;
      color: #7f8894;
    }
    .fields {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
`;

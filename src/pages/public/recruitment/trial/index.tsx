import Icon from '@/components/icon/Icon';
import recruitmentApi from '@/api/recruitment';
import SignaturePad from 'react-signature-pad-wrapper';
import { Alert, Button, Checkbox, Input, Spin, Upload, message } from 'antd';
import moment from 'moment';
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useParams } from 'react-router-dom';
import styled from 'styled-components';
import { getPublicCareersConfig, PublicCareersConfig } from '../api';
import CameraCapture from '../components/CameraCapture';
import FilePreview from '../components/FilePreview';
import { SignaturePadInstance } from '../types';
import { brandVars, InterFont, pageBranding, PublicFooter, PublicShellStyles, PublicTopbar } from '../careers/shell';
import { useQueryLanguage } from '../hooks/useQueryLanguage';
import { resetViewportZoom } from '../utils/viewportZoom';

type TrialView = {
  status: string;
  slots: string[];
  chosenSlot: string | null;
  durationMinutes: number;
  location: string | null;
  message: string | null;
  candidateFirstName: string;
  candidateLastName?: string | null;
  candidateDateOfBirth?: string | null;
  jobTitle: string;
  departmentId?: string;
  requiredInfo?: string[];
  infoSubmitted?: boolean;
  signed?: boolean;
  requiresSignature?: boolean;
};

const getTrial = async (token: string): Promise<TrialView> => {
  const { response } = await recruitmentApi<{ data: TrialView }>(`public/trial/${token}`);
  return response.data;
};

const chooseSlot = async (token: string, slot: string): Promise<void> => {
  await recruitmentApi<unknown>(`public/trial/${token}/choose-slot`, {
    method: 'POST',
    body: JSON.stringify({ slot }),
  });
};

const submitInfo = async (token: string, form: FormData): Promise<void> => {
  await recruitmentApi<unknown>(`public/trial/${token}/info`, { method: 'POST', body: form });
};

type ScannedCard = {
  firstName: string | null;
  lastName: string | null;
  dateOfBirth: string | null;
  nationalNumber: string | null;
};

const scanIdCard = async (token: string, front: File | null, back: File | null): Promise<ScannedCard> => {
  const form = new FormData();
  if (front) form.append('idFront', front);
  if (back) form.append('idBack', back);
  const { response } = await recruitmentApi<{ data: ScannedCard }>(`public/trial/${token}/scan-id`, {
    method: 'POST',
    body: form,
  });
  return response.data;
};

const getContract = async (token: string): Promise<string> => {
  const { response } = await recruitmentApi<{ data: { html: string } }>(`public/trial/${token}/contract`);
  return response.data.html;
};

const signContract = async (token: string, signature: string): Promise<void> => {
  await recruitmentApi<unknown>(`public/trial/${token}/sign`, {
    method: 'POST',
    body: JSON.stringify({ signature, consent: true }),
  });
};

const FILE_ACCEPT = 'image/jpeg,image/png,image/webp,application/pdf';
const FILE_MAX = 10 * 1024 * 1024;

type StepKey = 'date' | 'info' | 'sign' | 'done';

// The number the contract needs goes by a different name, and a different
// shape, in every country the module serves.
const NATIONAL_ID: Record<string, { label: string; placeholder: string }> = {
  BE: { label: 'TRIAL_PUBLIC.NISS_LABEL', placeholder: '85.09.06-305.05' },
  FR: { label: 'TRIAL_PUBLIC.NATIONAL_ID_FR', placeholder: '1 85 06 75 116 001 75' },
  NL: { label: 'TRIAL_PUBLIC.NATIONAL_ID_NL', placeholder: '111 222 333' },
  LU: { label: 'TRIAL_PUBLIC.NATIONAL_ID_LU', placeholder: '1985 0906 12327' },
  ES: { label: 'TRIAL_PUBLIC.NATIONAL_ID_ES', placeholder: '12345678Z' },
};
type CameraTarget = 'front' | 'back' | 'photo';

// The candidate lands here from the invitation email: pick a date, complete
// the requested information, then read and sign the trial contract — in the
// same branded shell as the application flow, phone-first.
const TrialPage: React.FC<{ className?: string }> = ({ className }) => {
  const { t } = useTranslation('recruitment');
  const { token } = useParams<{ token: string }>();
  const { search } = useLocation();
  const isPreview = token === 'preview';

  const [trial, setTrial] = useState<TrialView | null>(null);
  const [config, setConfig] = useState<PublicCareersConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [step, setStep] = useState<StepKey>('date');

  const [selected, setSelected] = useState<string | null>(null);
  const [niss, setNiss] = useState('');
  const [iban, setIban] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [idFront, setIdFront] = useState<File | null>(null);
  const [idBack, setIdBack] = useState<File | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanFilled, setScanFilled] = useState(false);
  const [nissMissing, setNissMissing] = useState(false);
  // Which slot the camera is shooting for, null when it is closed.
  const [camera, setCamera] = useState<CameraTarget | null>(null);
  const [contractHtml, setContractHtml] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [consentError, setConsentError] = useState(false);
  const consentRef = useRef<HTMLLabelElement | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const sigRef = useRef<SignaturePadInstance | null>(null);

  useQueryLanguage();

  const requiredInfo = trial?.requiredInfo ?? [];
  const requires = (key: string) => requiredInfo.includes(key);

  const stepFor = (data: TrialView): StepKey => {
    if (data.signed || data.status === 'signed') return 'done';
    if (data.status === 'date_chosen') {
      // No contract to sign: the date choice IS the confirmation.
      if (data.requiresSignature === false) return 'done';
      if (data.infoSubmitted || (data.requiredInfo ?? []).length === 0) return 'sign';
      return 'info';
    }
    return 'date';
  };

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        if (isPreview) {
          const params = new URLSearchParams(search);
          const dur = parseInt(params.get('dur') ?? '240', 10) || 240;
          const base = moment().add(2, 'days').hour(10).minute(0).second(0);
          const sample: TrialView = {
            status: 'proposed',
            slots: [0, 1, 2].map((i) =>
              base
                .clone()
                .add(i, 'days')
                .add(i * 2, 'hours')
                .format('YYYY-MM-DDTHH:mm:ss'),
            ),
            chosenSlot: null,
            durationMinutes: dur,
            location: null,
            message: null,
            candidateFirstName: 'Sofia',
            jobTitle: t('TRIAL_PUBLIC.SAMPLE_JOB'),
            departmentId: params.get('d') ?? undefined,
          };
          if (cancelled) return;
          setTrial(sample);
          if (sample.departmentId) {
            try {
              const cfg = await getPublicCareersConfig(sample.departmentId);
              if (!cancelled) {
                setConfig(cfg);
                setTrial({ ...sample, location: cfg.hqAddress });
              }
            } catch {
              // Neutral shell when the config is unreachable.
            }
          }
          return;
        }
        const data = await getTrial(token);
        if (cancelled) return;
        setTrial(data);
        setFirstName(data.candidateFirstName ?? '');
        setLastName(data.candidateLastName ?? '');
        setBirthDate(data.candidateDateOfBirth ?? '');
        setStep(stepFor(data));
        if (data.departmentId) {
          try {
            const cfg = await getPublicCareersConfig(data.departmentId);
            if (!cancelled) setConfig(cfg);
          } catch {
            // Neutral shell when the config is unreachable.
          }
        }
      } catch {
        if (!cancelled) setNotFound(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [token, isPreview, search, t]);

  useEffect(() => {
    if (step !== 'sign' || contractHtml || isPreview) return;
    getContract(token)
      .then(setContractHtml)
      .catch(() => message.error(t('COMMON.LOAD_ERROR')));
  }, [step, contractHtml, isPreview, token, t]);

  const branding = pageBranding(config);

  const confirmSlot = async () => {
    if (!selected || !trial) return;
    if (isPreview) {
      setTrial({ ...trial, status: 'date_chosen', chosenSlot: selected });
      setStep(requiredInfo.length ? 'info' : 'sign');
      return;
    }
    setSubmitting(true);
    try {
      await chooseSlot(token, selected);
      const next = { ...trial, status: 'date_chosen', chosenSlot: selected };
      setTrial(next);
      setStep(stepFor(next));
      resetViewportZoom();
      window.scrollTo({ top: 0 });
    } catch {
      message.error(t('COMMON.SAVE_ERROR'));
    } finally {
      setSubmitting(false);
    }
  };

  const submitInfoStep = async () => {
    if (!trial) return;
    if (requires('niss') && !niss.trim()) {
      message.error(t('TRIAL_PUBLIC.NISS_REQUIRED'));
      return;
    }
    if (requires('id_card') && (!idFront || !idBack)) {
      message.error(t('TRIAL_PUBLIC.ID_REQUIRED'));
      return;
    }
    if (requires('photo') && !photo) {
      message.error(t('TRIAL_PUBLIC.PHOTO_REQUIRED'));
      return;
    }
    const form = new FormData();
    if (niss.trim()) form.append('niss', niss.trim());
    if (iban.trim()) form.append('iban', iban.trim());
    if (firstName.trim()) form.append('firstName', firstName.trim());
    if (lastName.trim()) form.append('lastName', lastName.trim());
    if (birthDate) form.append('dateOfBirth', birthDate);
    if (idFront) form.append('idFront', idFront);
    if (idBack) form.append('idBack', idBack);
    if (photo) form.append('photo', photo);
    setSubmitting(true);
    try {
      await submitInfo(token, form);
      setTrial({ ...trial, infoSubmitted: true });
      setStep('sign');
      resetViewportZoom();
      window.scrollTo({ top: 0 });
    } catch {
      message.error(t('COMMON.SAVE_ERROR'));
    } finally {
      setSubmitting(false);
    }
  };

  const sign = async () => {
    if (!trial) return;
    const pad = sigRef.current;
    if (!pad || pad.isEmpty()) {
      message.error(t('TRIAL_PUBLIC.SIGNATURE_REQUIRED'));
      return;
    }
    if (!consent) {
      // Bring the consent box into view and light it up: on a phone it can
      // easily sit below the fold when the signature pad has the focus.
      setConsentError(true);
      consentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      message.error(t('TRIAL_PUBLIC.CONSENT_REQUIRED'));
      return;
    }
    setSubmitting(true);
    try {
      await signContract(token, pad.toDataURL('image/png'));
      setTrial({ ...trial, status: 'signed', signed: true });
      setStep('done');
      resetViewportZoom();
      window.scrollTo({ top: 0 });
    } catch {
      message.error(t('COMMON.SAVE_ERROR'));
    } finally {
      setSubmitting(false);
    }
  };

  const nationalId = NATIONAL_ID[(config?.countryCode ?? 'BE').toUpperCase()] ?? NATIONAL_ID.BE;

  // Grouped the way the country that issued it prints it, so the candidate
  // recognises their own number. Anything else is left as it was read.
  const formatNiss = (raw: string): string => {
    if (/^\d{11}$/.test(raw)) {
      return `${raw.slice(0, 2)}.${raw.slice(2, 4)}.${raw.slice(4, 6)}-${raw.slice(6, 9)}.${raw.slice(9)}`;
    }
    if (/^[12]\d{14}$/.test(raw)) {
      return `${raw[0]} ${raw.slice(1, 3)} ${raw.slice(3, 5)} ${raw.slice(5, 7)} ${raw.slice(7, 10)} ${raw.slice(
        10,
        13,
      )} ${raw.slice(13)}`;
    }
    if (/^\d{9}$/.test(raw)) {
      return `${raw.slice(0, 3)} ${raw.slice(3, 6)} ${raw.slice(6)}`;
    }
    return raw;
  };

  // Reading the card fills the fields below it. Whatever it cannot read is
  // left alone: half an answer still saves typing, and a blank is never an
  // instruction to erase what the candidate already wrote.
  const scanCard = async (front: File | null, back: File | null) => {
    if (isPreview || (!front && !back)) return;
    setScanning(true);
    try {
      const card = await scanIdCard(token, front, back);
      let filled = false;
      if (card.firstName) {
        setFirstName(card.firstName);
        filled = true;
      }
      if (card.lastName) {
        setLastName(card.lastName);
        filled = true;
      }
      if (card.dateOfBirth) {
        setBirthDate(card.dateOfBirth);
        filled = true;
      }
      if (card.nationalNumber) {
        setNiss(formatNiss(card.nationalNumber));
        filled = true;
      }
      // A Belgian card carries the number on the back only, so a candidate who
      // photographed the front alone gets told where to look rather than left
      // wondering why one field stayed empty.
      setNissMissing(!card.nationalNumber && filled);
      setScanFilled(filled);
      if (!filled) message.info(t('TRIAL_PUBLIC.SCAN_NOTHING'));
    } catch {
      // The candidate types the fields, as they did before the scan existed.
      setScanFilled(false);
    } finally {
      setScanning(false);
    }
  };

  const takeIdSide = (side: 'front' | 'back') => (file: File) => {
    if (side === 'front') {
      setIdFront(file);
      scanCard(file, idBack);
    } else {
      setIdBack(file);
      scanCard(idFront, file);
    }
  };

  const beforeFile = (setter: (f: File) => void) => (file: File) => {
    if (file.size > FILE_MAX) {
      message.error(t('PUBLIC.UPLOAD_TOO_LARGE'));
      return Upload.LIST_IGNORE;
    }
    setter(file);
    return false;
  };

  // A phone has a camera app of its own: full screen, with a shutter where
  // the thumb already is, and a review shot before it hands the picture back.
  // The in-page camera is for the laptops that have no such thing.
  const coarsePointer = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;
  const hasWebcam = !coarsePointer && typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

  const pickButtons = (setter: (f: File) => void, target: CameraTarget, accept?: string) => (
    <div className="pick-actions">
      <Upload accept={accept ?? FILE_ACCEPT} showUploadList={false} beforeUpload={beforeFile(setter)}>
        <Button icon={<Icon icon={['fas', 'upload']} />}>{t('TRIAL_PUBLIC.UPLOAD')}</Button>
      </Upload>
      {hasWebcam ? (
        <Button icon={<Icon icon={['fas', 'camera']} />} onClick={() => setCamera(target)}>
          {t('TRIAL_PUBLIC.TAKE_PHOTO')}
        </Button>
      ) : (
        // No `capture` on purpose: the phone then offers its own sheet, with
        // the camera, the photo library and the files side by side, instead of
        // locking the candidate into one of the three.
        <Upload accept="image/jpeg,image/png,image/webp" showUploadList={false} beforeUpload={beforeFile(setter)}>
          <Button icon={<Icon icon={['fas', 'camera']} />}>{t('TRIAL_PUBLIC.TAKE_PHOTO')}</Button>
        </Upload>
      )}
    </div>
  );

  // A camera capture on iOS can arrive with an empty mime type: the name is
  // the only thing left to tell a picture from a pdf.
  const isImage = (file: File) => (file.type ? file.type.startsWith('image/') : !/\.pdf$/i.test(file.name));

  const idSide = (label: string, file: File | null, setter: (f: File) => void, target: CameraTarget) => (
    <div className="id-side" key={label}>
      <div className="side-label">{label}</div>
      <Upload.Dragger
        accept={FILE_ACCEPT}
        showUploadList={false}
        beforeUpload={beforeFile(setter)}
        className="side-drop"
      >
        {file && isImage(file) ? (
          <div className="side-shot">
            <FilePreview className="side-preview" file={file} alt={label} />
            <span className="side-taken">
              <Icon icon={['fas', 'circle-check']} /> {t('TRIAL_PUBLIC.PHOTO_TAKEN')}
            </span>
          </div>
        ) : (
          <div className="side-placeholder">
            <Icon icon={['fas', file ? 'circle-check' : 'upload']} />
            <span>{file ? file.name : t('TRIAL_PUBLIC.DROP_HINT')}</span>
          </div>
        )}
      </Upload.Dragger>
      {pickButtons(setter, target)}
    </div>
  );

  const duration = trial
    ? trial.durationMinutes < 60
      ? `${trial.durationMinutes} min`
      : `${Math.floor(trial.durationMinutes / 60)} h${
          trial.durationMinutes % 60 ? ` ${trial.durationMinutes % 60}` : ''
        }`
    : '';

  const noSignature = trial?.requiresSignature === false;
  const stepsList: StepKey[] = noSignature
    ? ['date']
    : requiredInfo.length
    ? ['date', 'info', 'sign']
    : ['date', 'sign'];
  const stepIndex = step === 'done' ? stepsList.length : stepsList.indexOf(step);

  const body = () => {
    if (loading)
      return (
        <div className="card">
          <Spin style={{ display: 'block', margin: '40px auto' }} />
        </div>
      );
    if (notFound || !trial || trial.status === 'cancelled')
      return (
        <div className="card">
          <Alert type="info" showIcon message={t('TRIAL_PUBLIC.UNAVAILABLE')} />
        </div>
      );

    if (step === 'done') {
      return (
        <div className="card confirmed">
          <span className="confirmed-icon">
            <Icon icon={['fas', 'circle-check']} />
          </span>
          <h2>{t(trial.signed ? 'TRIAL_PUBLIC.SIGNED_TITLE' : 'TRIAL_PUBLIC.CONFIRMED_TITLE')}</h2>
          {trial.chosenSlot && <p className="confirmed-date">{moment(trial.chosenSlot).format('dddd LL · HH:mm')}</p>}
          {trial.location && (
            <p className="confirmed-meta">
              <Icon icon={['fas', 'location-dot']} /> {trial.location}
            </p>
          )}
          <p className="confirmed-meta">
            {t(trial.signed ? 'TRIAL_PUBLIC.SIGNED_HINT' : 'TRIAL_PUBLIC.CONFIRMED_HINT')}
          </p>
        </div>
      );
    }

    return (
      <>
        {stepsList.length > 1 && (
          <div className="steps-bar">
            {stepsList.map((s, i) => (
              <div className={`step-cell${i === stepsList.length - 1 ? ' final' : ''}`} key={s}>
                <span className={`step-number${i === stepIndex ? ' active' : ''}${i < stepIndex ? ' done' : ''}`}>
                  {i < stepIndex ? <Icon icon={['fas', 'check']} /> : i + 1}
                </span>
                <span className="step-label">{t(`TRIAL_PUBLIC.STEP_${s.toUpperCase()}`)}</span>
                {i < stepsList.length - 1 && <span className="step-line" />}
              </div>
            ))}
          </div>
        )}

        {step === 'date' && (
          <div className="card">
            <h1 className="title">{t('TRIAL_PUBLIC.TITLE', { name: trial.candidateFirstName })}</h1>
            <p className="subtitle">{t('TRIAL_PUBLIC.SUBTITLE', { job: trial.jobTitle, duration })}</p>
            {trial.location && (
              <p className="meta-line">
                <Icon icon={['fas', 'location-dot']} /> {trial.location}
              </p>
            )}
            {trial.message && <p className="recruiter-message">{trial.message}</p>}
            <div className="slot-list">
              {trial.slots.map((slot) => (
                <button
                  type="button"
                  key={slot}
                  className={`slot-card${selected === slot ? ' selected' : ''}`}
                  onClick={() => setSelected(slot)}
                >
                  <span className="slot-day">{moment(slot).format('dddd LL')}</span>
                  <span className="slot-time">
                    {moment(slot).format('HH:mm')} · {duration}
                  </span>
                </button>
              ))}
            </div>
            <Button
              className="cta"
              type="primary"
              size="large"
              block
              disabled={!selected}
              loading={submitting}
              onClick={confirmSlot}
            >
              {t('TRIAL_PUBLIC.CONFIRM')}
            </Button>
          </div>
        )}

        {step === 'info' && (
          <div className="card">
            <h1 className="title">{t('TRIAL_PUBLIC.INFO_TITLE')}</h1>
            <p className="subtitle">{t('TRIAL_PUBLIC.INFO_HINT')}</p>

            {requires('photo') && (
              <section className="info-block">
                <div className="block-title">{t('TRIAL_PUBLIC.PHOTO_SECTION')}</div>
                <div className="avatar-row">
                  {/* The circle is the obvious thing to tap: it opens the
                      same picker the buttons under it do. */}
                  <Upload
                    accept="image/jpeg,image/png,image/webp"
                    showUploadList={false}
                    beforeUpload={beforeFile(setPhoto)}
                  >
                    <div className="avatar-preview">
                      {photo ? (
                        <FilePreview file={photo} alt={t('TRIAL_PUBLIC.PHOTO_LABEL')} />
                      ) : (
                        <Icon icon={['fas', 'camera']} />
                      )}
                    </div>
                  </Upload>
                  {pickButtons(setPhoto, 'photo', 'image/jpeg,image/png,image/webp')}
                </div>
              </section>
            )}

            {requires('id_card') && (
              <section className="info-block">
                <div className="block-title">{t('TRIAL_PUBLIC.ID_SECTION')}</div>
                <div className="block-hint">
                  <Icon icon={['fas', 'wand-magic-sparkles']} />
                  <span>{t('TRIAL_PUBLIC.ID_SCAN_HINT')}</span>
                </div>
                <div className="id-grid">
                  {idSide(t('TRIAL_PUBLIC.ID_FRONT'), idFront, takeIdSide('front'), 'front')}
                  {idSide(t('TRIAL_PUBLIC.ID_BACK'), idBack, takeIdSide('back'), 'back')}
                </div>
                {scanning && (
                  <div className="scan-status">
                    <Spin size="small" /> <span>{t('TRIAL_PUBLIC.SCANNING')}</span>
                  </div>
                )}
                {!scanning && scanFilled && (
                  <div className="scan-status done">
                    <Icon icon={['fas', 'circle-check']} /> <span>{t('TRIAL_PUBLIC.SCAN_FILLED')}</span>
                  </div>
                )}
                {!scanning && nissMissing && requires('niss') && (
                  <div className="scan-status warn">
                    <Icon icon={['fas', 'circle-info']} /> <span>{t('TRIAL_PUBLIC.SCAN_NO_NISS')}</span>
                  </div>
                )}
              </section>
            )}

            {/* The identity comes last on purpose: by the time the candidate
                reads it, the card has filled it in. */}
            {(requires('id_card') || requires('niss')) && (
              <section className="info-block">
                <div className="block-title">{t('TRIAL_PUBLIC.IDENTITY_SECTION')}</div>
                <div className="field-grid">
                  <div className="field">
                    <label className="field-label">{t('TRIAL_PUBLIC.FIRST_NAME')}</label>
                    <Input maxLength={100} value={firstName} onChange={(e) => setFirstName(e.target.value)} />
                  </div>
                  <div className="field">
                    <label className="field-label">{t('TRIAL_PUBLIC.LAST_NAME')}</label>
                    <Input maxLength={100} value={lastName} onChange={(e) => setLastName(e.target.value)} />
                  </div>
                </div>
                <div className="field">
                  <label className="field-label">{t('TRIAL_PUBLIC.BIRTH_DATE')}</label>
                  <Input type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
                </div>
                {requires('niss') && (
                  <div className="field">
                    <label className="field-label">{t(nationalId.label)} *</label>
                    <Input
                      // Spain writes a letter into it, so no number pad there.
                      inputMode={nationalId.placeholder.match(/[A-Z]/) ? 'text' : 'numeric'}
                      maxLength={25}
                      value={niss}
                      onChange={(e) => setNiss(e.target.value)}
                      placeholder={nationalId.placeholder}
                    />
                  </div>
                )}
              </section>
            )}

            {requires('iban') && (
              <div className="field">
                <label className="field-label">{t('TRIAL_PUBLIC.IBAN_LABEL')} *</label>
                <Input
                  maxLength={40}
                  value={iban}
                  onChange={(e) => setIban(e.target.value)}
                  placeholder="BE68 5390 0754 7034"
                />
              </div>
            )}

            <Button className="cta" type="primary" size="large" block loading={submitting} onClick={submitInfoStep}>
              {t('TRIAL_PUBLIC.CONTINUE')}
            </Button>
          </div>
        )}

        {step === 'sign' && (
          <div className="card">
            <h1 className="title">{t('TRIAL_PUBLIC.CONTRACT_TITLE')}</h1>
            <p className="subtitle">{t('TRIAL_PUBLIC.CONTRACT_HINT')}</p>
            {contractHtml || isPreview ? (
              <iframe srcDoc={contractHtml ?? '<p></p>'} title="contract" className="contract-frame" />
            ) : (
              <Spin style={{ display: 'block', margin: '30px auto' }} />
            )}
            <div className="field-label sign-label">{t('TRIAL_PUBLIC.SIGN_LABEL')} *</div>
            <div className="signature-box">
              <SignaturePad ref={sigRef} redrawOnResize />
            </div>
            <div className="signature-actions">
              <Button size="small" type="link" onClick={() => sigRef.current?.clear()}>
                {t('TRIAL_PUBLIC.SIGN_CLEAR')}
              </Button>
            </div>
            <label ref={consentRef} className={`consent-row${consentError ? ' has-error' : ''}`}>
              <Checkbox
                checked={consent}
                onChange={(e) => {
                  setConsent(e.target.checked);
                  if (e.target.checked) setConsentError(false);
                }}
              />
              <span>{t('TRIAL_PUBLIC.CONSENT_LABEL')}</span>
            </label>
            <Button className="cta" type="primary" size="large" block loading={submitting} onClick={sign}>
              {t('TRIAL_PUBLIC.SIGN_SUBMIT')}
            </Button>
          </div>
        )}
      </>
    );
  };

  return (
    <PublicShellStyles className={className} style={brandVars(branding)}>
      <InterFont />
      <PublicTopbar branding={branding} />
      <div className="page-body">
        <div className="trial-inner">{body()}</div>
      </div>
      <PublicFooter branding={branding} />

      <CameraCapture
        open={camera !== null}
        facingMode={camera === 'photo' ? 'user' : 'environment'}
        fileName={`${camera ?? 'photo'}.jpg`}
        title={
          // eslint-disable-next-line no-nested-ternary
          camera === 'photo'
            ? t('TRIAL_PUBLIC.PHOTO_LABEL')
            : camera === 'back'
            ? t('TRIAL_PUBLIC.ID_BACK')
            : t('TRIAL_PUBLIC.ID_FRONT')
        }
        onCapture={(file) => {
          if (camera === 'photo') setPhoto(file);
          if (camera === 'front') takeIdSide('front')(file);
          if (camera === 'back') takeIdSide('back')(file);
        }}
        onClose={() => setCamera(null)}
      />
    </PublicShellStyles>
  );
};

const TrialPageStyled = styled(TrialPage)`
  .page-body {
    padding: 24px 16px 40px;
    min-height: 60vh;
  }

  .trial-inner {
    max-width: 620px;
    margin: 0 auto;
  }

  .card {
    background: #ffffff;
    border: 1px solid #e2e7ee;
    border-radius: 16px;
    padding: 24px 22px;
  }

  .steps-bar {
    display: flex;
    align-items: center;
    margin-bottom: 16px;
    padding: 0 4px;
  }

  .step-cell {
    display: flex;
    align-items: center;
    flex: 1;

    &.final {
      flex: none;
    }
  }

  .step-number {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    border: 2px solid #d5dce4;
    color: #98a2b3;
    font-weight: 700;
    font-size: 13px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: #fff;
    flex: none;

    &.active {
      border-color: var(--brand);
      color: var(--brand);
    }

    &.done {
      border-color: var(--brand);
      background: var(--brand);
      color: #fff;
    }
  }

  .step-label {
    margin-left: 8px;
    font-size: 12.5px;
    font-weight: 600;
    color: #51657a;
    white-space: nowrap;
  }

  .step-line {
    flex: 1;
    height: 2px;
    background: #e2e7ee;
    margin: 0 10px;
  }

  .title {
    font-size: 21px;
    font-weight: 800;
    margin: 0 0 6px;
    color: var(--ink);
  }

  .subtitle {
    color: #51657a;
    font-size: 15px;
    margin: 0 0 10px;
  }

  .meta-line {
    color: #51657a;
    font-size: 14px;
    margin: 0 0 4px;
  }

  .recruiter-message {
    background: var(--brand-soft);
    border-radius: 10px;
    padding: 10px 14px;
    font-size: 14px;
    white-space: pre-wrap;
  }

  .slot-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin: 18px 0 20px;
  }

  .slot-card {
    display: flex;
    flex-direction: column;
    gap: 2px;
    text-align: left;
    padding: 14px 16px;
    border: 2px solid #e2e7ee;
    border-radius: 12px;
    background: #fff;
    cursor: pointer;
    font-family: inherit;

    &.selected {
      border-color: var(--brand);
      background: var(--brand-soft);
    }
  }

  .slot-day {
    font-size: 15px;
    font-weight: 700;
    text-transform: capitalize;
    color: var(--ink);
  }

  .slot-time {
    font-size: 13.5px;
    color: #51657a;
  }

  .cta {
    height: 48px;
    border-radius: 12px;
    font-weight: 700;
    background: var(--brand);
    border-color: var(--brand);
    margin-top: 8px;

    &:hover,
    &:focus {
      background: var(--brand);
      border-color: var(--brand);
      opacity: 0.92;
    }
  }

  .field {
    margin-bottom: 16px;
  }

  .field-label {
    display: block;
    font-size: 13.5px;
    font-weight: 600;
    color: var(--ink);
    margin-bottom: 6px;
  }

  .field input {
    height: 44px;
    border-radius: 10px;
  }

  /* Safari on iOS gives date inputs their own height and centres the value:
     it has to read as one field among the others. */
  .field input[type='date'] {
    -webkit-appearance: none;
    appearance: none;
    display: block;
    width: 100%;
    min-height: 44px;
    text-align: left;
    line-height: normal;

    &::-webkit-date-and-time-value {
      text-align: left;
      margin: 0;
    }

    &::-webkit-datetime-edit {
      text-align: left;
      padding: 0;
    }
  }

  .info-block {
    border: 1px solid #e2e7ee;
    border-radius: 14px;
    padding: 16px;
    margin-bottom: 20px;
  }

  .block-title {
    font-size: 11.5px;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: #51657a;
    margin-bottom: 12px;
  }

  .block-hint {
    display: flex;
    gap: 8px;
    font-size: 12.5px;
    line-height: 1.4;
    color: #51657a;
    margin: -4px 0 14px;

    svg {
      color: var(--brand);
      margin-top: 2px;
    }
  }

  .avatar-row {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;

    .pick-actions {
      max-width: 340px;
    }
  }

  .avatar-preview {
    cursor: pointer;
    width: 104px;
    height: 104px;
    border-radius: 50%;
    background: #f6f8fa;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    color: #98a2b3;
    font-size: 24px;

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  .id-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;

    @media (max-width: 640px) {
      grid-template-columns: 1fr;
    }
  }

  .id-side {
    min-width: 0;
  }

  .side-label {
    font-size: 13px;
    color: #98a2b3;
    margin-bottom: 8px;
  }

  /* The drop area needs a height of its own: antd gives the drag zone
     height:100%, which against an auto-height parent grows without end. */
  .side-drop.ant-upload.ant-upload-drag {
    height: auto;
    min-height: 170px;
    border: 0;
    border-radius: 16px;
    background: #eef0f4;
    overflow: hidden;
    transition: background 0.15s ease;

    &:hover {
      background: #e7eaef;
    }

    .ant-upload-btn {
      height: 100%;
      padding: 0;
    }

    .ant-upload-drag-container {
      display: block;
      height: 100%;
    }
  }

  .side-placeholder {
    cursor: pointer;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 10px;
    height: 170px;
    color: #98a2b3;
    font-size: 13px;
    padding: 0 12px;
    text-align: center;
    word-break: break-word;

    svg {
      font-size: 22px;
    }
  }

  .side-shot {
    position: relative;
    height: 170px;
    background: #ffffff;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
  }

  /* Contain, not cover: a card shot in portrait must be recognisable as the
     card that was just taken, not a crop of the table it was lying on. */
  .side-preview {
    display: block;
    max-width: 100%;
    max-height: 170px;
    object-fit: contain;
  }

  .side-taken {
    position: absolute;
    left: 8px;
    bottom: 8px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.94);
    box-shadow: 0 1px 4px rgba(31, 44, 61, 0.18);
    font-size: 11.5px;
    font-weight: 600;
    color: #1a9f5d;
  }

  /* Two buttons on one line, whatever the phone is worth: grid children keep
     their content width unless told otherwise, which pushed the pair wider
     than the card and cut the second one off. */
  .pick-actions {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    width: 100%;
    margin-top: 10px;

    .ant-upload,
    .ant-upload-select {
      display: block;
      width: 100%;
      min-width: 0;
    }

    .ant-btn {
      width: 100%;
      min-width: 0;
      height: 38px;
      padding: 0 8px;
      border-radius: 10px;
      border-color: #e2e7ee;
      color: var(--ink);
      font-size: 12.5px;
      font-weight: 500;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      white-space: nowrap;
      overflow: hidden;

      span {
        overflow: hidden;
        text-overflow: ellipsis;
      }

      svg {
        flex: none;
        font-size: 12px;
      }

      &:hover {
        border-color: var(--brand);
        color: var(--brand);
      }
    }

    @media (max-width: 380px) {
      gap: 6px;

      .ant-btn {
        font-size: 11.5px;
        padding: 0 6px;
      }
    }
  }

  .scan-status {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 12px;
    font-size: 12.5px;
    color: #51657a;

    &.done {
      color: #1a9f5d;
      font-weight: 600;
    }

    &.warn {
      color: #b7791f;
      font-weight: 600;
    }
  }

  .field-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0 12px;
    margin-top: 4px;

    @media (max-width: 640px) {
      grid-template-columns: 1fr;
    }
  }

  .contract-frame {
    width: 100%;
    height: 420px;
    border: 1px solid #e2e7ee;
    border-radius: 12px;
    background: #fff;
    margin-bottom: 18px;
  }

  .sign-label {
    margin-top: 4px;
  }

  .signature-box {
    border: 1px dashed #b9c4d0;
    border-radius: 12px;
    overflow: hidden;
    background: #fff;

    canvas {
      width: 100%;
      height: 160px;
      display: block;
    }
  }

  .signature-actions {
    display: flex;
    justify-content: flex-end;
    margin: 2px 0 8px;
  }

  /* Prominent consent card: the legal step must not read as fine print. */
  .consent-row {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    font-size: 14.5px;
    font-weight: 600;
    line-height: 1.5;
    color: var(--ink);
    margin: 14px 0 14px;
    padding: 14px 16px;
    border: 2px solid #e2e7ee;
    border-radius: 12px;
    background: var(--brand-soft);
    cursor: pointer;
    transition: border-color 0.2s ease, box-shadow 0.2s ease;

    .ant-checkbox-inner {
      width: 22px;
      height: 22px;
    }

    &.has-error {
      border-color: #e5484d;
      box-shadow: 0 0 0 4px rgba(229, 72, 77, 0.15);
      animation: consent-shake 0.4s ease;
    }
  }

  @keyframes consent-shake {
    0%,
    100% {
      transform: translateX(0);
    }
    25% {
      transform: translateX(-5px);
    }
    75% {
      transform: translateX(5px);
    }
  }

  .confirmed {
    text-align: center;
  }

  .confirmed-icon {
    font-size: 40px;
    color: var(--brand);
  }

  .confirmed h2 {
    font-size: 20px;
    font-weight: 800;
    margin: 10px 0 6px;
  }

  .confirmed-date {
    font-size: 16px;
    font-weight: 700;
    text-transform: capitalize;
    margin: 0 0 4px;
  }

  .confirmed-meta {
    color: #51657a;
    font-size: 14px;
    margin: 0 0 4px;
  }
`;

export default TrialPageStyled;

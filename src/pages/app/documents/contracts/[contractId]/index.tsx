import AuthContext from '@/context';
import { AppEvents } from '@/events';
import { on } from '@/events/bus';
import { useWindowSize } from '@/hooks/use-window-size';
import TableView from '@/layouts/TableView';
import AppContext from '@/pages/app/context';
import { useDocumentSettings } from '@/pages/app/settings/documents/hooks/use-document-settings';
import colors from '@/styles/colors';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import {
  DIMONA_WORKER_TYPES,
  REGIME_TYPES,
  TINYMCE_CONTENT_STYLE,
  TINYMCE_PLUGINS,
  TINYMCE_TOOLBAR,
  appendToFilename,
  getHtmlWithCodes,
  getHtmlWithVariables,
  handleError,
  hasFeature,
  isset,
  variablesObjectToArray,
} from '@/utils';
import { Editor } from '@tinymce/tinymce-react';
import {
  Button,
  Checkbox,
  Col,
  DatePicker,
  Form,
  InputNumber,
  Modal,
  Row,
  Select,
  Spin,
  Tooltip,
  Upload,
  message,
} from 'antd';
import { useForm } from 'antd/es/form/Form';
import { RcFile } from 'antd/lib/upload';
import { default as axios } from 'axios';
import moment from 'moment';
import 'moment-timezone';
import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Prompt, useHistory, useLocation, useParams } from 'react-router-dom';
import styled from 'styled-components';
import { uploadFileToSignedUrl } from '../../api';
import ZonedTemplatePreview from '../../components/zoned-editor/zoned-template-preview';
import ZonedTemplateEditor from '../../components/zoned-editor/zoned-template-editor';
import { V4DocumentZone } from '../../types/zones.types';
import ModalVariablesUsage from '../../components/modal-variables-usage';
import { useSignatures } from '../../signatures/hooks/use-signatures';
import { V4DocumentVariables } from '../../types/index.types';
import { createContract, editContract, regenerateContract, getUploadedFilePreviews, getContract } from '../api';
import { confirmContractOverlap, findOverlappingContract } from '../utils/overlap';
import { confirmApplyDefaults, DefaultChange } from '../utils/apply-defaults';
import { useContract } from '../hooks/use-contract';
import { useContractVariables } from '../hooks/use-contract-variables';
import { useContractTemplate } from '../templates/hooks/use-contract-template';
import { useContractTemplates } from '../templates/hooks/use-contract-templates';
import { V4Contract, V4ManageContractPayload } from '../types/contracts.types';
import Header from './header';
moment.tz.setDefault('Atlantic/Reykjavik');

const { Option } = Select;

interface Props {
  className?: string;
}

const Contract: React.FC<Props> = ({ className }) => {
  const [placesOfWork, setPlacesOfWork] = useState<string[]>([]);

  // V4
  const {
    state: { users, loadingUsers, activeDepartmentId, features, featuresContext, activeSection, sections },
  } = useContext(AppContext);
  const {
    state: { userDetails },
  } = useContext(AuthContext);

  const filteredUsers = useMemo(() => {
    if (userDetails?.role === 'SUPER-ADMIN' || userDetails?.role === 'ADMIN') {
      return users;
    }

    // The sections feature can be flagged on while the account never actually
    // configures any section (no section defined, no user assigned to one).
    // In that case there is nothing to scope by, so show everyone instead of
    // filtering the recipient list down to an empty set.
    if (!hasFeature(features, FeatureSlug.SECTIONS) || sections.length === 0) {
      return users;
    }

    if (activeSection) {
      return users.filter((user) => {
        if (!user.sections) return false;
        // user.sections is a comma-separated string of section ids
        return (user.sections as any).split(',').includes(activeSection);
      });
    }

    const allSectionIds = sections.map((section) => `${section.id}`);
    return users.filter((user) => {
      if (!user.sections && !hasFeature(features, FeatureSlug.SECTIONS)) return true;
      if (!user.sections && hasFeature(features, FeatureSlug.SECTIONS) && sections.length > 0) return false;
      if (user.sections) {
        const sectionIds: any[] = (user.sections as any).split(',');
        return sectionIds.some((id) => allSectionIds.includes(id));
      }
      return true;
    });
  }, [users, activeSection, sections, userDetails]);

  const { t } = useTranslation();
  const [form] = useForm();
  const location = useLocation<any>();
  const history: any = useHistory();
  const { contractId } = useParams<any>();
  const placeholdersRef = useRef<V4DocumentVariables | null>(null);
  const editorRef = useRef<any>(null);
  const {
    userRecordId: shiftRightClickUserRecordId,
    weekHours: shiftRightClickWeekHours,
    comingFrom: shiftRightClickComingFrom,
    start: shiftRightClickStart,
    end: shiftRightClickEnd,
    salaryPeriod: shiftRightClickSalaryPeriod,
    weekDays: shiftRightClickWeekDays,
    maxDailyHours: shiftRightClickMaxDailyHours,
    salaryAmountGross: shiftRightClickSalaryAmountGross,
  } = history.location.state || {};

  const { windowSize } = useWindowSize();
  const { contract: activeContract, loading: loadingContract } = useContract(contractId);
  const { contractTemplates, loading: loadingContractTemplates } = useContractTemplates();
  const { signatures, loading: loadingSignatures } = useSignatures();
  const { documentSettings } = useDocumentSettings();
  const { contractVariables } = useContractVariables();

  const [loading, setLoading] = useState<boolean>(false);
  const [regenerating, setRegenerating] = useState<boolean>(false);
  const [modalVariablesUsageVisible, setModalVariablesUsageVisible] = useState(false);
  // Deferred zoned flow: zones are placed on the uploaded file (page
  // images) and held locally; the contract is only created on Sauvegarder.
  const [placingZones, setPlacingZones] = useState<boolean>(false);
  const [zones, setZones] = useState<V4DocumentZone[]>([]);
  const [uploadedFileImages, setUploadedFileImages] = useState<string[]>([]);
  const [hideDimonaExtra, setHideDimonaExtra] = useState(true);
  // Like the template page: upload-first, the checkbox switches to the
  // text/html editor. Editing an html contract re-enables it.
  const [htmlMode, setHtmlMode] = useState<boolean>(false);
  const [htmlContent, setHtmlContent] = useState<string>('');
  // tracks unsaved edits so "Retour" can warn before discarding them
  const [dirty, setDirty] = useState<boolean>(false);
  // set true right before an intentional navigation (Back-confirmed or post-save)
  // so the <Prompt> guard does not double-prompt on those transitions
  const skipLeaveGuardRef = useRef(false);
  const [activeTemplateId, setActiveTemplateId] = useState<string | null>(null);
  // true while a default contract template is applied after the user confirmed
  // the employee-defaults popup, so the template stage applies its own values
  // silently instead of opening a second popup
  const applyingDefaultTemplate = useRef(false);

  // warn before a full browser unload (refresh / tab close / leaving the SPA);
  // in-app route changes are handled by the <Prompt> below
  useEffect(() => {
    if (!dirty) {
      return;
    }
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);
  const [file, setFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  const [uploadedFileData, setUploadedFileData] = useState<{
    documentFiles: string[];
  } | null>(null);
  const [previewPdf, setPreviewPdf] = useState<string | null>(null);
  // toggles the zoned preview between the editable zones overlay and the
  // rendered pdf with the data already filled in
  const [showFilledPreview, setShowFilledPreview] = useState<boolean>(false);
  // source contract a NEW contract is being duplicated from: the form is
  // pre-filled from it (fields + zones, empty period) and nothing is
  // persisted until the user saves
  const [duplicateSource, setDuplicateSource] = useState<V4Contract | null>(null);

  const [activeUserRecordId, setActiveUserRecordId] = useState<string | null>(null);
  const [activeUserHrData, setActiveUserHrData] = useState<any>(null);
  const [loadingActiveUserHrData, setLoadingActiveUserHrData] = useState<boolean>(false);

  const [activeUserParams, setActiveUserParams] = useState<any>(null);
  const [loadingActiveUserParams, setLoadingActiveUserParams] = useState<boolean>(false);

  const userParams = userDetails?.params?.access;

  const newContract = contractId == 'new';
  // when auto-approve is on, saving a new contract also sends it
  const autoSend = newContract && !!documentSettings?.general?.autoApproveDocuments;
  const { state } = location as any;
  // A contract stays editable (fields + zones) until it is legally
  // signed; sending it does not lock it anymore.
  const locked = activeContract ? !!activeContract.signedAt : false;

  const { contractTemplate: activeContractTemplate, loading: loadingContractTemplate } = useContractTemplate(
    activeTemplateId,
  );

  // Selected template is zoned: the contract is generated by stamping the
  // template zones server-side; no html editor, no manual upload needed.
  const zonedTemplate = activeContractTemplate?.type === 'zoned' ? activeContractTemplate : null;

  const htmlEditorVisible =
    !locked &&
    !file &&
    !fileName &&
    !zonedTemplate &&
    activeContract?.type !== 'zoned' &&
    (htmlMode || activeContractTemplate?.type === 'html');

  // One-shot document engaged (uploaded file or template-less zoned/upload
  // contract): the template select disappears, it is one or the other.
  const oneShotDocument =
    !!file ||
    !!fileName ||
    (!!activeContract &&
      !activeContract.templateId &&
      (activeContract.type === 'zoned' || activeContract.type === 'upload'));

  useEffect(
    () =>
      on({
        [AppEvents.User['document_file_preview_generated']]: (message) => setPreviewPdf(message.pdfUrl),
      }),
    [],
  );

  useEffect(() => {
    if (!file) return;
    const upload = async () => {
      try {
        const data = await uploadFileToSignedUrl(
          [
            {
              filename: appendToFilename(file.name, `${activeDepartmentId}_${moment().unix()}`),
              filetype: file.type,
            },
          ],
          [file],
          true,
          'contract',
          // one-shot upload without template: zoned flow (zones placed
          // after creation), so the backend accepts non-docx sources
          !htmlMode && !activeContractTemplate,
        );
        setUploadedFileData(data);
      } catch (error) {
        setPreviewPdf(null);
        setFile(null);
        handleError(error);
      }
    };
    upload();
  }, [file]);

  // Poll the uploaded file's page images (zoned, one-shot contract) so
  // the zones can be placed before the contract exists.
  const isZonedUpload =
    !htmlMode && !activeContractTemplate && newContract && (!!file || duplicateSource?.type === 'zoned');

  // The zones overlay is always drawn on the BLANK source document
  // previews (the DocumentFile previews), never on the stamped render,
  // so placed/auto-filled values are not duplicated under the boxes.
  const previewDocumentFileId = isZonedUpload
    ? uploadedFileData?.documentFiles?.[0] ??
      (duplicateSource?.type === 'zoned' ? duplicateSource.documentFileId ?? undefined : undefined)
    : !file && activeContract?.type === 'zoned' && !activeContract.signedAt
    ? activeContract.documentFileId ?? undefined
    : undefined;

  useEffect(() => {
    if (!previewDocumentFileId) return;
    let mounted = true;
    let timer: any;
    const poll = async () => {
      try {
        const data = await getUploadedFilePreviews(previewDocumentFileId);
        if (!mounted) return;
        if (data.images && data.images.length > 0) {
          setUploadedFileImages(data.images);
          return;
        }
      } catch {
        // keep polling on transient errors
      }
      timer = setTimeout(poll, 3000);
    };
    poll();
    return () => {
      mounted = false;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewDocumentFileId]);

  // Add variables to the editor "variabled" selector
  useEffect(() => {
    if (contractVariables) {
      placeholdersRef.current = contractVariables;
    }
  }, [contractVariables]);

  useEffect(() => {
    setActiveUserRecordId(shiftRightClickUserRecordId);
    form.setFieldsValue({
      userRecordId: shiftRightClickUserRecordId,
    });
  }, [shiftRightClickUserRecordId]);

  useEffect(() => {
    if (!state || !state.userRecordId) return;
    setActiveUserRecordId(state.userRecordId);
  }, [window.location.pathname, state]);

  // Duplicating: pre-fill the NEW contract form from the source contract
  // (fields + zones), leaving the period empty so the user must pick new
  // dates. Nothing is persisted until they hit save.
  useEffect(() => {
    const sourceId = (state as any)?.duplicateFromId;
    if (!newContract || !sourceId || duplicateSource) return;
    let mounted = true;
    getContract(sourceId)
      .then((src) => {
        if (!mounted) return;
        setDuplicateSource(src);
        setActiveUserRecordId(src.userRecordId);

        if (src.type === 'zoned') {
          setZones(src.zones || []);
        } else if (src.type === 'upload') {
          setFileName(src.fileName ?? null);
          if (src.file) setPreviewPdf(src.file);
        } else if (src.type === 'html') {
          setHtmlMode(true);
          setHtmlContent(getHtmlWithCodes(src.html, contractVariables));
        }

        form.setFieldsValue({
          userRecordId: src.userRecordId,
          signatureId: src.signatureId,
          hoursWeek: src.hoursWeek,
          daysWeek: src.daysWeek,
          maxHoursDay: src.maxHoursDay,
          daysOffYear: src.daysOffYear,
          salaryAmountGross: src.salaryAmountGross,
          salaryPeriod: src.salaryPeriod,
          dimona: src.dimonaWorkerType,
          workerType: src.dimonaWorkerType,
          dimonaPlannedHours: src.dimonaPlannedHours,
          workingTimePlan: src.workingTimePlan,
          autorenew: src.autorenew,
          renewPeriod: src.renewPeriod,
          renewOption: src.renewOption,
          // start / end left empty on purpose
        });
      })
      .catch(() => {
        // duplication source could not be loaded: stay on an empty form
      });
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newContract, state, duplicateSource, contractVariables]);

  useEffect(() => {
    setPreviewPdf(null);

    if (!activeContract) return;

    setActiveUserRecordId(activeContract.userRecordId);

    if (activeContract.type == 'upload' && activeContract.fileName) {
      setFileName(activeContract.fileName);
    }

    form.setFieldsValue({
      ...activeContract,
      start: moment(activeContract.start),
      end: activeContract.end ? moment(activeContract.end) : undefined,
      careerStartDate: activeContract.careerStartDate ? moment(activeContract.careerStartDate) : undefined,
      hireDate: activeContract.hireDate ? moment(activeContract.hireDate) : undefined,
      seniority: activeContract.seniority ? moment(activeContract.seniority) : undefined,
      dimona: activeContract.dimonaWorkerType,
      workerType: activeContract.dimonaWorkerType,
      dimonaPlannedHours: activeContract.dimonaPlannedHours,
    });

    if (activeContract.type == 'html') {
      setHtmlContent(getHtmlWithCodes(activeContract.html, contractVariables));
    }
    setHtmlMode(activeContract.type == 'html');

    if (['STU', 'S17', 'O17'].includes(activeContract.dimonaWorkerType)) {
      setHideDimonaExtra(false);
    }

    if (activeContract.pdfUrl) {
      setPreviewPdf(activeContract.pdfUrl);
    }
  }, [location.pathname, activeContract, activeContract, contractVariables]);

  // Set default signatures (if any)
  useEffect(() => {
    const defaultSignature = signatures.find((signature) => signature.default);

    if (!defaultSignature) return;

    form.setFieldsValue({
      signatureId: defaultSignature.id,
    });
  }, [signatures]);

  // Get user's default data
  useEffect(() => {
    if (!activeUserRecordId) return;

    getActiveUserHrData();
    getActiveUserParams();
  }, [activeUserRecordId]);

  // Fields driven by employee/template defaults: the user is asked before
  // they are applied (with a before → after diff), the contextual fields
  // (start/end, signataire...) are applied silently.
  const DEFAULT_FIELD_KEYS = [
    'hoursWeek',
    'salaryAmountGross',
    'salaryPeriod',
    'daysWeek',
    'daysOffYear',
    'maxHoursDay',
    'workingTimePlan',
  ];

  const defaultFieldLabel = (key: string): string =>
    (({
      hoursWeek: t('CONTRACTS.FORM.WEEK_HOURS'),
      salaryAmountGross: t('GLOBAL.GROSS_COST'),
      salaryPeriod: t('CONTRACTS.FORM.SALARY_PERIOD'),
      daysWeek: t('CONTRACTS.FORM.WEEK_DAYS'),
      daysOffYear: t('CONTRACTS.FORM.DAYOFFS_NUMBER_BY_YEAR'),
      maxHoursDay: t('CONTRACTS.FORM.MAX_DAILY_HOURS'),
      workingTimePlan: t('GLOBAL.REGIME'),
    } as { [key: string]: string })[key] || key);

  const displayDefaultValue = (key: string, value: any): React.ReactNode => {
    if (value === undefined || value === null || value === '') return null;
    if (key === 'salaryPeriod') {
      const map: { [k: string]: string } = { hours: 'HOUR', days: 'DAY', weeks: 'WEEK', months: 'MONTH' };
      return map[value] ? t(`GLOBAL.${map[value]}`) : String(value);
    }
    if (key === 'workingTimePlan') return t(`CONTRACTS.REGIME_TYPES.${value}`);
    return String(value);
  };

  // Computes the changed default fields and, when there are any, asks for
  // confirmation before applying. Non-default fields are always applied.
  const maybeApplyDefaults = async (newValues: { [key: string]: any }) => {
    const current = form.getFieldsValue();
    const changes: DefaultChange[] = [];

    DEFAULT_FIELD_KEYS.forEach((key) => {
      const after = newValues[key];
      if (after === undefined || after === null || after === '') return;
      const before = current[key];
      if (String(before ?? '') === String(after)) return;
      changes.push({
        label: defaultFieldLabel(key),
        before: displayDefaultValue(key, before),
        after: displayDefaultValue(key, after),
      });
    });

    if (changes.length === 0) {
      form.setFieldsValue(newValues);
      return;
    }

    const apply = await confirmApplyDefaults(changes);
    if (apply) {
      form.setFieldsValue(newValues);
    } else {
      // keep the contextual fields, drop the declined default fields
      const passthrough = { ...newValues };
      DEFAULT_FIELD_KEYS.forEach((key) => delete passthrough[key]);
      form.setFieldsValue(passthrough);
    }
  };

  // Employee defaults on user selection: ONE popup that asks to apply the
  // employee's automatic contract template AND their default field values, all
  // or nothing. Applies silently when there is nothing to confirm.
  const offerEmployeeDefaults = async (newValues: { [key: string]: any }, autoTemplateId?: string | number | null) => {
    const current = form.getFieldsValue();
    const changes: DefaultChange[] = [];

    const hasNewTemplate = !!autoTemplateId && `${current.templateId ?? ''}` !== `${autoTemplateId}`;
    if (hasNewTemplate) {
      changes.push({
        label: t('CONTRACTS.FORM.TEMPLATE'),
        before: contractTemplates.find((tpl) => `${tpl.id}` === `${current.templateId}`)?.name ?? null,
        after: contractTemplates.find((tpl) => `${tpl.id}` === `${autoTemplateId}`)?.name ?? null,
      });
    }

    DEFAULT_FIELD_KEYS.forEach((key) => {
      const after = newValues[key];
      if (after === undefined || after === null || after === '') return;
      const before = current[key];
      if (String(before ?? '') === String(after)) return;
      changes.push({
        label: defaultFieldLabel(key),
        before: displayDefaultValue(key, before),
        after: displayDefaultValue(key, after),
      });
    });

    const applyDefaultTemplate = () => {
      if (!hasNewTemplate) return;
      applyingDefaultTemplate.current = true;
      form.setFieldsValue({ templateId: `${autoTemplateId}` });
      applyTemplateChange(`${autoTemplateId}`);
    };

    if (changes.length === 0) {
      form.setFieldsValue(newValues);
      applyDefaultTemplate();
      return;
    }

    const apply = await confirmApplyDefaults(changes);
    if (apply) {
      form.setFieldsValue(newValues);
      applyDefaultTemplate();
    } else {
      // keep the contextual fields, drop the declined defaults (the template is
      // part of the declined defaults, so it is not applied)
      const passthrough = { ...newValues };
      DEFAULT_FIELD_KEYS.forEach((key) => delete passthrough[key]);
      form.setFieldsValue(passthrough);
    }
  };

  // Set fields with user active hr data
  useEffect(() => {
    // when duplicating, the form already carries the source contract's values:
    // don't offer the user's default hr values on top. Wait for the user params
    // too, so the template + values are offered together in a single popup.
    if (!activeUserHrData || !activeUserParams || activeContract || duplicateSource) return;

    const {
      price: udPrice,
      price_bruto: udPriceBruto,
      wage_type: udWageType,
      hr_max_hours_week: udHrMaxHoursWeek,
      hr_days_week: udDaysWeek,
      legal_leaves: udLegalLeaves,
      default_dimona_hours: udDefaultDimonaHours,
      regime: udWorkingTimePlan,
    } = activeUserHrData;

    let udMaxHoursDay = 0;
    if (isset(udDaysWeek) && isset(udHrMaxHoursWeek)) {
      udMaxHoursDay = udHrMaxHoursWeek / udDaysWeek;
    }

    let wage = null;
    if (isset(udWageType)) {
      if (udWageType == '1') wage = 'hours';
      if (udWageType == '2') wage = 'days';
      if (udWageType == '3') wage = 'weeks';
      if (udWageType == '4') wage = 'months';
    }

    const { start, end } = form.getFieldsValue();

    const newValues = {
      start: isset(shiftRightClickStart) ? moment.unix(shiftRightClickStart) : isset(start) ? start : null,
      end: isset(shiftRightClickEnd) ? moment.unix(shiftRightClickEnd) : isset(end) ? end : null,
      salaryAmountGross: isset(shiftRightClickSalaryAmountGross)
        ? shiftRightClickSalaryAmountGross
        : udPriceBruto
        ? udPriceBruto
        : undefined,
      salaryPeriod: isset(shiftRightClickSalaryPeriod) ? shiftRightClickSalaryPeriod : isset(wage) ? wage : undefined,
      hoursWeek: isset(shiftRightClickWeekHours)
        ? shiftRightClickWeekHours
        : udHrMaxHoursWeek
        ? udHrMaxHoursWeek
        : undefined,
      daysWeek: isset(shiftRightClickWeekDays) ? shiftRightClickWeekDays : udDaysWeek ? udDaysWeek : undefined,
      daysOffYear: udLegalLeaves ? udLegalLeaves : undefined,
      maxHoursDay: isset(shiftRightClickMaxDailyHours)
        ? shiftRightClickMaxDailyHours
        : udMaxHoursDay
        ? Math.floor(udMaxHoursDay)
        : undefined,
      workingTimePlan: udWorkingTimePlan ? udWorkingTimePlan : undefined,
      dimonaPlannedHours: isset(shiftRightClickWeekHours)
        ? shiftRightClickWeekHours
        : udDefaultDimonaHours
        ? udDefaultDimonaHours
        : undefined,
    };

    offerEmployeeDefaults(newValues, activeUserParams.automatic_contract_template_id);
  }, [activeUserHrData, activeUserParams]);

  // Set fields with user params
  useEffect(() => {
    // skip while duplicating: keep the source contract's values/template
    if (!activeUserParams || activeContract || duplicateSource) return;

    const {
      automatic_contracts: upAutomaticContracts,
      workerType: upWorkerType,
      hr_hours_week: upHrHoursWeek,
    } = activeUserParams;

    const newValues = {
      dimona: false,
      autorenew: upAutomaticContracts ? upAutomaticContracts : undefined,
      workerType: upWorkerType ? upWorkerType : undefined,
      hoursWeek: upHrHoursWeek ? upHrHoursWeek : undefined,
    };

    // the automatic contract template is no longer applied silently here; it is
    // offered together with the default values in offerEmployeeDefaults (one
    // popup), so the user is asked before it loads

    if (upWorkerType) {
      setHideDimonaExtra(!['STU', 'S17', 'O17'].includes(upWorkerType));
    }

    form.setFieldsValue(newValues);
  }, [activeUserParams]);

  // Set template data
  useEffect(() => {
    if (!activeContractTemplate || activeContract) return;

    const {
      maxHoursDay,
      salaryAmountGross,
      salaryPeriod,
      signatureId,
      daysWeek,
      hoursWeek,
      daysOffYear,
      workingTimePlan,
    } = form.getFieldsValue();

    const {
      fields: {
        maxHoursDay: tdMaxHoursDay,
        salaryPeriod: tdSalaryPeriod,
        signatureId: tdSignatureId,
        daysWeek: tdDaysWeek,
        hoursWeek: tdHoursWeek,
        daysOffYear: tdDaysOffYear,
        salaryAmountGross: tdsalaryAmountGross,
        workingTimePlan: tdWorkingTimePlan,
      },
      html,
      fileName,
      type,
      file,
    } = activeContractTemplate;

    if (fileName && type == 'upload') {
      setFileName(fileName);
    }

    if (html) {
      setHtmlContent(getHtmlWithCodes(html, contractVariables));
    }

    if (file) {
      setPreviewPdf(file);
    }

    // signataire applied silently; the contract-terms fields go through
    // the confirm popup (before → after)
    form.setFieldsValue({
      signatureId: isset(tdSignatureId) ? tdSignatureId : isset(signatureId) ? signatureId : undefined,
    });

    const templateValues = {
      salaryAmountGross: isset(tdsalaryAmountGross)
        ? tdsalaryAmountGross
        : salaryAmountGross
        ? salaryAmountGross
        : undefined,
      salaryPeriod: isset(tdSalaryPeriod) ? `${tdSalaryPeriod}` : isset(salaryPeriod) ? salaryPeriod : undefined,
      daysWeek: isset(tdDaysWeek) ? tdDaysWeek : isset(daysWeek) ? daysWeek : undefined,
      hoursWeek: isset(tdHoursWeek) ? tdHoursWeek : isset(hoursWeek) ? hoursWeek : undefined,
      daysOffYear: isset(tdDaysOffYear) ? tdDaysOffYear : isset(daysOffYear) ? daysOffYear : undefined,
      maxHoursDay: isset(tdMaxHoursDay) ? tdMaxHoursDay : isset(maxHoursDay) ? maxHoursDay : undefined,
      workingTimePlan: isset(tdWorkingTimePlan)
        ? tdWorkingTimePlan
        : isset(workingTimePlan)
        ? workingTimePlan
        : undefined,
    };

    // when the template was applied from the employee-defaults popup the user
    // already confirmed, so apply its values silently; a manual template change
    // still asks through the popup
    if (applyingDefaultTemplate.current) {
      applyingDefaultTemplate.current = false;
      form.setFieldsValue(templateValues);
    } else {
      maybeApplyDefaults(templateValues);
    }
  }, [form, activeContractTemplate, contractTemplates, contractVariables]);

  // Places of work
  useEffect(() => {
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/department/places-of-work`, {
        params: {
          departmentId: activeDepartmentId,
        },
      })
      .then(({ data }) => {
        setPlacesOfWork(data);
      })
      .catch((err) => {
        console.log(err);
        message.error(t('DIMONA.GET_PLACES_OF_WORK_ERROR'));
      });
  }, [contractId]);

  const getActiveUserHrData = () => {
    setLoadingActiveUserHrData(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/users/${activeUserRecordId}/hr/active`, {
        params: {
          departmentId: activeDepartmentId,
        },
      })
      .then(({ data }) => {
        setActiveUserHrData(data.data);
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoadingActiveUserHrData(false);
      });
  };

  const getActiveUserParams = () => {
    setLoadingActiveUserParams(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/users/${activeUserRecordId}/params`, {
        params: {
          departmentId: activeDepartmentId,
        },
      })
      .then(({ data }) => {
        setActiveUserParams({ ...data.params });
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoadingActiveUserParams(false);
      });
  };

  // Selecting another template (or clearing it) must drop everything the
  // previous one injected: file, preview pdf and html content - otherwise
  // the old document keeps showing in the preview pane.
  const applyTemplateChange = (value: string | undefined) => {
    setFile(null);
    setFileName(null);
    setPreviewPdf(null);
    setHtmlContent('');
    setActiveTemplateId(value || null);
  };

  const onWantToChangeTemplateId = (value: string) => {
    setDirty(true);
    if (editorRef?.current?.getContent()) {
      Modal.confirm({
        title: t('GLOBAL.WARNING'),
        type: 'warning',
        content: t('DOCUMENTS.MODAL_CHANGE_TEMPLATE.CONTENT'),
        cancelText: t('GLOBAL.CANCEL'),
        okText: t('GLOBAL.VALIDATE'),
        okType: 'danger',
        okButtonProps: { type: 'primary' },
        cancelButtonProps: { type: 'primary' },
        onOk: () => {
          applyTemplateChange(value);
        },
        onCancel: () => {
          form.setFieldsValue({ templateId: activeTemplateId });
        },
      });
    } else {
      applyTemplateChange(value);
    }
  };

  const onFinish = async (values: any) => {
    setLoading(true);

    const basePayload = {
      userRecordId: values.userRecordId || undefined,
      signatureId: values.signatureId,
      templateId: values.templateId || undefined,
      start: values.start.format('YYYY-MM-DD'),
      startHour: values.startHour
        ? values.startHour.format('HH:mm')
        : shiftRightClickComingFrom == 'SHIFT_RIGHT_CLICK'
        ? values.start.format('HH:mm')
        : undefined,
      end: values.end?.format('YYYY-MM-DD'),
      endHour: values.endHour
        ? values.endHour.format('HH:mm')
        : shiftRightClickComingFrom == 'SHIFT_RIGHT_CLICK'
        ? values.end.format('HH:mm')
        : undefined,
      hoursWeek: values.hoursWeek,
      daysWeek: values.daysWeek,
      maxHoursDay: values.maxHoursDay,
      daysOffYear: values.daysOffYear,
      salaryAmountNet: 1,
      salaryAmountGross: values.salaryAmountGross,
      salaryPeriod: values.salaryPeriod,
      renewal: values.autorenew ? { period: values.renewPeriod, option: values.renewOption } : null,
      dimonaWorkerType: values.workerType,
      dimonaPlannedHours: values.dimonaPlannedHours ? Number(values.dimonaPlannedHours) : undefined,
      placeOfWork: values.placeOfWork,
      hireDate: values.hireDate?.format('YYYY-MM-DD'),
      seniority: values.seniority?.format('YYYY-MM-DD'),
      careerStartDate: values.careerStartDate?.format('YYYY-MM-DD'),
      standardHoursPerWeek: values.standardHoursPerWeek,
      schedule: values.schedule,
      workingTimePlan: values.workingTimePlan,
    };

    let payload: V4ManageContractPayload;

    // default html payload only makes sense when the editor is mounted;
    // getHtmlWithVariables(undefined) would throw synchronously and leave
    // the save button spinning forever (zoned/upload contracts). When the
    // editor is not mounted on an existing html contract (a signed contract
    // is locked, so TinyMCE never renders) keep its stored html instead of
    // wiping the content with an empty string.
    payload = {
      ...basePayload,
      type: 'html',
      html: editorRef?.current
        ? getHtmlWithVariables(editorRef.current.getContent())
        : activeContract?.type === 'html'
        ? activeContract.html
        : '',
    };

    if (file && uploadedFileData) {
      // one-shot upload without a template: zoned contract carrying its
      // own zones (placed in the contract zone editor after creation);
      // legacy 'upload' kept when editing an existing upload contract.
      if (!activeContractTemplate && (newContract || activeContract?.type === 'zoned')) {
        payload = {
          ...basePayload,
          type: 'zoned',
          file: uploadedFileData.documentFiles[0],
          // zones placed inline before creation (new contract), or kept
          // from the existing contract
          zones: newContract ? zones : activeContract?.zones ?? [],
        };
      } else {
        payload = {
          ...basePayload,
          type: 'upload',
          file: uploadedFileData.documentFiles[0],
        };
      }
    } else if (newContract && duplicateSource?.type === 'zoned' && duplicateSource.documentFileId) {
      // duplicating a zoned contract: reuse its source file, carry the
      // (cloned) zones, create on save
      payload = {
        ...basePayload,
        type: 'zoned',
        file: duplicateSource.documentFileId,
        zones,
      };
    } else if (newContract && duplicateSource?.type === 'upload' && duplicateSource.documentFileId) {
      payload = {
        ...basePayload,
        type: 'upload',
        file: duplicateSource.documentFileId,
      };
    } else if (zonedTemplate) {
      // zones are resolved through templateId at render time
      payload = {
        ...basePayload,
        type: 'zoned',
        file: zonedTemplate.documentFileId,
      };
    } else if (activeContract?.type === 'zoned' && activeContract.documentFileId) {
      payload = {
        ...basePayload,
        type: 'zoned',
        file: activeContract.documentFileId,
      };
    } else if (fileName && activeContract?.documentFileId) {
      payload = {
        ...basePayload,
        type: 'upload',
        file: activeContract?.documentFileId,
      };
    } else if (fileName && activeContractTemplate?.documentFileId) {
      payload = {
        ...basePayload,
        type: 'upload',
        file: activeContractTemplate?.documentFileId,
      };
    }

    // upload mode without a file: nothing to generate the contract from.
    // An existing html contract is exempt: when it is locked (signed) the
    // editor never mounts, but its stored html is reused above, so saving a
    // metadata change (e.g. unchecking auto-renewal) must not be blocked.
    if (payload.type === 'html' && !htmlEditorVisible && activeContract?.type !== 'html') {
      message.error(t('documents.contracts.file-required'));
      setLoading(false);
      return;
    }

    // overlap guard: an existing (non-deleted) contract on the same
    // period requires an explicit confirmation
    if (newContract && payload.userRecordId) {
      try {
        const overlapping = await findOverlappingContract(payload.userRecordId, payload.start, payload.end);
        if (overlapping && !(await confirmContractOverlap(overlapping))) {
          setLoading(false);
          return;
        }
      } catch {
        // the check must never block the creation flow
      }
    }

    try {
      if (newContract) {
        const created = await createContract(payload);
        message.success(t('documents.contracts.contract-created'));
        // one-shot zoned contract whose zones haven't been placed yet:
        // continue to the zone editor (zones already placed inline go
        // straight to the list)
        if (payload.type === 'zoned' && !payload.templateId && created?.id && zones.length === 0) {
          history.push(`/app/documents/contracts/${created.id}/zones`);
          return;
        }
      } else {
        await editContract(contractId, payload);
        message.success(t('documents.contracts.contract-edited'));
      }
      skipLeaveGuardRef.current = true;
      history.push('/app/documents/contracts/all');
    } catch (error) {
      handleError(error);
    } finally {
      setLoading(false);
    }
  };

  const beforeUpload = (file: RcFile) => {
    setFile(file);
    // drop the previous document's preview right away (flat pdf + page images
    // + uploaded data) so the loading spinner shows while the new upload and
    // its page images are fetched, instead of lingering on the old document
    setPreviewPdf(null);
    setUploadedFileImages([]);
    setUploadedFileData(null);
    setDirty(true);
    // LIST_IGNORE (not false) so antd never keeps the file in its internal
    // list: re-selecting replaces the document directly, instead of staying
    // stuck on the old one until the user clears it (maxCount=1 would block
    // a fresh pick otherwise).
    return Upload.LIST_IGNORE;
  };

  const onClearTemplate = () => {
    // also drop the uploaded data and the generated preview, otherwise
    // the removed document keeps showing in the preview pane
    setFile(null);
    setFileName(null);
    setUploadedFileData(null);
    setPreviewPdf(null);
    setDirty(true);
  };

  const onVariablesUsage = () => {
    setModalVariablesUsageVisible(true);
  };

  // Regenerate the signed render (fix render glitches) without touching
  // the contract content or its signature date.
  const onWantToRegenerate = () => {
    Modal.confirm({
      title: t('documents.contracts.regenerate.title'),
      icon: null,
      width: 520,
      content: t('documents.contracts.regenerate.content'),
      okText: t('documents.contracts.regenerate.confirm'),
      cancelText: t('GLOBAL.CANCEL'),
      onOk: async () => {
        setRegenerating(true);
        try {
          await regenerateContract(contractId);
          message.success(t('documents.contracts.regenerate.done'));
          // the PDF is overwritten in place (same URL): bust the cache so
          // the preview reloads the fresh render
          if (previewPdf) {
            const base = previewPdf.split('#')[0];
            setPreviewPdf(`${base}${base.includes('?') ? '&' : '?'}r=${moment().unix()}`);
          }
        } catch (error) {
          handleError(error);
        } finally {
          setRegenerating(false);
        }
      },
    });
  };

  // Regenerate the preview render of an unsigned contract so changes to
  // the bound data (e.g. the person's profile) are reflected. Unlike the
  // signed-render regenerate, this is a plain refresh with no warning.
  const onRegeneratePreview = async () => {
    setRegenerating(true);
    try {
      await regenerateContract(contractId);
      message.success(t('documents.contracts.regenerate.done'));
      if (previewPdf) {
        const base = previewPdf.split('#')[0];
        setPreviewPdf(`${base}${base.includes('?') ? '&' : '?'}r=${moment().unix()}`);
      }
    } catch (error) {
      handleError(error);
    } finally {
      setRegenerating(false);
    }
  };

  const onUserChange = (userRecordId: string | null) => {
    setActiveUserRecordId(userRecordId);
    setActiveTemplateId(null);
    applyingDefaultTemplate.current = false;
    // drop the previous employee's params/hr data so the defaults popup only
    // fires once both are freshly loaded for the newly selected employee
    setActiveUserParams(null);
    setActiveUserHrData(null);
  };

  const onValuesChange = (changedValues: any, values: any) => {
    setDirty(true);
    if (changedValues.renewPeriod) {
      form.setFieldsValue({ renewOption: undefined });
    }
    if (values.workerType && ['STU', 'S17', 'O17'].includes(values.workerType)) {
      setHideDimonaExtra(false);
    } else if (values.workerType) {
      setHideDimonaExtra(true);
    }
  };

  return (
    <>
      <Prompt
        when={dirty}
        message={(location) => {
          if (skipLeaveGuardRef.current) {
            skipLeaveGuardRef.current = false;
            return true;
          }
          if (location.pathname.includes('/zones')) {
            return true;
          }
          return t(
            'documents.documents.leave-without-saving-content',
            'Vous avez des modifications non enregistrées qui seront perdues si vous quittez cette page.',
          );
        }}
      />
      <ModalVariablesUsage
        visible={modalVariablesUsageVisible}
        setVisible={setModalVariablesUsageVisible}
        variables={contractVariables}
      />
      <TableView className={className}>
        <Header
          locked={locked}
          form={form}
          loading={loading}
          regenerating={regenerating}
          onRegenerate={activeContract?.signedAt ? onWantToRegenerate : undefined}
          hideActions={placingZones}
          autoSend={autoSend}
          dirty={dirty}
          onConfirmedLeave={() => {
            skipLeaveGuardRef.current = true;
          }}
        />
        <Spin spinning={loading || loadingContract || loadingActiveUserHrData || loadingActiveUserParams}>
          <Form
            layout="vertical"
            size="large"
            form={form}
            onFinish={onFinish}
            scrollToFirstError={true}
            className="contract-container"
            onValuesChange={onValuesChange}
          >
            {placingZones && (
              <div className="zone-editor-fullwidth">
                <div className="zone-editor-bar">
                  <span className="zone-editor-title">{t('documents.zones.editor-title')}</span>
                  <Button type="primary" onClick={() => setPlacingZones(false)}>
                    {t('documents.zones.done-placing')}
                  </Button>
                </div>
                <ZonedTemplateEditor
                  images={uploadedFileImages}
                  zones={zones}
                  variables={contractVariables}
                  onZonesChange={(z) => {
                    setZones(z);
                    setDirty(true);
                  }}
                />
              </div>
            )}
            <Row gutter={[20, 30]} style={placingZones ? { display: 'none' } : undefined}>
              <Col span={windowSize.innerWidth > 900 ? 12 : 24}>
                <div className="card-shadow">
                  <Form.Item style={{ marginBottom: 0 }}>
                    <Form.Item
                      name="userRecordId"
                      label={t('CONTRACTS.FORM.WHO')}
                      style={{
                        display: 'inline-block',
                        width: windowSize.innerWidth > 900 && !oneShotDocument ? 'calc(50% - 5px)' : '100%',
                        marginRight: oneShotDocument ? 0 : '10px',
                      }}
                      rules={[{ required: !locked }]}
                    >
                      <Select
                        defaultValue={state && state.userRecordId}
                        showSearch
                        placeholder={t('FORMS.USER_PLACEHOLDER')}
                        optionFilterProp="children"
                        loading={loadingUsers}
                        filterOption={(input, option) =>
                          (option!.children as any)?.toLowerCase().indexOf(input.toLowerCase()) >= 0
                        }
                        onChange={onUserChange}
                        disabled={locked}
                      >
                        {filteredUsers.map((user) => {
                          const { recordId, firstname, lastname } = user;
                          return (
                            <Option key={`user_${recordId}`} value={`${recordId}`}>
                              {`${firstname} ${lastname}`}
                            </Option>
                          );
                        })}
                      </Select>
                    </Form.Item>
                    {hasFeature(features, FeatureSlug.TEMPLATES) && !oneShotDocument && (
                      <Form.Item
                        label={t('CONTRACTS.FORM.TEMPLATE')}
                        name="templateId"
                        style={{
                          display: 'inline-block',
                          width: windowSize.innerWidth > 900 ? 'calc(50% - 5px)' : '100%',
                        }}
                      >
                        <Select
                          allowClear
                          getPopupContainer={(trigger) => trigger}
                          loading={loadingContractTemplates}
                          showSearch
                          placeholder={t('CONTRACTS.FORM.TEMPLATE_PLACEHOLDER')}
                          optionFilterProp="children"
                          onChange={onWantToChangeTemplateId}
                          filterOption={(input, option) =>
                            (option!.children as any)?.toLowerCase().indexOf(input.toLowerCase()) >= 0
                          }
                          disabled={locked}
                        >
                          {contractTemplates.map((template) => {
                            const { name, id } = template;
                            return (
                              <Option key={`template_${id}`} value={`${id}`}>
                                {name}
                              </Option>
                            );
                          })}
                        </Select>
                      </Form.Item>
                    )}
                  </Form.Item>
                  <Form.Item style={{ marginBottom: 0 }}>
                    <Form.Item
                      label={t('GLOBAL.START_PERIOD')}
                      name="start"
                      style={{
                        display: 'inline-block',
                        width: windowSize.innerWidth > 900 ? 'calc(50% - 5px)' : '100%',
                        marginRight: '10px',
                      }}
                      rules={[{ required: !locked || shiftRightClickComingFrom != 'SHIFT_RIGHT_CLICK' }]}
                    >
                      <DatePicker
                        style={{ width: '100%' }}
                        format={'L'}
                        onSelect={(e) => {
                          form.setFieldsValue({
                            start: e,
                          });
                        }}
                        disabled={locked || shiftRightClickComingFrom == 'SHIFT_RIGHT_CLICK'}
                      />
                    </Form.Item>
                    <Form.Item
                      label={t('CONTRACTS.FORM.END')}
                      name="end"
                      style={{
                        display: 'inline-block',
                        width: windowSize.innerWidth > 900 ? 'calc(50% - 5px)' : '100%',
                      }}
                    >
                      <DatePicker
                        style={{ width: '100%' }}
                        format={'L'}
                        onSelect={(e) => {
                          form.setFieldsValue({
                            end: e,
                          });
                        }}
                        disabled={
                          (locked && activeContract && activeContract.end !== null) ||
                          shiftRightClickComingFrom == 'SHIFT_RIGHT_CLICK'
                        }
                      />
                    </Form.Item>
                  </Form.Item>
                  {hasFeature(features, FeatureSlug.SIGNATURES) && (
                    <Form.Item name="signatureId" label={t('CONTRACTS.FORM.SIGNATORY')} rules={[{ required: !locked }]}>
                      <Select
                        allowClear
                        getPopupContainer={(trigger) => trigger}
                        showSearch
                        loading={loadingSignatures}
                        placeholder={t('CONTRACTS.FORM.SIGNATORY_PLACEHOLDER')}
                        optionFilterProp="children"
                        filterOption={(input, option) =>
                          (option!.children as any)?.join().toLowerCase().indexOf(input.toLowerCase()) >= 0
                        }
                        disabled={locked}
                      >
                        {signatures.map((signature) => {
                          const { name, id, title } = signature;
                          return (
                            <Option key={`signatory_${id}`} value={`${id}`}>
                              {name} - {title}
                            </Option>
                          );
                        })}
                      </Select>
                    </Form.Item>
                  )}
                  {/* a selected template provides the content: no manual
                      Word upload, no variables helper */}
                  {((!locked && !activeContractTemplate) || (locked && fileName)) && (
                    <Form.Item label={htmlMode && !locked ? undefined : t('DOCUMENTS.CONTRACTS.UPLOAD_CONTRACT')}>
                      <div className="upload-row">
                        {!(htmlMode && !locked) && (
                          <div className="upload-file-container">
                            <div className={`left ${locked ? 'locked' : ''}`}>
                              <Upload
                                beforeUpload={beforeUpload}
                                accept={
                                  !htmlMode && !activeContractTemplate
                                    ? '.pdf,.doc,.docx,.rtf,.odt,.txt,.xls,.xlsx,.ods,.csv,.ppt,.pptx,.odp,.png,.jpg,.jpeg,.gif'
                                    : '.docx'
                                }
                                maxCount={1}
                                showUploadList={false}
                                className="browse-btn-container"
                                disabled={locked}
                              >
                                <div className="content">
                                  <button type="button" className="browse-btn">
                                    {file ? file.name : fileName ? fileName : t('GLOBAL.BROWSE')}
                                  </button>
                                </div>
                              </Upload>
                              {file || fileName ? <i className="icon-plus" onClick={onClearTemplate} /> : null}
                            </div>
                          </div>
                        )}
                        {!locked && (
                          <Checkbox
                            className="html-toggle"
                            checked={htmlMode}
                            onChange={(event) => {
                              setHtmlMode(event.target.checked);
                              setDirty(true);
                              // drop the leftover rendered preview when toggling
                              // mode so a stale document does not linger as a
                              // flat iframe: unchecking returns to the zone view
                              // (or the upload prompt), not the old pdf
                              setPreviewPdf(null);
                              if (event.target.checked) {
                                setFile(null);
                                setFileName(null);
                              }
                            }}
                          >
                            {t('documents.zones.use-html-checkbox')}
                          </Checkbox>
                        )}
                        {htmlMode && !locked && (
                          <button type="button" className="variables-link" onClick={onVariablesUsage}>
                            {t('DOCUMENTS.VARIABLES.TITLE')}
                          </button>
                        )}
                      </div>
                      {/* the "create + place zones" action lives on the
                          preview toolbar (see the preview pane) */}
                    </Form.Item>
                  )}
                </div>
                <div className="card-shadow">
                  {/* contract params: rows of 2 fields, like the template page */}
                  <Row gutter={16}>
                    <Col span={windowSize.innerWidth > 900 ? 12 : 24}>
                      <Form.Item
                        name="hoursWeek"
                        label={t('CONTRACTS.FORM.WEEK_HOURS')}
                        rules={[{ required: !locked }]}
                      >
                        <InputNumber
                          placeholder={t('CONTRACTS.FORM.WEEK_HOURS')}
                          type="number"
                          min={0}
                          style={{ width: '100%' }}
                          step="1"
                          parser={(value) => {
                            return parseFloat(value?.replace(',', '.').replace(/[^\d\n,.]/, '') || '');
                          }}
                          disabled={locked}
                        />
                      </Form.Item>
                    </Col>
                    <Col span={windowSize.innerWidth > 900 ? 12 : 24}>
                      <Form.Item
                        name="salaryAmountGross"
                        label={t('GLOBAL.GROSS_COST')}
                        rules={[{ required: !locked }]}
                      >
                        <InputNumber
                          type="number"
                          min={0}
                          style={{ width: '100%' }}
                          step="0.0001"
                          parser={(value) => {
                            return parseFloat(value?.replace(',', '.').replace(/[^\d\n,.]/, '') || '');
                          }}
                          disabled={locked}
                        />
                      </Form.Item>
                    </Col>
                  </Row>
                  <Row gutter={16}>
                    <Col span={windowSize.innerWidth > 900 ? 12 : 24}>
                      <Form.Item
                        name="salaryPeriod"
                        label={t('CONTRACTS.FORM.SALARY_PERIOD')}
                        rules={[{ required: !locked }]}
                      >
                        <Select
                          allowClear
                          getPopupContainer={(trigger) => trigger}
                          placeholder={t('CONTRACTS.FORM.SALARY_PERIOD')}
                          optionFilterProp="children"
                          disabled={locked}
                        >
                          <Option value="hours">{t('GLOBAL.HOUR')}</Option>
                          <Option value="days">{t('GLOBAL.DAY')}</Option>
                          <Option value="weeks">{t('GLOBAL.WEEK')}</Option>
                          <Option value="months">{t('GLOBAL.MONTH')}</Option>
                        </Select>
                      </Form.Item>
                    </Col>
                    <Col span={windowSize.innerWidth > 900 ? 12 : 24}>
                      <Form.Item name="daysWeek" label={t('CONTRACTS.FORM.WEEK_DAYS')}>
                        <InputNumber type="number" min={0} style={{ width: '100%' }} disabled={locked} />
                      </Form.Item>
                    </Col>
                  </Row>
                  <Row gutter={16}>
                    <Col span={windowSize.innerWidth > 900 ? 12 : 24}>
                      <Form.Item name="daysOffYear" label={t('CONTRACTS.FORM.DAYOFFS_NUMBER_BY_YEAR')}>
                        <InputNumber type="number" min={0} style={{ width: '100%' }} disabled={locked} />
                      </Form.Item>
                    </Col>
                    <Col span={windowSize.innerWidth > 900 ? 12 : 24}>
                      <Form.Item name="maxHoursDay" label={t('CONTRACTS.FORM.MAX_DAILY_HOURS')}>
                        <InputNumber type="number" min={0} style={{ width: '100%' }} disabled={locked} />
                      </Form.Item>
                    </Col>
                  </Row>
                  <Row gutter={16}>
                    <Col span={windowSize.innerWidth > 900 ? 12 : 24}>
                      <Form.Item
                        name="workingTimePlan"
                        label={<span style={{ display: 'flex', alignItems: 'center' }}>{t('GLOBAL.REGIME')}</span>}
                      >
                        <Select
                          allowClear
                          getPopupContainer={(trigger) => trigger}
                          placeholder={t('GLOBAL.REGIME')}
                          optionFilterProp="children"
                          disabled={locked}
                        >
                          {REGIME_TYPES.map((type) => {
                            return (
                              <Select.Option key={`regime_${type}`} value={type!}>
                                {t(`CONTRACTS.REGIME_TYPES.${type}`)}
                              </Select.Option>
                            );
                          })}
                        </Select>
                      </Form.Item>
                    </Col>
                  </Row>
                  <Form.Item style={{ marginBottom: 0, display: 'flex', alignItems: 'center' }}>
                    <Form.Item
                      name="autorenew"
                      valuePropName="checked"
                      style={{
                        display: 'inline-block',
                        marginRight: 10,
                        width: windowSize.innerWidth > 900 ? 'calc(33% - 5px)' : '100%',
                      }}
                    >
                      <Checkbox disabled={!!activeContract && !activeContract.autorenew && !!activeContract.sentAt}>
                        {t('documents.contracts.auto-renew')}
                      </Checkbox>
                    </Form.Item>
                    <Form.Item
                      shouldUpdate={(prevValues, curValues) =>
                        prevValues.autorenew !== curValues.autorenew || prevValues.renewPeriod !== curValues.renewPeriod
                      }
                      style={{
                        display: 'inline-block',
                        margin: 0,
                        width: windowSize.innerWidth > 900 ? 'calc(66% - 5px)' : '100%',
                      }}
                    >
                      {(form) => {
                        const autorenew = form.getFieldValue('autorenew');
                        const renewPeriod = form.getFieldValue('renewPeriod');
                        if (autorenew) {
                          return (
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'center',
                                alignItems: 'center',
                                gap: 10,
                              }}
                            >
                              <Form.Item
                                name="renewPeriod"
                                style={{ display: 'inline-block', marginBottom: 0, flex: 1 }}
                                rules={[{ required: !locked }]}
                              >
                                <Select
                                  allowClear
                                  placeholder={t('documents.contracts.fields.renewal.recurrence.title')}
                                  optionFilterProp="children"
                                  dropdownMatchSelectWidth={false}
                                  disabled={locked}
                                >
                                  <Option value="same_days">
                                    {t('documents.contracts.fields.renewal.recurrence.options.same-days.title')}
                                  </Option>
                                  <Option value="daily">
                                    {t('documents.contracts.fields.renewal.recurrence.options.daily.title')}
                                  </Option>
                                  <Option value="weekly">
                                    {t('documents.contracts.fields.renewal.recurrence.options.weekly.title')}
                                  </Option>
                                  <Option value="bi_weekly">
                                    {t('documents.contracts.fields.renewal.recurrence.options.bi-weekly.title')}
                                  </Option>
                                  <Option value="monthly">
                                    {t('documents.contracts.fields.renewal.recurrence.options.monthly.title')}
                                  </Option>
                                  <Option value="bi_monthly">
                                    {t('documents.contracts.fields.renewal.recurrence.options.bi-monthly.title')}
                                  </Option>
                                  <Option value="quarterly">
                                    {t('documents.contracts.fields.renewal.recurrence.options.quarterly.title')}
                                  </Option>
                                  <Option value="semester">
                                    {t('documents.contracts.fields.renewal.recurrence.options.semester.title')}
                                  </Option>
                                  <Option value="yearly">
                                    {t('documents.contracts.fields.renewal.recurrence.options.yearly.title')}
                                  </Option>
                                </Select>
                              </Form.Item>
                              {['weekly', 'monthly', 'quarterly', 'yearly'].includes(renewPeriod) ? (
                                <Form.Item
                                  name="renewOption"
                                  style={{ display: 'inline-block', marginBottom: 0, flex: 1 }}
                                  rules={[{ required: !locked }]}
                                >
                                  <Select
                                    allowClear
                                    placeholder={t('documents.contracts.fields.renewal.period.title')}
                                    optionFilterProp="children"
                                    dropdownMatchSelectWidth={false}
                                    disabled={locked}
                                  >
                                    <Option value="same_dates">
                                      <Tooltip
                                        overlay={t(
                                          'documents.contracts.fields.renewal.period.options.same-dates.tooltip',
                                        )}
                                        placement="left"
                                        mouseEnterDelay={0}
                                        mouseLeaveDelay={0}
                                      >
                                        <span style={{ display: 'inline-block', width: '100%' }}>
                                          {t('documents.contracts.fields.renewal.period.options.same-dates.title')}
                                        </span>
                                      </Tooltip>
                                    </Option>
                                    {renewPeriod == 'weekly' && (
                                      <Option value="full_week">
                                        <Tooltip
                                          overlay={t(
                                            'documents.contracts.fields.renewal.period.options.full-week.tooltip',
                                          )}
                                          placement="left"
                                          mouseEnterDelay={0}
                                          mouseLeaveDelay={0}
                                        >
                                          <span style={{ display: 'inline-block', width: '100%' }}>
                                            {t('documents.contracts.fields.renewal.period.options.full-week.title')}
                                          </span>
                                        </Tooltip>
                                      </Option>
                                    )}

                                    {renewPeriod == 'monthly' && (
                                      <Option value="full_month">
                                        <Tooltip
                                          overlay={t(
                                            'documents.contracts.fields.renewal.period.options.full-month.tooltip',
                                          )}
                                          placement="left"
                                          mouseEnterDelay={0}
                                          mouseLeaveDelay={0}
                                        >
                                          <span style={{ display: 'inline-block', width: '100%' }}>
                                            {t('documents.contracts.fields.renewal.period.options.full-month.title')}
                                          </span>
                                        </Tooltip>
                                      </Option>
                                    )}

                                    {renewPeriod == 'quarterly' && (
                                      <Option value="full_quarter">
                                        <Tooltip
                                          overlay={t(
                                            'documents.contracts.fields.renewal.period.options.full-quarter.tooltip',
                                          )}
                                          placement="left"
                                          mouseEnterDelay={0}
                                          mouseLeaveDelay={0}
                                        >
                                          <span style={{ display: 'inline-block', width: '100%' }}>
                                            {t('documents.contracts.fields.renewal.period.options.full-quarter.title')}
                                          </span>
                                        </Tooltip>
                                      </Option>
                                    )}

                                    {renewPeriod == 'yearly' && (
                                      <Option value="full_year">
                                        <Tooltip
                                          overlay={t(
                                            'documents.contracts.fields.renewal.period.options.full-year.tooltip',
                                          )}
                                          placement="left"
                                          mouseEnterDelay={0}
                                          mouseLeaveDelay={0}
                                        >
                                          <span style={{ display: 'inline-block', width: '100%' }}>
                                            {t('documents.contracts.fields.renewal.period.options.full-year.title')}
                                          </span>
                                        </Tooltip>
                                      </Option>
                                    )}
                                  </Select>
                                </Form.Item>
                              ) : (
                                <Form.Item style={{ display: 'inline-block', marginBottom: 0, flex: 1 }}></Form.Item>
                              )}
                            </div>
                          );
                        }
                      }}
                    </Form.Item>
                  </Form.Item>
                  {userParams?.dimona && hasFeature(features, FeatureSlug.DIMONA) && (
                    <Form.Item style={{ marginBottom: 0 }}>
                      <Form.Item
                        name="dimona"
                        valuePropName="checked"
                        style={{
                          display: 'inline-block',
                          width: windowSize.innerWidth > 900 ? 'calc(33% - 5px)' : '100%',
                          marginRight: 10,
                        }}
                      >
                        <Checkbox disabled={locked}>{t('DIMONA.CREATE_DIMONA')}</Checkbox>
                      </Form.Item>
                      <Form.Item
                        shouldUpdate={(prevValues, curValues) => prevValues.dimona !== curValues.dimona}
                        style={{ display: 'inline-block', margin: 0 }}
                      >
                        {(form) => {
                          const dimona = form.getFieldValue('dimona');
                          if (dimona) {
                            return (
                              <Form.Item
                                name="workerType"
                                rules={[{ required: !locked }]}
                                style={{ display: 'inline-block', width: '100%' }}
                              >
                                <Select
                                  allowClear
                                  getPopupContainer={(trigger) => trigger}
                                  placeholder={t('FORMS.WORKER_TYPE_PLACEHOLDER')}
                                  dropdownMatchSelectWidth={false}
                                  disabled={locked}
                                >
                                  {DIMONA_WORKER_TYPES.map((workerType) => {
                                    return (
                                      <Option key={`userType_${workerType}`} value={`${workerType}`}>
                                        {t(`DIMONA.WORKTYPES.${workerType}`)}
                                      </Option>
                                    );
                                  })}
                                </Select>
                              </Form.Item>
                            );
                          }
                        }}
                      </Form.Item>
                      {!hideDimonaExtra && (
                        <Form.Item
                          shouldUpdate={(prevValues, curValues) =>
                            prevValues.workerType !== curValues.workerType || prevValues.dimona !== curValues.dimona
                          }
                          style={{ margin: 0 }}
                        >
                          {(form) => {
                            const dimona = form.getFieldValue('dimona');
                            const workerType = form.getFieldValue('workerType');
                            if (dimona && ['STU', 'S17', 'O17'].includes(workerType)) {
                              return (
                                <>
                                  <Form.Item
                                    name="dimonaPlannedHours"
                                    label={t('GLOBAL.HOURS_NUMBER')}
                                    rules={[{ required: !locked }]}
                                  >
                                    <InputNumber type="number" min={1} style={{ width: '100%' }} disabled={locked} />
                                  </Form.Item>
                                  {placesOfWork.length > 0 && (
                                    <Form.Item
                                      label={
                                        <span style={{ display: 'flex', alignItems: 'center' }}>
                                          {t('DIMONA.PLACE_OF_WORK')}
                                        </span>
                                      }
                                      name="placeOfWork"
                                    >
                                      <Select
                                        placeholder={t('DIMONA.PLACE_OF_WORK')}
                                        allowClear
                                        showSearch
                                        filterOption={(input, option) =>
                                          (option!.children as any)?.toLowerCase().indexOf(input.toLowerCase()) >= 0
                                        }
                                        disabled={locked}
                                      >
                                        <Select.Option key={`dimona-no-place-of-work`} value={'null'}>
                                          {t('DIMONA.NO_PLACE_OF_WORK')}
                                        </Select.Option>
                                        {placesOfWork.map((place) => (
                                          <Select.Option key={place} value={place}>
                                            {place}
                                          </Select.Option>
                                        ))}
                                      </Select>
                                    </Form.Item>
                                  )}
                                </>
                              );
                            }
                          }}
                        </Form.Item>
                      )}
                      <Form.Item
                        shouldUpdate={(prevValues, curValues) =>
                          prevValues.dimona !== curValues.dimona ||
                          prevValues.workerType !== curValues.workerType ||
                          prevValues.start !== curValues.start ||
                          prevValues.end !== curValues.end
                        }
                        style={{ margin: 0 }}
                      >
                        {(formInstance) => {
                          const dVal = formInstance.getFieldValue('dimona');
                          const wt = formInstance.getFieldValue('workerType');
                          const s = formInstance.getFieldValue('start');
                          const e = formInstance.getFieldValue('end');
                          if (!dVal || (wt !== 'OTH' && wt !== 'FLX' && wt !== 'STU') || !e || !s) return null;
                          const startM = moment(s);
                          const endM = moment(e);
                          const sameDay = startM.isSame(endM, 'day');
                          const nextDay = endM.diff(startM, 'days') === 1;
                          if (!sameDay && !nextDay) return null;
                          return (
                            <Row gutter={10}>
                              <Col span={12}>
                                <Form.Item
                                  name="startHour"
                                  label={t('GLOBAL.START_HOUR')}
                                  rules={[{ required: !locked, message: t('GLOBAL.START_HOUR_REQUIRED') }]}
                                >
                                  <DatePicker
                                    picker="time"
                                    format="HH:mm"
                                    style={{ width: '100%' }}
                                    disabled={locked}
                                  />
                                </Form.Item>
                              </Col>
                              <Col span={12}>
                                <Form.Item
                                  name="endHour"
                                  label={t('GLOBAL.END_HOUR')}
                                  rules={[{ required: !locked, message: t('GLOBAL.END_HOUR_REQUIRED') }]}
                                >
                                  <DatePicker
                                    picker="time"
                                    format="HH:mm"
                                    style={{ width: '100%' }}
                                    disabled={locked}
                                  />
                                </Form.Item>
                              </Col>
                            </Row>
                          );
                        }}
                      </Form.Item>
                    </Form.Item>
                  )}
                </div>
              </Col>
              <Col span={windowSize.innerWidth > 900 ? 12 : 24}>
                <div className="preview-pane">
                  {htmlEditorVisible ? (
                    <Editor
                      tinymceScriptSrc={process.env.PUBLIC_URL + '/tinymce/tinymce.min.js'}
                      onInit={(evt, editor) => (editorRef.current = editor)}
                      initialValue={htmlContent}
                      init={{
                        height: 600,
                        menubar: false,
                        setup: function (editor) {
                          editor.ui.registry.addMenuButton('placeholders', {
                            text: 'Variables',
                            fetch: (callback) => {
                              callback(
                                variablesObjectToArray(placeholdersRef.current)?.map(({ id, label }: any) => ({
                                  type: 'menuitem',
                                  text: label,
                                  onAction: function () {
                                    editor.insertContent(
                                      `<code data-key="${id}" class="mceNonEditable" contenteditable="false">${label}</code>`,
                                    );
                                  },
                                })),
                              );
                            },
                          });
                        },
                        plugins: TINYMCE_PLUGINS,
                        toolbar: TINYMCE_TOOLBAR,
                        content_style: TINYMCE_CONTENT_STYLE,
                      }}
                    />
                  ) : zonedTemplate && (zonedTemplate.images?.length ?? 0) > 0 ? (
                    // zoned template selected: page images with the zones
                    // that will be stamped on the generated contract
                    <ZonedTemplatePreview
                      images={zonedTemplate.images}
                      zones={zonedTemplate.zones || []}
                      variables={contractVariables}
                    />
                  ) : !file &&
                    activeContract?.type === 'zoned' &&
                    !activeContract.signedAt &&
                    uploadedFileImages.length > 0 &&
                    !(showFilledPreview && previewPdf) ? (
                    // zoned contract not yet signed (even if already sent):
                    // show its zones overlaid on the BLANK source pages,
                    // editable, instead of the flat stamped pdf
                    <ZonedTemplatePreview
                      images={uploadedFileImages}
                      zones={activeContract.zones || []}
                      variables={contractVariables}
                      leftActions={
                        <Button className="zone-editor-btn" loading={regenerating} onClick={onRegeneratePreview}>
                          {t('documents.zones.regenerate-preview', 'Régénérer la preview')}
                        </Button>
                      }
                      actions={
                        <>
                          {previewPdf && (
                            <Button
                              className="zone-editor-btn"
                              style={{ marginRight: 8 }}
                              onClick={() => setShowFilledPreview(true)}
                            >
                              {t('documents.zones.preview-filled', 'Aperçu rempli')}
                            </Button>
                          )}
                          <Button
                            className="zone-editor-btn"
                            onClick={() => history.push(`/app/documents/contracts/${contractId}/zones`)}
                          >
                            {t('documents.zones.editor-title')}
                          </Button>
                        </>
                      }
                    />
                  ) : isZonedUpload && previewDocumentFileId && uploadedFileImages.length > 0 ? (
                    // new uploaded (or duplicated) zoned contract: page
                    // images with the placed zones overlaid; the contract
                    // is created on Sauvegarder
                    <ZonedTemplatePreview
                      images={uploadedFileImages}
                      zones={zones}
                      variables={contractVariables}
                      actions={
                        <Button className="zone-editor-btn" onClick={() => setPlacingZones(true)}>
                          {zones.length > 0
                            ? t('documents.zones.edit-zones', 'Modifier les zones')
                            : t('documents.zones.editor-title')}
                        </Button>
                      }
                    />
                  ) : previewPdf &&
                    // a zoned contract awaiting its page images shows the zones
                    // overlay, not the flat pdf: keep a spinner instead of
                    // flashing the iframe until uploadedFileImages arrive
                    !(
                      (!file && activeContract?.type === 'zoned' && !activeContract?.signedAt && !showFilledPreview) ||
                      (isZonedUpload && previewDocumentFileId)
                    ) ? (
                    <div className="preview-with-toolbar">
                      {/* uploaded contract whose page images are not ready
                          yet: keep the flat pdf preview */}
                      {isZonedUpload && previewDocumentFileId && (
                        <div className="preview-toolbar">
                          <Button
                            className="zone-editor-btn"
                            loading={uploadedFileImages.length === 0}
                            disabled={uploadedFileImages.length === 0}
                            onClick={() => setPlacingZones(true)}
                          >
                            {zones.length > 0
                              ? t('documents.zones.edit-zones', 'Modifier les zones')
                              : t('documents.zones.editor-title')}
                          </Button>
                        </div>
                      )}
                      {/* sent zoned contract: rendered pdf, but the zones
                          stay editable until the document is signed */}
                      {activeContract?.type === 'zoned' && !activeContract.signedAt && (
                        <div className="preview-toolbar">
                          {uploadedFileImages.length > 0 && (
                            <Button
                              className="zone-editor-btn"
                              style={{ marginRight: 8 }}
                              onClick={() => setShowFilledPreview(false)}
                            >
                              {t('documents.zones.show-zones', 'Voir les zones')}
                            </Button>
                          )}
                          <Button
                            className="zone-editor-btn"
                            onClick={() => history.push(`/app/documents/contracts/${contractId}/zones`)}
                          >
                            {t('documents.zones.editor-title')}
                          </Button>
                        </div>
                      )}
                      {/* key forces a full remount after a regenerate so
                          the overwritten PDF is reloaded, not served from
                          cache */}
                      <iframe
                        key={previewPdf}
                        src={previewPdf}
                        width="100%"
                        height="100%"
                        style={{ border: 0, minHeight: 600 }}
                      />
                    </div>
                  ) : file ||
                    fileName ||
                    activeContractTemplate ||
                    activeContract?.type === 'zoned' ||
                    (isZonedUpload && previewDocumentFileId) ? (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 60 }}>
                      <Spin spinning />
                      <span>{t('DOCUMENTS.PREVIEWS.LOADING')}</span>
                    </div>
                  ) : (
                    // upload mode, nothing chosen yet
                    <div className="preview-empty">{t('documents.zones.upload-prompt')}</div>
                  )}
                </div>
              </Col>
            </Row>
          </Form>
        </Spin>
      </TableView>
    </>
  );
};

const ContractStyled = styled(Contract)`
  background: ${colors.blueExtraLight};
  border-radius: 3px;

  label {
    width: 100%;
  }

  .ant-form-item-label {
    padding: 0 !important;
  }

  .ant-form-item-label > label {
    font-size: unset;
    padding: 0;
  }

  .upload-row {
    display: flex;
    align-items: center;
    gap: 14px;
    min-height: 42px;

    .upload-file-container {
      flex: 1 1 auto;
      min-width: 0;
      width: 100%;
    }

    .html-toggle {
      white-space: nowrap;
    }

    .variables-link {
      margin-left: auto;
      white-space: nowrap;
      text-decoration: underline;
    }
  }

  .upload-file-container {
    display: flex;
    justify-content: space-between;
    align-items: center;
    .left {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex: 1;
      min-width: 0;
      border-radius: 5px;
      background-color: #f6f8fc;
      border: 1px solid #e2e6ef;
      &.locked {
        background-color: #f5f5f5 !important;
      }
      .icon-plus {
        transform: rotate(45deg);
        padding: 0 15px;
        cursor: pointer;
      }
    }
    .browse-btn-container {
      flex: 1;
      min-width: 0;
      .ant-upload-select {
        width: 100%;
        .browse-btn {
          display: block;
          text-align: left;
          padding: 10px;
          width: 100%;
          /* long file names truncate instead of overflowing onto the
             checkbox next to the field */
          overflow: hidden;
          white-space: nowrap;
          text-overflow: ellipsis;
        }
      }
    }
  }

  .ant-row {
    margin-bottom: 20px;
  }
  /* field-pair grid rows inside the cards: Form.Item margins are
     enough. Form.Item itself IS an .ant-row in antd4, so exclude it
     or every label+field block loses its breathing room. */
  .card-shadow .ant-row:not(.ant-form-item) {
    margin-bottom: 0;
  }
  .contract-container {
    padding: 0 25px 25px;
  }
  .tox-tinymce {
    margin-bottom: 40px;
  }
  .card-shadow {
    padding: 20px !important;
    justify-content: flex-start;
    /* hug the top of the column whatever the preview height is */
    min-height: 0;
    height: auto;
    margin-bottom: 20px;
  }

  /* Right vertical half: the document preview sticks to the viewport
     and scrolls on its own, next to the stacked form cards. */
  .zone-editor-fullwidth {
    .zone-editor-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 12px;

      .zone-editor-title {
        font-size: 16px;
        font-weight: 600;
        color: #29313f;
      }
    }
  }

  .preview-pane {
    position: sticky;
    top: 10px;
    height: calc(100vh - 200px - var(--v4-banner, 0px));
    min-height: 600px;
    overflow: auto;
    border-radius: 4px;

    iframe {
      height: 100%;
    }

    .preview-with-toolbar {
      display: flex;
      flex-direction: column;
      height: 100%;

      .preview-toolbar {
        display: flex;
        justify-content: flex-end;
        padding: 6px 6px 10px;
        background: rgba(255, 255, 255, 0.92);
      }

      iframe {
        flex: 1;
      }
    }

    .preview-empty {
      height: 100%;
      min-height: 300px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #8c8c8c;
      background: #fff;
      border: 1px dashed #d9d9d9;
      border-radius: 4px;
      padding: 24px;
      text-align: center;
    }

    /* dark navy so it cannot be mistaken for the green Sauvegarder */
    .zone-editor-btn {
      background: ${colors.blue};
      border-color: ${colors.blue};
      color: #fff;
      height: 35px;
      padding: 0 15px;
      font-weight: 100;
      border-radius: 3px;
      font-size: 12px;

      &:hover,
      &:focus {
        background: #3d4859;
        border-color: #3d4859;
        color: #fff;
      }
    }
  }
`;

export default ContractStyled;

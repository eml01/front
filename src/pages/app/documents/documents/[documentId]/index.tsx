import { usePusher } from '@/components/PusherProvider';
import AuthContext from '@/context';
import { useWindowSize } from '@/hooks/use-window-size';
import TableViewStyled from '@/layouts/TableView';
import AppContext from '@/pages/app/context';
import { useDocumentSettings } from '@/pages/app/settings/documents/hooks/use-document-settings';
import colors from '@/styles/colors';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import {
  appendToFilename,
  getHtmlWithCodes,
  getHtmlWithVariables,
  handleError,
  hasFeature,
  isset,
  TINYMCE_CONTENT_STYLE,
  TINYMCE_PLUGINS,
  TINYMCE_TOOLBAR,
  variablesObjectToArray,
} from '@/utils';
import { Editor } from '@tinymce/tinymce-react';
import { useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Checkbox, Col, DatePicker, Form, Input, message, Modal, Radio, Row, Select, Spin, Upload } from 'antd';
import { useForm } from 'antd/es/form/Form';
import { RcFile } from 'antd/es/upload/interface';
import TextArea from 'antd/lib/input/TextArea';
import moment from 'moment';
import 'moment-timezone';
import { Channel } from 'pusher-js';
import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Prompt, useHistory, useLocation, useParams } from 'react-router-dom';
import styled from 'styled-components';
import { uploadFileToSignedUrl } from '../../api';
import ZonedTemplateEditor from '../../components/zoned-editor/zoned-template-editor';
import ZonedTemplatePreview from '../../components/zoned-editor/zoned-template-preview';
import { useSignatures } from '../../signatures/hooks/use-signatures';
import { V4DocumentVariables } from '../../types/index.types';
import { V4DocumentZone } from '../../types/zones.types';
import {
  createDocument,
  editDocument,
  getDocument,
  getUploadedFilePreviews,
  regenerateDocument,
  resyncDocumentZones,
} from '../api';
import { useDocument } from '../hooks/use-document';
import { useDocumentVariables } from '../hooks/use-document-variables';
import { useDocumentTemplate } from '../templates/hooks/use-document-template';
import { useDocumentTemplates } from '../templates/hooks/use-document-templates';
import { V4Document, V4ManageDocumentPayload } from '../types/documents.types';
import Header from './header';
moment.tz.setDefault('Atlantic/Reykjavik');

const { Option } = Select;

interface Props {
  className?: string;
}

const Document: React.FC<Props> = ({ className }) => {
  const location = useLocation<any>();
  const {
    state: {
      activeDepartmentId,
      users,
      loadingUsers,
      userCategories,
      loadingUserCategories,
      skills,
      loadingSkills,
      features,
      featuresContext,
      activeSection,
      sections,
      loadingSections,
    },
  } = useContext(AppContext);
  const {
    state: { userDetails },
  } = useContext(AuthContext);
  const { t } = useTranslation(undefined, { useSuspense: false });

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
      if (!user.sections && hasFeature(features, FeatureSlug.SECTIONS)) return false;
      if (user.sections) {
        const sectionIds: any[] = (user.sections as any).split(',');
        return sectionIds.some((id) => allSectionIds.includes(id));
      }
      return true;
    });

    return users;
  }, [users, activeSection, sections, userDetails]);

  //V4
  const [form] = useForm();
  const { documentId } = useParams<any>();
  const history = useHistory();
  const queryClient = useQueryClient();
  const placeholdersRef = useRef<V4DocumentVariables | null>(null);
  const editorRef = useRef<any>(null);
  const previewRef = useRef<any>(null);
  const pusher = usePusher();

  const { windowSize } = useWindowSize();
  const { document: activeDocument, loading: loadingDocument } = useDocument(documentId);
  const { documentTemplates, loading: loadingDocumentTemplates } = useDocumentTemplates();
  const { signatures, loading: loadingSignatures } = useSignatures();
  const { documentVariables } = useDocumentVariables();
  const { documentSettings } = useDocumentSettings();

  const [loading, setLoading] = useState<boolean>(false);
  const [htmlContent, setHtmlContent] = useState<string>('');
  const [activeTemplateId, setActiveTemplateId] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  const [uploadedFileData, setUploadedFileData] = useState<{
    documentFiles: string[];
  } | null>(null);
  const [previewPdf, setPreviewPdf] = useState<string | null>(null);
  const [zones, setZones] = useState<V4DocumentZone[]>([]);
  const [placingZones, setPlacingZones] = useState<boolean>(false);
  const [uploadedFileImages, setUploadedFileImages] = useState<string[]>([]);
  const [showFilledPreview, setShowFilledPreview] = useState<boolean>(false);
  const [regenerating, setRegenerating] = useState<boolean>(false);
  const [resyncing, setResyncing] = useState<boolean>(false);
  const [duplicateSource, setDuplicateSource] = useState<V4Document | null>(null);
  // default is the zoned upload flow; the html/text editor is opt-in
  const [htmlMode, setHtmlMode] = useState<boolean>(false);
  // tracks unsaved edits so "Retour" can warn before discarding them
  const [dirty, setDirty] = useState<boolean>(false);
  // set true right before an intentional navigation (Back-confirmed or post-save)
  // so the <Prompt> guard does not double-prompt on those transitions
  const skipLeaveGuardRef = useRef(false);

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

  const newDocument = documentId == 'new';
  // a general document goes to several recipients, so it is locked once
  // sent (there is no single "signed" state like on a contract)
  const locked = activeDocument ? !!activeDocument.sentAt : false;
  // when auto-approve is on, saving a new document also sends it
  const autoSend = newDocument && !!documentSettings?.general?.autoApproveDocuments;

  const { documentTemplate: activeDocumentTemplate, loading: loadingDocumentTemplate } = useDocumentTemplate(
    activeTemplateId,
  );

  // A one-shot uploaded document (no template) carries its own zones,
  // like a one-shot zoned contract.
  const isZonedUpload =
    !htmlMode && newDocument && (!!file || (!activeDocumentTemplate && duplicateSource?.type === 'zoned'));

  // the html/text editor only shows in html mode (or for an html template)
  const htmlEditorVisible =
    !locked &&
    !file &&
    !fileName &&
    activeDocumentTemplate?.type !== 'zoned' &&
    (htmlMode || activeDocumentTemplate?.type === 'html');

  // The zones overlay is always drawn on the BLANK source document
  // previews (never the stamped render).
  const previewDocumentFileId = isZonedUpload
    ? uploadedFileData?.documentFiles?.[0] ??
      (duplicateSource?.type === 'zoned' ? duplicateSource.documentFileId ?? undefined : undefined)
    : activeDocument?.type === 'zoned' && !activeDocument.sentAt
    ? activeDocument.documentFileId ?? undefined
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

  // Duplicating: pre-fill the NEW document form from the source document
  // (fields + zones). Nothing is persisted until the user saves.
  useEffect(() => {
    const sourceId = (location.state as any)?.duplicateFromId;
    if (!newDocument || !sourceId || duplicateSource) return;
    let mounted = true;
    getDocument(sourceId)
      .then((src) => {
        if (!mounted) return;
        setDuplicateSource(src);

        if (src.type === 'zoned') {
          setZones(src.zones || []);
        } else if (src.type === 'upload') {
          setFileName(src.fileName ?? null);
          if (src.file) setPreviewPdf(src.file);
        } else if (src.type === 'html') {
          setHtmlContent(getHtmlWithCodes(src.html, documentVariables));
          setHtmlMode(true);
        }

        const recipient = src.recipients?.[0];
        form.setFieldsValue({
          title: src.title,
          signatureRequired: src.signatureRequired,
          adminSignatureId: src.adminSignatureId,
          message: src.message,
          recipientType: recipient?.type ?? undefined,
          users: recipient?.type === 'users' ? recipient.ids : undefined,
          skills: recipient?.type === 'skills' ? recipient.ids : undefined,
          status: recipient?.type === 'status' ? recipient.ids : undefined,
          sections: recipient?.type === 'sections' ? recipient.ids : undefined,
        });
      })
      .catch(() => {
        // duplication source could not be loaded: stay on an empty form
      });
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newDocument, location.state, duplicateSource, documentVariables]);

  useEffect(() => {
    let channel: Channel | null = null;

    if (pusher && activeDepartmentId && userDetails) {
      channel = pusher.channel(`private-App.User.${userDetails.id}.Department.${activeDepartmentId}`);

      if (!channel) return;

      const callbacks = channel.callbacks;

      if (!callbacks.get('document_file_preview_generated')) {
        channel.bind('document_file_preview_generated', async (message: any) => {
          setPreviewPdf(message.pdfUrl);
        });
      }
    }

    return () => {
      if (channel) {
        channel.unbind();
      }
    };
  }, [pusher, activeDepartmentId, userDetails]);

  // Set default signatures (if any)
  useEffect(() => {
    const defaultSignature = signatures.find((signature) => signature.default);

    if (!defaultSignature) return;

    form.setFieldsValue({
      adminSignatureId: defaultSignature.id,
    });
  }, [signatures]);

  useEffect(() => {
    if (!file) return;
    const upload = async () => {
      const data = await uploadFileToSignedUrl(
        [{ filename: appendToFilename(file.name, `${activeDepartmentId}_${moment().unix()}`), filetype: file.type }],
        [file],
        true,
        'general',
        // one-shot upload without template: zoned flow -> generate the
        // blank page images used by the zone editor / overlay
        !htmlMode && !activeDocumentTemplate,
      );
      setUploadedFileData(data);
    };
    upload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);

  // Add variables to the editor "variabled" selector
  useEffect(() => {
    if (documentVariables) {
      placeholdersRef.current = documentVariables;
    }
  }, [documentVariables]);

  useEffect(() => {
    if (!activeDocument) return;

    const activeRecipient = activeDocument.recipients[0];

    form.setFieldsValue({
      ...activeDocument,
      expiryDate: activeDocument.expiryDate ? moment(activeDocument.expiryDate) : undefined,
      recipientType: activeRecipient.type,
      users: activeRecipient.type === 'users' ? activeRecipient.ids : undefined,
      skills: activeRecipient.type === 'skills' ? activeRecipient.ids : undefined,
      status: activeRecipient.type === 'status' ? activeRecipient.ids : undefined,
      sections: activeRecipient.type === 'sections' ? activeRecipient.ids : undefined,
    });

    if (activeDocument.fileName && activeDocument.type == 'upload') {
      setFileName(activeDocument.fileName);
    }

    if (activeDocument.type == 'html') {
      setHtmlContent(getHtmlWithCodes(activeDocument.html, documentVariables));
    }

    if (activeDocument.file) {
      setPreviewPdf(activeDocument.file);
    }
  }, [location.pathname, documentId, activeDocument, documentVariables]);

  // Set template data
  useEffect(() => {
    if (!activeDocumentTemplate) return;

    const { signatureRequired, adminSignatureId } = form.getFieldsValue();

    const {
      fields: { signatureRequired: tdSignatureRequired, signatureId: tdSignatureId },
      html,
      fileName,
      type,
      file,
    } = activeDocumentTemplate;

    if (fileName && type == 'upload') {
      setFileName(fileName);
    }

    if (html) {
      setHtmlContent(getHtmlWithCodes(html, documentVariables));
    }

    if (file) {
      setPreviewPdf(file);
    }

    form.setFieldsValue({
      signatureRequired: signatureRequired ? signatureRequired : tdSignatureRequired,
      adminSignatureId: adminSignatureId ? adminSignatureId : isset(tdSignatureId) ? tdSignatureId : undefined,
    });
  }, [form, activeDocumentTemplate, documentTemplates, documentVariables]);

  const onWantToChangeTemplateId = (value: string) => {
    if (editorRef.current?.getContent()) {
      Modal.confirm({
        title: t('GLOBAL.WARNING'),
        type: 'warning',
        content: t('DOCUMENTS.MODAL_CHANGE_TEMPLATE.CONTENT'),
        cancelText: t('GLOBAL.CANCEL'),
        okText: t('GLOBAL.VALIDATE'),
        okType: 'danger',
        onOk: () => {
          setActiveTemplateId(value);
          setFile(null);
          setFileName(null);
          setActiveTemplateId(value);
          setDirty(true);
        },
        onCancel: () => {
          form.setFieldsValue({ templateId: activeTemplateId });
        },
      });
    } else {
      setFile(null);
      setFileName(null);
      setActiveTemplateId(value);
      setDirty(true);
    }
  };

  const onFinish = async (values: any) => {
    setLoading(true);

    const basePayload = {
      title: values.title,
      fileName: 'filename',
      signatureRequired: values.signatureRequired || false,
      adminSignatureId: values.adminSignatureId,
      recipients: [
        values.recipientType == 'all' && { type: 'all', ids: [] },
        values.users && { type: 'users', ids: values.users },
        values.skills && { type: 'skills', ids: values.skills },
        values.status && { type: 'status', ids: values.status },
        values.sections && { type: 'sections', ids: values.sections },
      ].filter(Boolean),
      expiryDate: values.expiryDate?.format('YYYY-MM-DD'),
      templateId: values.templateId,
      message: values.message,
    };

    let payload: V4ManageDocumentPayload;

    payload = {
      ...basePayload,
      type: 'html',
      html: getHtmlWithVariables(editorRef?.current?.getContent()),
    };

    if (file && uploadedFileData) {
      // a one-shot uploaded document without a template carries its own
      // zones; otherwise it is a plain upload
      if (!activeDocumentTemplate && (newDocument || activeDocument?.type === 'zoned')) {
        payload = {
          ...basePayload,
          type: 'zoned',
          file: uploadedFileData.documentFiles[0],
          zones: newDocument ? zones : activeDocument?.zones ?? [],
        };
      } else {
        payload = {
          ...basePayload,
          type: 'upload',
          file: uploadedFileData.documentFiles[0],
        };
      }
    } else if (newDocument && duplicateSource?.type === 'zoned' && duplicateSource.documentFileId) {
      payload = {
        ...basePayload,
        type: 'zoned',
        file: duplicateSource.documentFileId,
        zones,
      };
    } else if (newDocument && duplicateSource?.type === 'upload' && duplicateSource.documentFileId) {
      payload = {
        ...basePayload,
        type: 'upload',
        file: duplicateSource.documentFileId,
      };
    } else if (activeDocument?.type === 'zoned' && activeDocument.documentFileId) {
      payload = {
        ...basePayload,
        type: 'zoned',
        file: activeDocument.documentFileId,
        zones: activeDocument.zones ?? [],
      };
    } else if (fileName && activeDocument?.documentFileId) {
      payload = {
        ...basePayload,
        type: 'upload',
        file: activeDocument?.documentFileId,
      };
    } else if (activeDocumentTemplate?.type === 'zoned' && activeDocumentTemplate.documentFileId) {
      // a zoned template was selected: inherit its source file + zones
      payload = {
        ...basePayload,
        type: 'zoned',
        file: activeDocumentTemplate.documentFileId,
        zones: activeDocumentTemplate.zones ?? [],
      };
    } else if (fileName && activeDocumentTemplate?.documentFileId) {
      payload = {
        ...basePayload,
        type: 'upload',
        file: activeDocumentTemplate?.documentFileId,
      };
    }

    try {
      if (newDocument) {
        const created: any = await createDocument(payload);
        message.success(t('documents.documents.document-created'));
        // a zoned document whose zones were not placed inline: continue to
        // the zone editor
        if (payload.type === 'zoned' && !payload.templateId && created?.data?.id && zones.length === 0) {
          history.push(`/app/documents/documents/${created.data.id}/zones`);
          return;
        }
      } else {
        await editDocument(documentId, payload);
        message.success(t('documents.documents.document-edited'));
      }
      skipLeaveGuardRef.current = true;
      history.push('/app/documents/documents/all');
    } catch (error) {
      handleError(error);
    } finally {
      setLoading(false);
    }
  };

  const beforeUpload = (file: RcFile) => {
    // a new file fully replaces any previous upload: drop the old
    // preview, page images and placed zones before processing it
    setFile(file);
    setFileName(null);
    setPreviewPdf(null);
    setUploadedFileData(null);
    setUploadedFileImages([]);
    setZones([]);
    setPlacingZones(false);
    setShowFilledPreview(false);
    // uploading a file and using a template are mutually exclusive: drop
    // any selected template so the uploaded file drives the zoned flow
    setActiveTemplateId(null);
    form.setFieldsValue({ templateId: undefined });
    setDirty(true);
    // LIST_IGNORE (not false): antd keeps no internal file, so re-selecting
    // replaces the document directly instead of staying stuck (maxCount=1)
    return Upload.LIST_IGNORE;
  };

  const onClearTemplate = () => {
    setFile(null);
    setFileName(null);
    setPreviewPdf(null);
    setUploadedFileData(null);
    setUploadedFileImages([]);
    setZones([]);
    setPlacingZones(false);
    setDirty(true);
  };

  // Re-render the preview of an unsent zoned document so changes to the
  // bound data are reflected.
  const onRegeneratePreview = async () => {
    setRegenerating(true);
    try {
      await regenerateDocument(documentId);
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

  // Re-pull the latest template zones onto a template-based document whose
  // fields were repositioned on the template after it was created. Allowed
  // only while no recipient has signed (BUG-4704).
  const onResyncZones = async () => {
    setResyncing(true);
    try {
      await resyncDocumentZones(documentId);
      message.success(t('documents.zones.resync-done', 'Zones resynchronisées depuis le modèle'));
      await queryClient.invalidateQueries(['get-document', activeDepartmentId, documentId]);
      if (previewPdf) {
        const base = previewPdf.split('#')[0];
        setPreviewPdf(`${base}${base.includes('?') ? '&' : '?'}r=${moment().unix()}`);
      }
    } catch (error) {
      handleError(error);
    } finally {
      setResyncing(false);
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
      <TableViewStyled className={className}>
        {!placingZones && (
          <Header
            locked={locked}
            form={form}
            loading={loading}
            dirty={dirty}
            autoSend={autoSend}
            onConfirmedLeave={() => {
              skipLeaveGuardRef.current = true;
            }}
          />
        )}
        <Spin spinning={loadingDocument || loading}>
          <Form
            layout="vertical"
            size="large"
            form={form}
            onFinish={onFinish}
            onValuesChange={() => setDirty(true)}
            scrollToFirstError={true}
            initialValues={{ recipientType: 'all' }}
            className="contract-container"
          >
            {placingZones && (
              <div className="zone-editor-fullwidth">
                <div className="zone-editor-bar">
                  <span className="zone-editor-title">{t('documents.zones.editor-title')}</span>
                  <Button type="primary" onClick={() => setPlacingZones(false)}>
                    {t('documents.zones.done-placing', 'Terminer')}
                  </Button>
                </div>
                <ZonedTemplateEditor
                  images={uploadedFileImages}
                  zones={zones}
                  variables={documentVariables}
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
                  <Form.Item label={t('GLOBAL.RECIPIENTS')} name="recipientType" rules={[{ required: true }]}>
                    <Radio.Group
                      options={[
                        { label: t('GLOBAL.ALL'), value: 'all' },
                        { label: t('GLOBAL.USER(S)'), value: 'users' },
                        { label: t('GLOBAL.USER_CATEGORY(IES)'), value: 'status' },
                        ...(hasFeature(features, FeatureSlug.SKILLS)
                          ? [{ label: t('GLOBAL.SKILL(S)'), value: 'skills' }]
                          : []),
                        ...(hasFeature(features, FeatureSlug.SECTIONS) && sections.length > 0
                          ? [{ label: t('GLOBAL.SECTIONS'), value: 'sections' }]
                          : []),
                      ]}
                      disabled={locked}
                    />
                  </Form.Item>
                  <Form.Item
                    style={{ marginBottom: 0 }}
                    shouldUpdate={(prevValues, curValues) => prevValues.recipientType !== curValues.recipientType}
                  >
                    {(form) => {
                      const recipientType = form.getFieldValue('recipientType');
                      let formItem = null;
                      switch (recipientType) {
                        case 'users': {
                          formItem = (
                            <Form.Item
                              label={t('GLOBAL.USER(S)')}
                              name="users"
                              rules={[{ required: true }]}
                              style={{ width: '100%' }}
                            >
                              <Select
                                mode="multiple"
                                allowClear
                                getPopupContainer={(trigger) => trigger}
                                showSearch
                                loading={loadingUsers}
                                placeholder={t('FORMS.USER_PLACEHOLDER')}
                                optionFilterProp="children"
                                filterOption={(input, option) =>
                                  option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0
                                }
                                disabled={locked}
                              >
                                {filteredUsers?.map((user) => {
                                  const { recordId, firstname, lastname } = user;
                                  return (
                                    <Option key={`user_${recordId}`} value={`${recordId}`}>
                                      {`${firstname} ${lastname}`}
                                    </Option>
                                  );
                                })}
                              </Select>
                            </Form.Item>
                          );
                          break;
                        }
                        case 'status': {
                          formItem = (
                            <Form.Item
                              label={t('GLOBAL.USER_CATEGORY(IES)')}
                              name="status"
                              rules={[{ required: true }]}
                              style={{ width: '100%' }}
                            >
                              <Select
                                allowClear
                                mode="multiple"
                                getPopupContainer={(trigger) => trigger}
                                showSearch
                                loading={loadingUserCategories}
                                placeholder={t('FORMS.USER_CATEGORY_PLACEHOLDER')}
                                optionFilterProp="children"
                                filterOption={(input, option) =>
                                  option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0
                                }
                                disabled={locked}
                              >
                                {userCategories?.map((userCategory) => {
                                  const { id, name } = userCategory;
                                  return (
                                    <Option key={`userCategory_${id}`} value={`${id}`}>
                                      {name}
                                    </Option>
                                  );
                                })}
                              </Select>
                            </Form.Item>
                          );
                          break;
                        }
                        case 'skills': {
                          formItem = (
                            <Form.Item
                              label={t('GLOBAL.SKILL(S)')}
                              name="skills"
                              rules={[{ required: true }]}
                              style={{ width: '100%' }}
                            >
                              <Select
                                allowClear
                                mode="multiple"
                                getPopupContainer={(trigger) => trigger}
                                showSearch
                                loading={loadingSkills}
                                placeholder={t('FORMS.SKILL_PLACEHOLDER')}
                                optionFilterProp="children"
                                filterOption={(input, option) =>
                                  option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0
                                }
                                disabled={locked}
                              >
                                {skills?.map((skill) => {
                                  const { id, name } = skill;
                                  return (
                                    <Option key={`skill_${id}`} value={`${id}`}>
                                      {name}
                                    </Option>
                                  );
                                })}
                              </Select>
                            </Form.Item>
                          );
                          break;
                        }
                        case 'sections': {
                          formItem = (
                            <Form.Item
                              label={t('GLOBAL.SECTIONS')}
                              name="sections"
                              rules={[{ required: true }]}
                              style={{ width: '100%' }}
                            >
                              <Select
                                allowClear
                                mode="multiple"
                                getPopupContainer={(trigger) => trigger}
                                showSearch
                                loading={loadingSections}
                                placeholder={t('FORMS.SECTIONS_PLACEHOLDER')}
                                optionFilterProp="children"
                                filterOption={(input, option) =>
                                  option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0
                                }
                                disabled={locked}
                              >
                                {sections?.map((section) => {
                                  const { id, name } = section;
                                  return (
                                    <Option key={`section_${id}`} value={`${id}`}>
                                      {name}
                                    </Option>
                                  );
                                })}
                              </Select>
                            </Form.Item>
                          );
                          break;
                        }
                      }
                      return (
                        <React.Fragment>
                          {formItem}
                          <Form.Item
                            label={t('DOCUMENTS.DOCUMENTS.DOCUMENT.FORM.NAME')}
                            name="title"
                            rules={[{ required: true }]}
                            style={{
                              display: 'inline-block',
                              width: windowSize.innerWidth > 900 ? 'calc(50% - 5px)' : '100%',
                              marginRight: '10px',
                            }}
                          >
                            <Input placeholder={t('DOCUMENTS.DOCUMENTS.DOCUMENT.FORM.NAME')} disabled={locked} />
                          </Form.Item>
                          {hasFeature(features, FeatureSlug.TEMPLATES) && (
                            <Form.Item
                              label={t('DOCUMENTS.DOCUMENTS.DOCUMENT.FORM.TEMPLATE')}
                              name="templateId"
                              style={{
                                display: 'inline-block',
                                width: windowSize.innerWidth > 900 ? 'calc(50% - 5px)' : '100%',
                              }}
                            >
                              <Select
                                allowClear
                                getPopupContainer={(trigger) => trigger}
                                loading={loadingDocumentTemplates}
                                showSearch
                                placeholder={t('DOCUMENTS.DOCUMENTS.DOCUMENT.FORM.TEMPLATE_PLACEHOLDER')}
                                optionFilterProp="children"
                                onChange={onWantToChangeTemplateId}
                                filterOption={(input, option) =>
                                  option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0
                                }
                                disabled={locked}
                              >
                                {documentTemplates.map((template) => {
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
                        </React.Fragment>
                      );
                    }}
                  </Form.Item>
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      flexDirection: windowSize.innerWidth > 900 ? 'row' : 'column',
                    }}
                  >
                    <Form.Item
                      name="expiryDate"
                      label={t('GLOBAL.EXPIRATION_DATE')}
                      style={{
                        display: 'inline-block',
                        width: windowSize.innerWidth > 900 ? 'calc(50% - 5px)' : '100%',
                        marginRight: '10px',
                      }}
                    >
                      <DatePicker
                        style={{ width: '100%' }}
                        format={'L'}
                        onSelect={(e) => {
                          form.setFieldsValue({
                            expiryDate: e,
                          });
                        }}
                        disabled={locked}
                      />
                    </Form.Item>
                    {(!locked || (locked && fileName)) && (
                      <Form.Item
                        label={t('documents.documents.upload-document', 'Charger un document (pdf, word, xls, ...)')}
                        style={{
                          display: 'inline-block',
                          width: windowSize.innerWidth > 900 ? 'calc(50% - 5px)' : '100%',
                          marginRight: '10px',
                        }}
                      >
                        <div className="upload-file-container">
                          <div className={`left ${locked ? 'locked' : ''}`}>
                            <Upload
                              beforeUpload={beforeUpload}
                              accept=".pdf,.doc,.docx,.rtf,.odt,.txt,.xls,.xlsx,.ods,.csv,.ppt,.pptx,.odp,.png,.jpg,.jpeg,.gif"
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
                      </Form.Item>
                    )}
                    {!locked && (
                      <Form.Item
                        label={' '}
                        style={{
                          display: 'inline-block',
                          width: windowSize.innerWidth > 900 ? 'calc(50% - 5px)' : '100%',
                        }}
                      >
                        <Checkbox
                          checked={htmlMode}
                          disabled={!!file || !!fileName}
                          onChange={(event) => {
                            setHtmlMode(event.target.checked);
                            setDirty(true);
                          }}
                        >
                          {t('documents.zones.use-html-checkbox', 'Modèle texte (HTML)')}
                        </Checkbox>
                      </Form.Item>
                    )}
                    {hasFeature(features, FeatureSlug.SIGNATURES) && (
                      <Form.Item
                        name="signatureRequired"
                        valuePropName="checked"
                        style={{
                          display: 'inline-block',
                          width: windowSize.innerWidth > 900 ? 'calc(50% - 5px)' : '100%',
                        }}
                      >
                        <Checkbox disabled={locked}>{t('FORMS.REQUIRED_SIGNATURE')}</Checkbox>
                      </Form.Item>
                    )}
                  </div>
                  <Form.Item
                    noStyle
                    shouldUpdate={(prevValues, curValues) =>
                      prevValues.signatureRequired !== curValues.signatureRequired
                    }
                  >
                    {(form) => {
                      const signatureRequired = form.getFieldValue('signatureRequired');
                      if (signatureRequired) {
                        return (
                          <Form.Item name="adminSignatureId" label={t('CONTRACTS.FORM.SIGNATORY')}>
                            <Select
                              allowClear
                              getPopupContainer={(trigger) => trigger}
                              showSearch
                              loading={loadingSignatures}
                              placeholder={t('CONTRACTS.FORM.SIGNATORY_PLACEHOLDER')}
                              optionFilterProp="children"
                              filterOption={(input, option) =>
                                option!.children.join().toLowerCase().indexOf(input.toLowerCase()) >= 0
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
                        );
                      }
                    }}
                  </Form.Item>
                  <Form.Item label={t('GLOBAL.MESSAGE')} name="message">
                    <TextArea
                      rows={4}
                      placeholder={t('DOCUMENTS.DOCUMENTS.DOCUMENT.FORM.MESSAGE_PLACEHOLDER')}
                      disabled={locked}
                    />
                  </Form.Item>
                </div>
              </Col>
              <Col span={windowSize.innerWidth > 900 ? 12 : 24}>
                {activeDocument?.type === 'zoned' && activeDocument.templateId && activeDocument.canResyncZones && (
                  <Alert
                    type="info"
                    showIcon
                    style={{ marginBottom: 12 }}
                    message={t('documents.zones.resync-banner-title', 'Zones du modèle mises à jour ?')}
                    description={t(
                      'documents.zones.resync-banner-description',
                      "Ce document utilise une copie des zones prise à sa création. Si vous avez repositionné les champs sur le modèle depuis, resynchronisez pour appliquer la nouvelle disposition.",
                    )}
                    action={
                      <Button size="small" loading={resyncing} onClick={onResyncZones}>
                        {t('documents.zones.resync-button', 'Resynchroniser les zones')}
                      </Button>
                    }
                  />
                )}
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
                  ) : !file &&
                    !fileName &&
                    activeDocumentTemplate?.type === 'zoned' &&
                    (activeDocumentTemplate.images?.length ?? 0) > 0 ? (
                    // a zoned template is selected: show the template zones that
                    // will be stamped on the generated document
                    <ZonedTemplatePreview
                      images={activeDocumentTemplate.images}
                      zones={activeDocumentTemplate.zones || []}
                      variables={documentVariables}
                    />
                  ) : isZonedUpload && previewDocumentFileId && uploadedFileImages.length > 0 ? (
                    // new / duplicated zoned document: zones overlaid on the
                    // blank source pages; created on Save
                    <ZonedTemplatePreview
                      images={uploadedFileImages}
                      zones={zones}
                      variables={documentVariables}
                      actions={
                        <Button className="zone-editor-btn" onClick={() => setPlacingZones(true)}>
                          {zones.length > 0
                            ? t('documents.zones.edit-zones', 'Modifier les zones')
                            : t('documents.zones.editor-title')}
                        </Button>
                      }
                    />
                  ) : !file &&
                    activeDocument?.type === 'zoned' &&
                    !activeDocument.sentAt &&
                    uploadedFileImages.length > 0 &&
                    !(showFilledPreview && previewPdf) ? (
                    // existing unsent zoned document: editable zones overlay
                    <ZonedTemplatePreview
                      images={uploadedFileImages}
                      zones={activeDocument.zones || []}
                      variables={documentVariables}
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
                            onClick={() => history.push(`/app/documents/documents/${documentId}/zones`)}
                          >
                            {t('documents.zones.editor-title')}
                          </Button>
                        </>
                      }
                    />
                  ) : (
                    <>
                      {previewPdf && !isZonedUpload && (activeDocument || activeDocumentTemplate) ? (
                        <>
                          {activeDocument?.type === 'zoned' && !activeDocument.sentAt && uploadedFileImages.length > 0 && (
                            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 8 }}>
                              <Button className="zone-editor-btn" onClick={() => setShowFilledPreview(false)}>
                                {t('documents.zones.show-zones', 'Voir les zones')}
                              </Button>
                            </div>
                          )}
                          <iframe key={previewPdf} src={previewPdf} width="100%" height="800px" />
                        </>
                      ) : file ||
                        fileName ||
                        activeDocumentTemplate ||
                        activeDocument?.type === 'zoned' ||
                        isZonedUpload ? (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 60 }}>
                          <Spin spinning />
                          <span>{t('DOCUMENTS.PREVIEWS.LOADING')}</span>
                        </div>
                      ) : (
                        <div className="preview-empty">{t('documents.zones.upload-prompt')}</div>
                      )}
                    </>
                  )}
                </div>
              </Col>
            </Row>
          </Form>
        </Spin>
      </TableViewStyled>
    </>
  );
};

const DocumentStyled = styled(Document)`
  background: ${colors.blueExtraLight};
  border-radius: 3px;

  .upload-file-container {
    display: flex;
    justify-content: space-between;
    align-items: center;

    .left {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex: 1;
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

      .ant-upload-select {
        width: 100%;

        .browse-btn {
          display: flex;
          justify-content: space-between;
          padding: 9px;
          width: 100%;
        }
      }
    }
  }

  .ant-row {
    margin-bottom: 20px;
  }

  .contract-container {
    padding: 0 25px 25px;
  }

  /* Form.Item itself is an .ant-row in antd4: only zero-out the spacing
     of our own field-pair rows, not every label+field block. */
  .card-shadow .ant-row:not(.ant-form-item) {
    margin-bottom: 0;
  }

  .tox-tinymce {
    margin-bottom: 40px;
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
    border-radius: 6px;
    padding: 24px;
    text-align: center;
  }

  .zone-editor-fullwidth {
    margin-bottom: 40px;

    .zone-editor-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 10px 0;
    }

    .zone-editor-title {
      font-weight: 600;
      color: #29313f;
    }
  }

  .zone-editor-btn {
    background: ${colors.blue};
    border-color: ${colors.blue};
    color: #fff;

    &:hover,
    &:focus {
      background: #3d4859;
      border-color: #3d4859;
      color: #fff;
    }
  }

  .card-shadow {
    padding: 20px !important;
    justify-content: flex-start;
    /* hug the top of the column whatever the preview height is */
    min-height: 0;
    height: auto;
    margin-bottom: 20px;
  }
`;

export default DocumentStyled;

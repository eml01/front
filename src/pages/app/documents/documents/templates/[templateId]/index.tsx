import { AppEvents } from '@/events';
import { on } from '@/events/bus';
import ScrollToTop from '@/components/ScrollToTop';
import { useWindowSize } from '@/hooks/use-window-size';
import TableView from '@/layouts/TableView';
import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import {
  appendToFilename,
  getHtmlWithCodes,
  getHtmlWithVariables,
  handleError,
  TINYMCE_CONTENT_STYLE,
  TINYMCE_PLUGINS,
  TINYMCE_TOOLBAR,
  variablesObjectToArray,
} from '@/utils';
import { Editor } from '@tinymce/tinymce-react';
import { Button, Checkbox, Col, Form, Input, message, Row, Select, Spin, Upload } from 'antd';
import { useForm } from 'antd/es/form/Form';
import { RcFile } from 'antd/es/upload/interface';
import moment from 'moment';
import React, { useContext, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useParams } from 'react-router-dom';
import styled from 'styled-components';
import { uploadFileToSignedUrl } from '../../../api';
import { useSignatures } from '../../../signatures/hooks/use-signatures';
import ZonedTemplateEditor from '@/pages/app/documents/components/zoned-editor/zoned-template-editor';
import ZonedTemplatePreview from '@/pages/app/documents/components/zoned-editor/zoned-template-preview';
import { V4DocumentZone } from '@/pages/app/documents/types/zones.types';
import { V4DocumentVariables } from '../../../types/index.types';
import { useDocumentVariables } from '../../hooks/use-document-variables';
import { getUploadedFilePreviews } from '../../api';
import { createDocumentTemplate, editDocumentTemplate } from '../api';
import { useDocumentTemplate } from '../hooks/use-document-template';
import { V4ManageDocumentTemplatePayload } from '../types/document-templates.types';
import Header from './header';

const { Option } = Select;

interface Props {
  className?: string;
}

const DocumentTemplate: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const history = useHistory();
  const { windowSize } = useWindowSize();
  const { templateId } = useParams<any>();
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);

  const { documentTemplate: activeDocumentTemplate, loading: loadingDocumentTemplate } = useDocumentTemplate(
    templateId,
  );
  const { signatures, loading: loadingSignatures } = useSignatures();
  const { documentVariables } = useDocumentVariables();

  const [form] = useForm();
  const [htmlContent, setHtmlContent] = useState<string>('');

  const [loading, setLoading] = useState<boolean>(false);
  const [file, setFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const editorRef = useRef<any>(null);
  const placeholdersRef = useRef<V4DocumentVariables | null>(null);
  const previewRef = useRef<any>(null);

  const [uploadedFileData, setUploadedFileData] = useState<{
    documentFiles: string[];
  } | null>(null);
  const [previewPdf, setPreviewPdf] = useState<string | null>(null);
  // default is the zoned upload flow; the html/text editor is opt-in
  const [htmlMode, setHtmlMode] = useState<boolean>(false);
  const [uploadedFileImages, setUploadedFileImages] = useState<string[]>([]);
  const [placingZones, setPlacingZones] = useState<boolean>(false);
  const [zones, setZones] = useState<V4DocumentZone[]>([]);

  const newTemplate = templateId == 'new';

  // the html/text editor only shows in html mode (or for an html template)
  const htmlEditorVisible = !file && !fileName && (htmlMode || activeDocumentTemplate?.type === 'html');

  // a freshly uploaded template carries its own zones, placed inline on
  // the blank source pages before the template is created
  const isZonedUpload = !htmlMode && newTemplate && !!file;

  const previewDocumentFileId = isZonedUpload ? uploadedFileData?.documentFiles?.[0] : undefined;

  useEffect(() => {
    if (!previewDocumentFileId) return;
    return on({
      [AppEvents.User['document_file_preview_generated']]: () => {
        getUploadedFilePreviews(previewDocumentFileId).then((data) => {
          if (data.images?.length) setUploadedFileImages(data.images);
        });
      },
    });
  }, [previewDocumentFileId]);

  useEffect(() => {
    if (!file) return;
    const upload = async () => {
      const data = await uploadFileToSignedUrl(
        [{ filename: appendToFilename(file.name, `${activeDepartmentId}_${moment().unix()}`), filetype: file.type }],
        [file],
        true,
        'general',
        // zoned template: generate the blank page images used by the
        // zone editor / overlay
        !htmlMode,
      );
      setUploadedFileData(data);
    };
    upload();
  }, [file]);

  // Add variables to the editor "variabled" selector
  useEffect(() => {
    if (documentVariables) {
      placeholdersRef.current = documentVariables;
    }
  }, [documentVariables]);

  useEffect(() => {
    if (!activeDocumentTemplate) return;

    form.setFieldsValue({
      ...activeDocumentTemplate,
    });

    if (activeDocumentTemplate.fileName && activeDocumentTemplate.type == 'upload') {
      setFileName(activeDocumentTemplate.fileName);
    }

    if (activeDocumentTemplate.type == 'html' && activeDocumentTemplate.html) {
      setHtmlContent(getHtmlWithCodes(activeDocumentTemplate.html, documentVariables));
    }

    if (activeDocumentTemplate.file) {
      setPreviewPdf(activeDocumentTemplate.file);
    }
  }, [location.pathname, activeDocumentTemplate, documentVariables]);

  const onFinish = async (values: any) => {
    setLoading(true);

    let payload: V4ManageDocumentTemplatePayload;

    // zoned mode (the default) without an uploaded file yet: there is no html editor to read the content from
    if (!htmlEditorVisible && !uploadedFileData && !activeDocumentTemplate?.documentFileId) {
      message.error(t('documents.zones.file-required'));
      setLoading(false);
      return;
    }

    if (file && uploadedFileData) {
      // an uploaded template carries its own zones (placed inline before
      // save, or in the zone editor afterwards)
      payload = {
        name: values.name,
        type: 'zoned',
        fields: values.fields,
        file: uploadedFileData.documentFiles[0],
        zones,
      };
    } else if (activeDocumentTemplate?.documentFileId) {
      payload =
        activeDocumentTemplate.type === 'zoned'
          ? {
              name: values.name,
              type: 'zoned',
              fields: values.fields,
              file: activeDocumentTemplate.documentFileId,
              zones: activeDocumentTemplate.zones || [],
            }
          : {
              name: values.name,
              type: 'upload',
              fields: values.fields,
              file: activeDocumentTemplate.documentFileId,
            };
    } else {
      payload = {
        name: values.name,
        type: 'html',
        fields: values.fields,
        html: getHtmlWithVariables(editorRef.current.getContent()),
      };
    }

    try {
      const documentTemplate = newTemplate
        ? await createDocumentTemplate(payload)
        : await editDocumentTemplate(templateId, payload);

      message.success(
        t(
          newTemplate
            ? 'documents.documents.templates.document-template-created'
            : 'documents.documents.templates.document-template-edited',
          { name: documentTemplate.name },
        ),
      );

      // a freshly uploaded zoned template has no zones yet: go place them
      if (payload.type === 'zoned' && (payload.zones?.length ?? 0) === 0) {
        history.push(`/app/documents/documents/templates/${documentTemplate.id}/zones`);
        return;
      }

      history.push('/app/documents/documents/templates');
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
  };

  return (
    <div className={className}>
      <TableView>
        {!placingZones && <Header form={form} loading={loading} />}
        <ScrollToTop />
        <Spin spinning={loading || loadingDocumentTemplate}>
          <Form
            layout="vertical"
            size="large"
            form={form}
            onFinish={onFinish}
            scrollToFirstError={true}
            className="template-container"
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
                  onZonesChange={setZones}
                />
              </div>
            )}
            <Row gutter={[20, 30]} style={placingZones ? { display: 'none' } : undefined}>
              <Col span={windowSize.innerWidth > 900 ? 12 : 24}>
                <div className="card-shadow">
                  <Form.Item
                    name="name"
                    label={t('documents.documents.templates.template-name')}
                    rules={[{ required: true }]}
                  >
                    <Input />
                  </Form.Item>
                  <Form.Item
                    label={t('documents.documents.upload-document', 'Charger un document (pdf, word, xls, ...)')}
                  >
                    <div className="upload-file-container">
                      <div className="left">
                        <Upload
                          beforeUpload={beforeUpload}
                          accept=".pdf,.doc,.docx,.rtf,.odt,.txt,.xls,.xlsx,.ods,.csv,.ppt,.pptx,.odp,.png,.jpg,.jpeg,.gif"
                          maxCount={1}
                          showUploadList={false}
                          className="browse-btn-container"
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
                  <Form.Item>
                    <Checkbox
                      checked={htmlMode}
                      disabled={!!file || !!fileName}
                      onChange={(event) => setHtmlMode(event.target.checked)}
                    >
                      {t('documents.zones.use-html-checkbox', 'Modèle texte (HTML)')}
                    </Checkbox>
                  </Form.Item>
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
                  ) : !newTemplate &&
                    activeDocumentTemplate?.type === 'zoned' &&
                    (activeDocumentTemplate.images?.length ?? 0) > 0 ? (
                    // zoned template: its zones overlaid, editable in the zone editor
                    <ZonedTemplatePreview
                      images={activeDocumentTemplate.images}
                      zones={activeDocumentTemplate.zones || []}
                      variables={documentVariables}
                      actions={
                        <Button
                          className="zone-editor-btn"
                          onClick={() => history.push(`/app/documents/documents/templates/${templateId}/zones`)}
                        >
                          {t('documents.zones.editor-title')}
                        </Button>
                      }
                    />
                  ) : isZonedUpload && previewDocumentFileId && uploadedFileImages.length > 0 ? (
                    // new uploaded template: zones overlaid on the blank
                    // source pages, placed inline before the template exists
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
                  ) : (
                    <>
                      {/* existing non-html template: entry point to place zones */}
                      {!newTemplate && activeDocumentTemplate && activeDocumentTemplate.type !== 'html' && (
                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 8 }}>
                          <Button
                            className="zone-editor-btn"
                            onClick={() => history.push(`/app/documents/documents/templates/${templateId}/zones`)}
                          >
                            {t('documents.zones.editor-title')}
                          </Button>
                        </div>
                      )}
                      {previewPdf && !isZonedUpload && activeDocumentTemplate ? (
                        <iframe src={previewPdf} width="100%" height="800px" />
                      ) : file || fileName || isZonedUpload || activeDocumentTemplate ? (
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
      </TableView>
    </div>
  );
};

export default styled(DocumentTemplate)`
  background: ${colors.blueExtraLight};
  border-radius: 3px;

  label {
    width: 100%;
  }

  .slider-arrow {
    margin: 0px 10px;
  }

  .ant-row {
    margin-bottom: 20px;
  }
  .template-container {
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
      .icon-plus {
        transform: rotate(45deg);
        padding: 0 15px;
        cursor: pointer;
      }
      .icon-arrows-cw {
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
          padding: 10px;
          width: 100%;
        }
      }
    }
  }
`;

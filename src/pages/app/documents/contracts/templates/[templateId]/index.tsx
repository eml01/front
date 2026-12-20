import { usePusher } from '@/components/PusherProvider';
import ScrollToTop from '@/components/ScrollToTop';
import AuthContext from '@/context';
import { AppEvents } from '@/events';
import { on } from '@/events/bus';
import { useWindowSize } from '@/hooks/use-window-size';
import TableView from '@/layouts/TableView';
import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import {
  appendToFilename,
  getHtmlWithCodes,
  getHtmlWithVariables,
  handleError,
  REGIME_TYPES,
  TINYMCE_CONTENT_STYLE,
  TINYMCE_PLUGINS,
  TINYMCE_TOOLBAR,
  variablesObjectToArray,
} from '@/utils';
import { useQueryClient } from '@tanstack/react-query';
import { Editor } from '@tinymce/tinymce-react';
import { Button, Checkbox, Col, Form, Input, InputNumber, message, Row, Select, Spin, Upload } from 'antd';
import { useForm } from 'antd/es/form/Form';
import { RcFile } from 'antd/es/upload/interface';
import moment from 'moment';
import React, { useContext, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useParams } from 'react-router-dom';
import styled from 'styled-components';
import { uploadFileToSignedUrl } from '../../../api';
import ZonedTemplatePreview from '../../../components/zoned-editor/zoned-template-preview';
import ModalVariablesUsage from '../../../components/modal-variables-usage';
import { useSignatures } from '../../../signatures/hooks/use-signatures';
import { V4DocumentVariables } from '../../../types/index.types';
import { useContractVariables } from '../../hooks/use-contract-variables';
import { createContractTemplate, editContractTemplate } from '../api';
import { useContractTemplate } from '../hooks/use-contract-template';
import { V4ManageContractTemplatePayload } from '../types/contract-templates.types';
import Header from './header';

const { Option } = Select;

interface Props {
  className?: string;
}

const ContractTemplate: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const history = useHistory();
  const queryClient = useQueryClient();
  const { windowSize } = useWindowSize();
  const { templateId } = useParams<any>();
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);
  const {
    state: { userDetails },
  } = useContext(AuthContext);

  const { contractTemplate: activeContractTemplate, loading: loadingContractTemplate } = useContractTemplate(
    templateId,
  );

  const { signatures, loading: loadingSignatures } = useSignatures();
  const { contractVariables } = useContractVariables();

  const [form] = useForm();
  const [modalVariablesUsageVisible, setModalVariablesUsageVisible] = useState(false);
  const [htmlContent, setHtmlContent] = useState<string>('');

  const [loading, setLoading] = useState<boolean>(false);
  const [file, setFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  // New templates default to the upload + zone-editor flow; the
  // checkbox below switches to the legacy text/html template instead.
  const [zonedEditor, setZonedEditor] = useState<boolean>(templateId == 'new');
  const editorRef = useRef<any>(null);
  const placeholdersRef = useRef<V4DocumentVariables | null>(null);
  const previewRef = useRef<any>(null);
  const pusher = usePusher();

  const [uploadedFileData, setUploadedFileData] = useState<{
    documentFiles: string[];
  } | null>(null);
  const [previewPdf, setPreviewPdf] = useState<string | null>(null);

  const newTemplate = templateId == 'new';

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
          zonedEditor,
        );
        setUploadedFileData(data);
      } catch (error) {
        setPreviewPdf(null);
        setFile(null);
        handleError(error);
      }
    };
    upload();
  }, [file, zonedEditor]);

  // Add variables to the editor "variabled" selector
  useEffect(() => {
    if (contractVariables) {
      placeholdersRef.current = contractVariables;
    }
  }, [contractVariables]);

  useEffect(() => {
    if (!activeContractTemplate) return;

    form.setFieldsValue({
      ...activeContractTemplate,
    });

    if (activeContractTemplate.type == 'upload' && activeContractTemplate.fileName) {
      setFileName(activeContractTemplate.fileName);
    }

    // editing a zoned template keeps it zoned: base params are editable here,
    // the zones themselves are edited in the visual editor
    if (activeContractTemplate.type == 'zoned') {
      setZonedEditor(true);

      if (activeContractTemplate.fileName) {
        setFileName(activeContractTemplate.fileName);
      }
    } else {
      // existing html/upload templates must NOT be silently converted
      // to zoned on save (the state defaults to true for new templates)
      setZonedEditor(false);
    }

    if (activeContractTemplate.type == 'html' && activeContractTemplate.html) {
      setHtmlContent(getHtmlWithCodes(activeContractTemplate.html, contractVariables));
    }

    if (activeContractTemplate.file) {
      setPreviewPdf(activeContractTemplate.file);
    }
  }, [location.pathname, activeContractTemplate, contractVariables]);

  // Set default signatures (if any)
  useEffect(() => {
    const defaultSignature = signatures.find((signature) => signature.default);

    if (!defaultSignature) return;

    form.setFieldsValue({
      fields: {
        signatureId: defaultSignature.id,
      },
    });
  }, [signatures]);

  const onFinish = async (values: any) => {
    setLoading(true);

    let payload: V4ManageContractTemplatePayload;

    if (zonedEditor && !uploadedFileData && !activeContractTemplate?.documentFileId) {
      message.error(t('documents.zones.file-required'));
      setLoading(false);
      return;
    }

    if (zonedEditor && (uploadedFileData || activeContractTemplate?.documentFileId)) {
      payload = {
        name: values.name,
        type: 'zoned',
        fields: values.fields,
        file: uploadedFileData ? uploadedFileData.documentFiles[0] : activeContractTemplate!.documentFileId,
        zones: activeContractTemplate?.zones || [],
      };
    } else if (file && uploadedFileData) {
      payload = {
        name: values.name,
        type: 'upload',
        fields: values.fields,
        file: uploadedFileData.documentFiles[0],
        variables: [],
      };
    } else if (activeContractTemplate?.documentFileId) {
      payload = {
        name: values.name,
        type: 'upload',
        fields: values.fields,
        file: activeContractTemplate.documentFileId,
        variables: [],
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
      const contractTemplate = newTemplate
        ? await createContractTemplate(payload)
        : await editContractTemplate(templateId, payload);

      message.success(
        t(
          newTemplate
            ? 'documents.contracts.templates.contract-template-created'
            : 'documents.contracts.templates.contract-template-edited',
          { name: contractTemplate.name },
        ),
      );

      // Saving keeps the user on the template: a new zoned template
      // continues to the zone editor, any other creation lands on the
      // created template's edit page, and editing stays put (with the
      // freshly saved data refetched).
      if (newTemplate) {
        history.push(
          payload.type === 'zoned'
            ? `/app/documents/contracts/templates/${contractTemplate.id}/zones`
            : `/app/documents/contracts/templates/${contractTemplate.id}`,
        );
      } else {
        queryClient.invalidateQueries(['get-contract-template', activeDepartmentId, templateId]);
      }
    } catch (error) {
      handleError(error);
    } finally {
      setLoading(false);
    }
  };

  // Opens the visual zone editor. Only the template name is required at
  // this stage (a record must exist to render the editor background and
  // hold the zones); the contract-field validation like coût brut runs
  // on the final Sauvegarder.
  const onPlaceZones = async () => {
    if (!uploadedFileData && !activeContractTemplate?.documentFileId) {
      message.error(t('documents.zones.file-required'));
      return;
    }

    try {
      await form.validateFields(['name']);
    } catch {
      return;
    }

    const values = form.getFieldsValue();
    setLoading(true);

    try {
      const payload: V4ManageContractTemplatePayload = {
        name: values.name,
        type: 'zoned',
        fields: values.fields,
        file: uploadedFileData ? uploadedFileData.documentFiles[0] : activeContractTemplate!.documentFileId,
        zones: activeContractTemplate?.zones || [],
      };

      const contractTemplate = newTemplate
        ? await createContractTemplate(payload)
        : await editContractTemplate(templateId, payload);

      history.push(`/app/documents/contracts/templates/${contractTemplate.id}/zones`);
    } catch (error) {
      handleError(error);
    } finally {
      setLoading(false);
    }
  };

  const beforeUpload = (file: RcFile) => {
    // a new file replaces any previous upload: drop the old preview and
    // uploaded data so the loading state shows while the new one is fetched
    setFile(file);
    setPreviewPdf(null);
    setUploadedFileData(null);
    // LIST_IGNORE (not false): antd keeps no internal file, so re-selecting
    // replaces the document directly instead of staying stuck (maxCount=1)
    return Upload.LIST_IGNORE;
  };

  const onClearTemplate = () => {
    // also drop the uploaded data and the generated preview, otherwise
    // the removed document keeps showing in the preview pane
    setFile(null);
    setFileName(null);
    setUploadedFileData(null);
    setPreviewPdf(null);
  };

  const onVariablesUsage = () => {
    setModalVariablesUsageVisible(true);
  };

  return (
    <div className={className}>
      <ModalVariablesUsage
        visible={modalVariablesUsageVisible}
        setVisible={setModalVariablesUsageVisible}
        variables={contractVariables}
      />
      <TableView>
        <Header form={form} loading={loading} />
        <ScrollToTop />
        <Spin spinning={loading || loadingContractTemplate}>
          <Form
            layout="vertical"
            size="large"
            form={form}
            onFinish={onFinish}
            scrollToFirstError={true}
            className="template-container"
          >
            <React.Fragment>
              <Row gutter={[20, 30]}>
                <Col span={windowSize.innerWidth > 900 ? 12 : 24}>
                  <div className="card-shadow">
                    <Form.Item name="name" label={t('DOCUMENTS.TEMPLATES.FORM.NAME')} rules={[{ required: true }]}>
                      <Input />
                    </Form.Item>
                    <Form.Item
                      name={['fields', 'signatureId']}
                      label={t('CONTRACTS.FORM.SIGNATORY')}
                      rules={[{ required: true }]}
                    >
                      <Select
                        clearIcon
                        getPopupContainer={(trigger) => trigger}
                        showSearch
                        loading={loadingSignatures}
                        placeholder={t('CONTRACTS.FORM.SIGNATORY_PLACEHOLDER')}
                        optionFilterProp="children"
                        filterOption={(input, option) =>
                          option!.children!.join().toLowerCase().indexOf(input.toLowerCase()) >= 0
                        }
                      >
                        {signatures?.map((signature) => {
                          const { name, id, title } = signature;
                          return (
                            <Option key={`signatory_${id}`} value={`${id}`}>
                              {name} - {title}
                            </Option>
                          );
                        })}
                      </Select>
                    </Form.Item>
                    <Form.Item
                      label={newTemplate && !zonedEditor ? undefined : t('DOCUMENTS.CONTRACTS.UPLOAD_CONTRACT')}
                    >
                      <div className="upload-row">
                        {/* html mode on a new template has nothing to upload:
                            the browse field gives way to the variables link */}
                        {!(newTemplate && !zonedEditor) && (
                          <div className="upload-file-container">
                            <div className="left">
                              <Upload
                                beforeUpload={beforeUpload}
                                accept={
                                  zonedEditor
                                    ? '.pdf,.doc,.docx,.rtf,.odt,.txt,.xls,.xlsx,.ods,.csv,.ppt,.pptx,.odp,.png,.jpg,.jpeg,.gif'
                                    : '.docx'
                                }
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
                        )}
                        {newTemplate && (
                          <Checkbox
                            className="html-toggle"
                            checked={!zonedEditor}
                            onChange={(event) => setZonedEditor(!event.target.checked)}
                          >
                            {t('documents.zones.use-html-checkbox')}
                          </Checkbox>
                        )}
                        {!zonedEditor && (
                          <button type="button" className="variables-link" onClick={onVariablesUsage}>
                            {t('DOCUMENTS.VARIABLES.TITLE')}
                          </button>
                        )}
                      </div>
                      {newTemplate && zonedEditor && (
                        <div style={{ fontSize: 12, color: '#8c8c8c', marginTop: 4 }}>
                          {t('documents.zones.upload-then-place-hint')}
                        </div>
                      )}
                    </Form.Item>
                  </div>
                  <div className="card-shadow">
                    {/* 3 rows x 2 fields */}
                    <Row gutter={16}>
                      <Col span={windowSize.innerWidth > 900 ? 12 : 24}>
                        <Form.Item name={['fields', 'hoursWeek']} label={t('CONTRACTS.FORM.WEEK_HOURS')}>
                          <InputNumber
                            type="number"
                            min={0}
                            style={{ width: '100%' }}
                            step="any"
                            parser={(value) => {
                              return parseFloat(value?.replace(',', '.').replace(/[^\d\n,.]/, '') || '');
                            }}
                          />
                        </Form.Item>
                      </Col>
                      <Col span={windowSize.innerWidth > 900 ? 12 : 24}>
                        <Form.Item
                          name={['fields', 'salaryAmountGross']}
                          label={t('GLOBAL.GROSS_COST')}
                          rules={[{ required: true }]}
                        >
                          <InputNumber
                            type="number"
                            min={0}
                            style={{ width: '100%' }}
                            step="0.0001"
                            parser={(value) => {
                              return parseFloat(value?.replace(',', '.').replace(/[^\d\n,.]/, '') || '');
                            }}
                          />
                        </Form.Item>
                      </Col>
                    </Row>
                    <Row gutter={16}>
                      <Col span={windowSize.innerWidth > 900 ? 12 : 24}>
                        <Form.Item
                          name={['fields', 'salaryPeriod']}
                          label={t('CONTRACTS.FORM.SALARY_PERIOD')}
                          rules={[{ required: true }]}
                        >
                          <Select
                            allowClear
                            getPopupContainer={(trigger) => trigger}
                            placeholder={t('CONTRACTS.FORM.SALARY_PERIOD')}
                            optionFilterProp="children"
                          >
                            <Option value="hours">{t('GLOBAL.HOUR')}</Option>
                            <Option value="days">{t('GLOBAL.DAY')}</Option>
                            <Option value="weeks">{t('GLOBAL.WEEK')}</Option>
                            <Option value="months">{t('GLOBAL.MONTH')}</Option>
                          </Select>
                        </Form.Item>
                      </Col>
                      <Col span={windowSize.innerWidth > 900 ? 12 : 24}>
                        <Form.Item name={['fields', 'daysWeek']} label={t('CONTRACTS.FORM.WEEK_DAYS')}>
                          <InputNumber type="number" min={0} style={{ width: '100%' }} />
                        </Form.Item>
                      </Col>
                    </Row>
                    <Row gutter={16}>
                      <Col span={windowSize.innerWidth > 900 ? 12 : 24}>
                        <Form.Item name={['fields', 'daysOffYear']} label={t('CONTRACTS.FORM.DAYOFFS_NUMBER_BY_YEAR')}>
                          <InputNumber type="number" min={0} style={{ width: '100%' }} />
                        </Form.Item>
                      </Col>
                      <Col span={windowSize.innerWidth > 900 ? 12 : 24}>
                        <Form.Item name={['fields', 'maxHoursDay']} label={t('CONTRACTS.FORM.MAX_DAILY_HOURS')}>
                          <InputNumber type="number" min={0} style={{ width: '100%' }} />
                        </Form.Item>
                      </Col>
                    </Row>
                    <Row gutter={16}>
                      <Col span={windowSize.innerWidth > 900 ? 12 : 24}>
                        <Form.Item name={['fields', 'workingTimePlan']} label={t('GLOBAL.REGIME')}>
                          <Select
                            allowClear
                            getPopupContainer={(trigger) => trigger}
                            placeholder={t('GLOBAL.REGIME')}
                            optionFilterProp="children"
                          >
                            {REGIME_TYPES.map((type) => (
                              <Option key={`regime_${type}`} value={type}>
                                {t(`CONTRACTS.REGIME_TYPES.${type}`)}
                              </Option>
                            ))}
                          </Select>
                        </Form.Item>
                      </Col>
                    </Row>
                  </div>
                </Col>
                <Col span={windowSize.innerWidth > 900 ? 12 : 24}>
                  <div className="preview-pane">
                    {!zonedEditor && !file && !fileName ? (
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
                      activeContractTemplate?.type === 'zoned' &&
                      (activeContractTemplate.images?.length ?? 0) > 0 ? (
                      // Zoned template: render the page images with the
                      // zones overlaid instead of the flat PDF preview. The
                      // zone-editor entry point lives on the pager bar.
                      <ZonedTemplatePreview
                        images={activeContractTemplate.images}
                        zones={activeContractTemplate.zones || []}
                        variables={contractVariables}
                        actions={
                          !newTemplate ? (
                            <Button
                              className="zone-editor-btn"
                              onClick={() => history.push(`/app/documents/contracts/templates/${templateId}/zones`)}
                            >
                              {t('documents.zones.editor-title')}
                            </Button>
                          ) : null
                        }
                      />
                    ) : previewPdf ? (
                      // new zoned template: the uploaded doc with the
                      // 'Éditeur de zones' entry point on top, instead of
                      // a separate green create button
                      zonedEditor ? (
                        <div className="preview-with-toolbar">
                          <div className="preview-toolbar">
                            <Button className="zone-editor-btn" loading={loading} onClick={onPlaceZones}>
                              {t('documents.zones.editor-title')}
                            </Button>
                          </div>
                          <iframe src={previewPdf} width="100%" height="100%" style={{ border: 0, minHeight: 600 }} />
                        </div>
                      ) : (
                        <iframe src={previewPdf} width="100%" height="100%" style={{ border: 0, minHeight: 600 }} />
                      )
                    ) : file || fileName ? (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 60 }}>
                        <Spin spinning={!previewPdf} />
                        <span>{t('DOCUMENTS.PREVIEWS.LOADING')}</span>
                      </div>
                    ) : (
                      // new zoned template, nothing uploaded yet
                      <div className="preview-empty">{t('documents.zones.upload-prompt')}</div>
                    )}
                  </div>
                </Col>
              </Row>
            </React.Fragment>
          </Form>
        </Spin>
      </TableView>
    </div>
  );
};

export default styled(ContractTemplate)`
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
  /* field-pair grid rows inside the cards: Form.Item margins are
     enough. Form.Item itself IS an .ant-row in antd4, so exclude it
     or every label+field block loses its breathing room. */
  .card-shadow .ant-row:not(.ant-form-item) {
    margin-bottom: 0;
  }
  .template-container {
    padding: 0 25px 25px;
    .ant-col .card-shadow {
      padding: 20px;
      /* the global .card-shadow stretches to the column height and
         vertically centers its content - here the cards must hug the
         top of the column, whatever the preview height is */
      min-height: 0;
      height: auto;
      justify-content: flex-start;
    }
  }
  .tox-tinymce {
    margin-bottom: 40px;
  }
  .card-shadow {
    padding: 0;
    margin-bottom: 20px;
  }

  /* Right vertical half: the document preview sticks to the viewport
     and scrolls on its own, next to the stacked form cards. */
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

  .upload-row {
    display: flex;
    align-items: center;
    gap: 14px;
    min-height: 42px;

    /* the browse field takes every pixel the checkbox leaves */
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
`;

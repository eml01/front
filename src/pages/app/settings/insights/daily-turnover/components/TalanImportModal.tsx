import { useAppState } from '@/hooks/use-app-state';
import { client } from '@/ReactQueryProvider';
import { formatPrice, handleError } from '@/utils';
import { InboxOutlined } from '@ant-design/icons';
import { Alert, Input, Modal, notification, Radio, Select, Space, Spin, Tag, Upload } from 'antd';
import { RcFile } from 'antd/lib/upload';
import moment from 'moment';
import React, { FC, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  confirmTalanImport,
  TalanFileType,
  TalanImportPreview,
  TalanQuotaMode,
  TalanValueColumn,
  uploadTalanBudgetFile,
} from '../api';

type TalanImportModalProps = {
  isVisible: boolean;
  sectionId: string | null;
  fileType: TalanFileType;
  onVisibilityChange: (newVisibility: boolean) => void;
  /** Called with the `Y-m-d` start of the imported period once the rows are written. */
  onImported: (periodStart: string | null) => void;
};

/**
 * Two-step Talan import: upload the .xls, review the parsed preview (period,
 * days, values that will be replaced), then confirm. Nothing is written to the
 * turnover until the confirmation.
 *
 * Two exports go through here. The "Budget Prévisionnel" fills the forecast and
 * can additionally rewrite the staff quota. The "Rapport Synthétique Financier"
 * fills the real turnover, and asks which of its amount columns holds it: the
 * labels differ per customer and per language, so the columns are listed with
 * their period total and the first few days, and the choice stays explicit.
 */
const TalanImportModal: FC<TalanImportModalProps> = ({
  isVisible,
  sectionId,
  fileType,
  onVisibilityChange,
  onImported,
}) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const { activeDepartment } = useAppState();
  const [uploading, setUploading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [preview, setPreview] = useState<TalanImportPreview | null>(null);
  // Mandatory choice: no preselection, the user must explicitly pick what
  // happens to the staff quota before the import can be confirmed.
  const [quotaMode, setQuotaMode] = useState<TalanQuotaMode | null>(null);
  const [quotaTemplateName, setQuotaTemplateName] = useState('');
  const [valueColumn, setValueColumn] = useState<string | null>(null);

  const isRealTurnover = fileType === 'real_turnover';
  const quotaChoiceRequired = (preview?.meta.quotaWeekdays?.length ?? 0) > 0;
  const columns = preview?.meta.columns ?? [];
  const selectedColumn = columns.find((column) => column.label === valueColumn) ?? null;
  const suffix = isRealTurnover ? '_REAL' : '';

  const close = () => {
    setPreview(null);
    setQuotaMode(null);
    setQuotaTemplateName('');
    setValueColumn(null);
    onVisibilityChange(false);
  };

  /**
   * The V4 API is English-only; parse errors come with a stable `talanError`
   * code + params so we can render them in the user's language. Date params
   * arrive as `Y-m-d` and are reformatted for display. Falls back to the raw
   * English message for unknown codes.
   */
  const localizedTalanError = (error: any): string | null => {
    const talanError = error?.response?.talanError;
    if (!talanError?.code) {
      return null;
    }

    const params: Record<string, string> = {};
    Object.entries(talanError.params || {}).forEach(([key, value]) => {
      const asDate = moment(String(value), 'YYYY-MM-DD', true);
      params[key] = asDate.isValid() ? asDate.format('DD/MM/YYYY') : String(value);
    });

    return t(`SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.ERRORS.${String(talanError.code).toUpperCase()}`, {
      ...params,
      defaultValue: error?.response?.message,
    });
  };

  const notifyTalanError = (error: any) => {
    const message =
      localizedTalanError(error) || error?.response?.errors?.file?.[0] || error?.response?.errors?.sectionId?.[0];
    if (message) {
      notification.open({ message, type: 'error' });
      return;
    }
    handleError(error);
  };

  const onFileSelected = async (file: RcFile) => {
    try {
      setUploading(true);
      const uploaded = await uploadTalanBudgetFile(file, sectionId, fileType);
      setPreview(uploaded);
      setValueColumn(uploaded.meta.selectedColumn);
    } catch (error: any) {
      notifyTalanError(error);
    } finally {
      setUploading(false);
    }
  };

  const onConfirm = async () => {
    if (!preview) {
      return;
    }

    try {
      setConfirming(true);
      const result = await confirmTalanImport(
        preview.data.id,
        quotaMode ?? 'none',
        quotaTemplateName.trim() || undefined,
        valueColumn ?? undefined,
      );
      notification.open({
        message: t(`SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.IMPORTED${suffix}`, {
          created: result.data.rowsCreated,
          replaced: result.data.rowsReplaced,
        }),
        type: 'success',
      });
      if (result.meta?.quotaTemplate) {
        notification.open({
          message: result.meta.quotaTemplate.isDefault
            ? t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.QUOTA_UPDATED')
            : t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.QUOTA_CREATED', { name: result.meta.quotaTemplate.name }),
          type: 'success',
        });
      }
      // The imported period is often not the month on screen, and an
      // invalidation of a month nobody is looking at shows nothing. Move to the
      // month of the file first, then force the fetch: whichever of the two
      // actually applies, the figures on screen are the ones just written.
      onImported(preview.data.periodStart);
      await client.refetchQueries({ queryKey: ['get-daily-turnover'] });
      client.invalidateQueries({ queryKey: ['talan-imports'] });
      close();
    } catch (error: any) {
      if (error?.status === 409) {
        notification.open({
          message: t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.ERRORS.ALREADY_PROCESSED'),
          type: 'error',
        });
        close();
        return;
      }
      notifyTalanError(error);
    } finally {
      setConfirming(false);
    }
  };

  const columnOptionLabel = (column: TalanValueColumn) => (
    <span>
      {column.label} <span style={{ color: '#8c8c8c' }}>({formatPrice(column.total, activeDepartment)})</span>
      {column.label === preview?.meta.suggestedColumn && !preview?.meta.selectedColumn && (
        <Tag color="blue" style={{ marginLeft: 6 }}>
          {t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.COLUMN_SUGGESTED')}
        </Tag>
      )}
      {!column.importable && (
        <span style={{ color: '#ff4d4f', marginLeft: 6 }}>
          {t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.COLUMN_NOT_IMPORTABLE')}
        </span>
      )}
    </span>
  );

  const confirmDisabled =
    !preview || (quotaChoiceRequired && quotaMode === null) || (isRealTurnover && valueColumn === null);

  return (
    <Modal
      title={t(`SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.MODAL_TITLE${suffix}`)}
      visible={isVisible}
      destroyOnClose
      maskClosable={!confirming}
      onCancel={close}
      onOk={onConfirm}
      okText={t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.CONFIRM_BUTTON')}
      okButtonProps={{ disabled: confirmDisabled }}
      cancelButtonProps={{ danger: true }}
      confirmLoading={confirming}
    >
      {!preview ? (
        <Spin spinning={uploading}>
          <Upload.Dragger
            maxCount={1}
            multiple={false}
            showUploadList={false}
            accept=".xls,.xlsx,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            disabled={uploading}
            beforeUpload={(file: RcFile) => {
              onFileSelected(file);
              return false;
            }}
          >
            <p className="ant-upload-drag-icon">
              <InboxOutlined />
            </p>
            <p className="ant-upload-text">{t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.DRAGGER_TEXT')}</p>
            <p className="ant-upload-hint">{t(`SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.DRAGGER_HINT${suffix}`)}</p>
          </Upload.Dragger>
        </Spin>
      ) : (
        <>
          <p style={{ fontWeight: 'bold', marginBottom: 10 }}>
            {t(`SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.PREVIEW_PERIOD${suffix}`, {
              start: moment(preview.data.periodStart).format('DD/MM/YYYY'),
              end: moment(preview.data.periodEnd).format('DD/MM/YYYY'),
            })}
          </p>
          <ul style={{ paddingLeft: 20, marginBottom: 15 }}>
            <li>
              {t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.PREVIEW_FILE', { name: preview.data.originalFilename })}
            </li>
            {preview.data.storeName && (
              <li>
                {t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.PREVIEW_STORE', { name: preview.data.storeName })}
              </li>
            )}
            <li>{t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.PREVIEW_DAYS', { days: preview.data.rowsTotal })}</li>
            <li>
              {t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.PREVIEW_REPLACED', { replaced: preview.meta.replaceCount })}
            </li>
            {(preview.meta.commentCount ?? 0) > 0 && (
              <li>
                {t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.PREVIEW_COMMENTS', {
                  comments: preview.meta.commentCount,
                })}
              </li>
            )}
            {!isRealTurnover && (
              <li>
                {t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.PREVIEW_TOTAL', {
                  amount: formatPrice(preview.meta.totalAmount, activeDepartment),
                })}
              </li>
            )}
          </ul>
          <Alert type="info" showIcon message={t(`SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.VAT_NOTE${suffix}`)} />
          {isRealTurnover && (
            <div
              style={{
                marginTop: 15,
                padding: '12px 15px',
                backgroundColor: '#f6ffed',
                border: '1px solid #b7eb8f',
                borderRadius: 6,
              }}
            >
              <p style={{ fontWeight: 'bold', marginBottom: 8 }}>
                {t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.COLUMN_QUESTION')}{' '}
                <span style={{ color: '#ff4d4f' }}>*</span>
              </p>
              <Select
                style={{ width: '100%' }}
                value={valueColumn}
                onChange={(value: string) => setValueColumn(value)}
                placeholder={t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.COLUMN_PLACEHOLDER')}
                optionLabelProp="title"
              >
                {columns.map((column) => (
                  <Select.Option
                    key={column.label}
                    value={column.label}
                    title={column.label}
                    disabled={!column.importable}
                  >
                    {columnOptionLabel(column)}
                  </Select.Option>
                ))}
              </Select>
              {preview.meta.selectedColumn && (
                <p style={{ fontSize: 12, color: '#8c8c8c', margin: '6px 0 0' }}>
                  {t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.COLUMN_REMEMBERED')}
                </p>
              )}
              {selectedColumn && (
                <div style={{ marginTop: 12 }}>
                  <p style={{ fontWeight: 'bold', fontSize: 12, marginBottom: 4 }}>
                    {t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.COLUMN_SAMPLE_TITLE')}
                  </p>
                  {selectedColumn.sample.map((row) => (
                    <div key={row.date} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                      <span>{moment(row.date).format('DD/MM/YYYY')}</span>
                      <span>{formatPrice(row.amount, activeDepartment)}</span>
                    </div>
                  ))}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 12,
                      fontWeight: 'bold',
                      borderTop: '1px solid #d9f7be',
                      marginTop: 4,
                      paddingTop: 4,
                    }}
                  >
                    <span>
                      {t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.COLUMN_TOTAL', { days: selectedColumn.dayCount })}
                    </span>
                    <span>{formatPrice(selectedColumn.total, activeDepartment)}</span>
                  </div>
                </div>
              )}
            </div>
          )}
          {quotaChoiceRequired && (
            <div
              style={{
                marginTop: 15,
                padding: '12px 15px',
                backgroundColor: '#f6ffed',
                border: '1px solid #b7eb8f',
                borderRadius: 6,
              }}
            >
              <p style={{ fontWeight: 'bold', marginBottom: 8 }}>
                {t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.QUOTA_QUESTION')}{' '}
                <span style={{ color: '#ff4d4f' }}>*</span>
              </p>
              <Radio.Group
                value={quotaMode}
                onChange={(event) => setQuotaMode(event.target.value as TalanQuotaMode)}
              >
                <Space direction="vertical">
                  <Radio value="none">{t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.QUOTA_NONE')}</Radio>
                  <Radio value="update_default">
                    {t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.QUOTA_UPDATE_DEFAULT')}
                  </Radio>
                  <Radio value="create_new">{t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.QUOTA_CREATE_NEW')}</Radio>
                </Space>
              </Radio.Group>
              {quotaMode === 'create_new' && (
                <Input
                  style={{ marginTop: 8 }}
                  maxLength={255}
                  value={quotaTemplateName}
                  onChange={(event) => setQuotaTemplateName(event.target.value)}
                  placeholder={`Talan ${moment(preview.data.periodStart).format('DD/MM')} - ${moment(
                    preview.data.periodEnd,
                  ).format('DD/MM/YYYY')}`}
                />
              )}
            </div>
          )}
        </>
      )}
    </Modal>
  );
};

export default TalanImportModal;

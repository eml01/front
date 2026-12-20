import { FormField } from '@/pages/app/team/recruitment/types';
import { CONTENT_LANGUAGES } from '@/pages/app/team/recruitment/constants';
import {
  useAddFieldTranslation,
  useDeleteFieldTranslation,
  useFieldTranslations,
  useUpdateFieldTranslation,
} from '@/pages/app/team/recruitment/hooks/useFormFields';
import { apiErrorMessage } from '@/pages/app/team/recruitment/utils';
import { Alert, Button, Form, Input, Modal, Select, Spin, Tag, message } from 'antd';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import colors from '@/styles/colors';

type Props = {
  visible: boolean;
  field: FormField | null;
  onClose: () => void;
};

const FieldTranslationsModal: React.FC<Props> = ({ visible, field, onClose }) => {
  const { t } = useTranslation('recruitment');
  const { data: translations, isError } = useFieldTranslations(visible ? field?.id : undefined);
  const addTranslation = useAddFieldTranslation(field?.id ?? '');
  const updateTranslation = useUpdateFieldTranslation(field?.id ?? '');
  const deleteTranslation = useDeleteFieldTranslation(field?.id ?? '');

  const [languageId, setLanguageId] = useState<string>(CONTENT_LANGUAGES[0].id);
  const [label, setLabel] = useState('');
  const [placeholder, setPlaceholder] = useState('');
  const [helpText, setHelpText] = useState('');

  const current = useMemo(() => (translations ?? []).find((tr) => tr.languageId === languageId) ?? null, [
    translations,
    languageId,
  ]);

  useEffect(() => {
    setLabel(current?.label ?? '');
    setPlaceholder(current?.placeholder ?? '');
    setHelpText(current?.helpText ?? '');
  }, [current]);

  useEffect(() => {
    if (visible) setLanguageId(CONTENT_LANGUAGES[0].id);
  }, [visible, field]);

  const onError = (e: unknown) => message.error(apiErrorMessage(e, t('COMMON.LOAD_ERROR')));

  const save = () => {
    if (!label.trim()) {
      message.error(t('COMMON.REQUIRED_FIELDS'));
      return;
    }
    const payload = {
      languageId,
      label: label.trim(),
      placeholder: placeholder.trim() || null,
      helpText: helpText.trim() || null,
    };
    const onSuccess = () => message.success(t('COMMON.SAVED'));
    if (current) updateTranslation.mutate({ id: current.id, payload }, { onSuccess, onError });
    else addTranslation.mutate(payload, { onSuccess, onError });
  };

  const remove = () => {
    if (!current) return;
    deleteTranslation.mutate(current.id, {
      onSuccess: () => message.success(t('COMMON.DELETED')),
      onError,
    });
  };

  const translatedLangIds = new Set((translations ?? []).map((tr) => tr.languageId));

  return (
    <FieldTranslationsModalStyled
      visible={visible}
      title={t('SETTINGS.FORM_BUILDER.TRANSLATIONS')}
      footer={null}
      onCancel={onClose}
      destroyOnClose
    >
      {field && (
        <div className="modal-hint">{t('SETTINGS.FORM_BUILDER.TRANSLATIONS_HINT', { label: field.label })}</div>
      )}
      {isError && <Alert className="spaced-alert" type="error" showIcon message={t('COMMON.LOAD_ERROR')} />}
      <Spin spinning={addTranslation.isLoading || updateTranslation.isLoading || deleteTranslation.isLoading}>
        <Form layout="vertical">
          <Form.Item label={t('SETTINGS.FORM_BUILDER.LANGUAGE')}>
            <Select
              value={languageId}
              onChange={setLanguageId}
              options={CONTENT_LANGUAGES.map((l) => ({
                value: l.id,
                label: translatedLangIds.has(l.id) ? `${l.label} ✓` : l.label,
              }))}
            />
          </Form.Item>
          <Form.Item label={t('SETTINGS.FORM_BUILDER.FIELD_LABEL')} required>
            <Input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={255} />
          </Form.Item>
          <Form.Item label={t('SETTINGS.FORM_BUILDER.PLACEHOLDER')}>
            <Input value={placeholder} onChange={(e) => setPlaceholder(e.target.value)} maxLength={255} />
          </Form.Item>
          <Form.Item label={t('SETTINGS.FORM_BUILDER.HELP_TEXT')}>
            <Input.TextArea rows={2} value={helpText} onChange={(e) => setHelpText(e.target.value)} maxLength={1000} />
          </Form.Item>
          <div className="modal-footer">
            {current ? (
              <Button danger onClick={remove}>
                {t('COMMON.DELETE')}
              </Button>
            ) : (
              <Tag>{t('SETTINGS.FORM_BUILDER.NO_TRANSLATION')}</Tag>
            )}
            <Button type="primary" onClick={save}>
              {t('COMMON.SAVE')}
            </Button>
          </div>
        </Form>
      </Spin>
    </FieldTranslationsModalStyled>
  );
};

const FieldTranslationsModalStyled = styled(Modal)`
  .modal-hint {
    color: ${colors.grey};
    margin-bottom: 12px;
  }

  .modal-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .spaced-alert {
    margin-bottom: 12px;
  }
`;

export default FieldTranslationsModal;

import Icon from '@/components/icon/Icon';
import { FormField, FormFieldType } from '@/pages/app/team/recruitment/types';
import { MutationCallbacks } from '@/pages/app/team/recruitment/types';
import { CONTENT_LANGUAGES } from '@/pages/app/team/recruitment/constants';
import { FormFieldWritePayload } from '@/pages/app/team/recruitment/types/formFields';
import {
  useAddSuggestion,
  useCreateFormField,
  useDeleteFormField,
  useFormFields,
  useReorderFormFields,
  useSetDefaultFieldVisible,
  useUpdateFormField,
} from '@/pages/app/team/recruitment/hooks/useFormFields';
import { EmptyState, HelpExample, HelpQuestion, HelpText, Panel } from '@/pages/app/team/recruitment/components';
import { Alert, Button, Popover, Spin, Table, message } from 'antd';
import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { arrayMove, SortableContainer, SortableElement } from 'react-sortable-hoc';
import styled from 'styled-components';
import colors from '@/styles/colors';
import { LangCode } from '@/pages/app/team/recruitment/types/formFields';
import { isVirtualDefault, keyOf } from '@/pages/app/team/recruitment/utils/formBuilder';
import { CLIENT_SUGGESTIONS } from './clientSuggestions';
import FieldTranslationsModal from './FieldTranslationsModal';
import FormFieldModal from './FormFieldModal';
import { useFormFieldColumns } from './hooks/use-form-field-columns';
import { recruitmentTable } from '@/pages/app/team/recruitment/styles/table';

const SortableRow = SortableElement((props: React.HTMLAttributes<HTMLTableRowElement>) => (
  <FieldRowStyled {...props} />
));
const SortableBody = SortableContainer((props: React.HTMLAttributes<HTMLTableSectionElement>) => <tbody {...props} />);

const FormBuilderPage: React.FC<{ className?: string }> = ({ className }) => {
  const { t, i18n } = useTranslation('recruitment');
  const EXAMPLE_QUESTIONS: { q: string; ty: string }[] = [
    { q: 'HELP_EX_Q1', ty: 'HELP_EX_T1' },
    { q: 'HELP_EX_Q2', ty: 'HELP_EX_T2' },
    { q: 'HELP_EX_Q3', ty: 'HELP_EX_T3' },
  ];
  const TYPE_LABEL_KEY: Partial<Record<FormFieldType, string>> = {
    text: 'TYPE_SHORT_TEXT',
    textarea: 'TYPE_LONG_TEXT',
    number: 'TYPE_NUMBER',
    date: 'TYPE_DATE',
    checkbox: 'TYPE_YES_NO',
    dropdown: 'TYPE_MULTIPLE_CHOICE',
    multiselect: 'TYPE_MULTIPLE_CHOICE',
  };
  const uiLang = (i18n.language.slice(0, 2) as LangCode) || 'en';
  const currentLangId = CONTENT_LANGUAGES.find((l) => l.code === uiLang)?.id;
  const labelOf = useCallback(
    (f: FormField) =>
      f.translations?.find((tr) => tr.languageId === currentLangId)?.label ||
      t(`SETTINGS.FORM_BUILDER.DEFAULTS.${f.name}`, f.label),
    [t, currentLangId],
  );

  const { data, isLoading, isError } = useFormFields();
  const createField = useCreateFormField();
  const updateField = useUpdateFormField();
  const deleteFieldMut = useDeleteFormField();
  const reorderFields = useReorderFormFields();
  const setDefaultVisible = useSetDefaultFieldVisible();

  const [fields, setFields] = useState<FormField[]>([]);
  useEffect(() => setFields(data ?? []), [data]);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<FormField | null>(null);
  const [translating, setTranslating] = useState<FormField | null>(null);

  const onError = useCallback(() => message.error(t('COMMON.SAVE_ERROR')), [t]);
  const onDeleteError = useCallback(() => message.error(t('COMMON.DELETE_ERROR')), [t]);

  const openCreate = () => {
    setEditing(null);
    setEditorOpen(true);
  };
  const openEdit = useCallback((field: FormField) => {
    setEditing(field);
    setEditorOpen(true);
  }, []);

  const submitField = (payload: FormFieldWritePayload, id: string | undefined, callbacks: MutationCallbacks) => {
    if (id) updateField.mutate({ id, payload }, callbacks);
    else createField.mutate(payload, callbacks);
  };

  const toggle = useCallback(
    (field: FormField, key: 'isRequired' | 'isVisible', value: boolean) => {
      if (isVirtualDefault(field)) {
        if (key === 'isVisible') setDefaultVisible.mutate({ key: field.name, isVisible: value }, { onError });
        return;
      }
      updateField.mutate({ id: field.id, payload: { [key]: value } }, { onError });
    },
    [updateField, setDefaultVisible, onError],
  );

  const deleteField = useCallback((f: FormField) => deleteFieldMut.mutate(f.id, { onError: onDeleteError }), [
    deleteFieldMut,
    onDeleteError,
  ]);

  const addSuggestion = useAddSuggestion();

  const suggestions = CLIENT_SUGGESTIONS.filter((s) => !fields.some((f) => f.name === s.name));

  const onSortEnd = ({ oldIndex, newIndex }: { oldIndex: number; newIndex: number }) => {
    if (oldIndex === newIndex) return;
    const previous = fields;
    const next = arrayMove(fields, oldIndex, newIndex);
    setFields(next);
    reorderFields.mutate(
      next.filter((f) => !isVirtualDefault(f)).map((f) => f.id),
      {
        onError: () => {
          setFields(previous);
          message.error(t('COMMON.REORDER_ERROR'));
        },
      },
    );
  };

  const columns = useFormFieldColumns({
    isVirtualDefault,
    labelOf,
    onToggle: toggle,
    onTranslate: setTranslating,
    onEdit: openEdit,
    onDelete: deleteField,
  });

  const DraggableContainer = (props: React.HTMLAttributes<HTMLTableSectionElement>) => (
    <SortableBody useDragHandle helperClass="recruitment-field-dragging" onSortEnd={onSortEnd} {...props} />
  );
  const DraggableRow = ({ ...restProps }: { 'data-row-key'?: string } & React.HTMLAttributes<HTMLTableRowElement>) => {
    const index = fields.findIndex((f) => keyOf(f) === restProps['data-row-key']);
    const field = fields[index];
    return <SortableRow index={index} disabled={!!field && isVirtualDefault(field)} {...restProps} />;
  };

  if (isError) return <Alert type="error" showIcon message={t('COMMON.LOAD_ERROR')} style={{ marginTop: 16 }} />;

  const helpContent = (
    <HelpPopoverContent>
      <HelpText>{t('SETTINGS.FORM_BUILDER.HELP_BODY')}</HelpText>
      <HelpExample caption={t('SETTINGS.FORM_BUILDER.HELP_EXAMPLE_INTRO')}>
        {EXAMPLE_QUESTIONS.map((e) => (
          <div className="question-row" key={e.q}>
            <span className="question-label">{t(`SETTINGS.FORM_BUILDER.${e.q}`)}</span>
            <span className="type-chip">{t(`SETTINGS.FORM_BUILDER.${e.ty}`)}</span>
          </div>
        ))}
      </HelpExample>
      <HelpQuestion question={t('SETTINGS.FORM_BUILDER.HELP_Q_WHERE')}>
        {t('SETTINGS.FORM_BUILDER.HELP_A_WHERE')}
      </HelpQuestion>
      <HelpQuestion question={t('SETTINGS.FORM_BUILDER.HELP_Q_WHY')}>
        {t('SETTINGS.FORM_BUILDER.HELP_A_WHY')}
      </HelpQuestion>
    </HelpPopoverContent>
  );

  const suggestContent = (
    <SuggestPopoverContent>
      <div className="suggest-header">
        <span className="suggest-icon">
          <Icon icon={['fas', 'lightbulb']} />
        </span>
        <div>
          <div className="suggest-title">{t('SETTINGS.FORM_BUILDER.SUGGEST.TITLE')}</div>
          <div className="suggest-subtitle">{t('SETTINGS.FORM_BUILDER.SUGGEST.SUBTITLE')}</div>
        </div>
      </div>
      {suggestions.map((s) => (
        <div className="question-row" key={s.name}>
          <span className="question-label">{s.labels[uiLang] ?? s.labels.en}</span>
          <span className="type-chip">
            {t(`SETTINGS.FORM_BUILDER.SUGGEST.${TYPE_LABEL_KEY[s.type] ?? 'TYPE_SHORT_TEXT'}`)}
          </span>
          <Button
            className="green-button"
            size="small"
            type="text"
            icon={<Icon icon={['fas', 'plus']} />}
            loading={createField.isLoading}
            onClick={() =>
              addSuggestion.mutate(
                { suggestion: s, order: fields.length },
                {
                  onSuccess: () => message.success(t('SETTINGS.FORM_BUILDER.SUGGEST.ADDED')),
                  onError: () => onError(),
                },
              )
            }
          >
            {t('SETTINGS.FORM_BUILDER.SUGGEST.ADD')}
          </Button>
        </div>
      ))}
    </SuggestPopoverContent>
  );

  return (
    <div className={className}>
      <div className="page-header">
        <Popover trigger="hover" placement="bottomLeft" content={helpContent}>
          <div className="form-info">
            <Icon icon={['far', 'pen-to-square']} color={colors.green} size={'sm'} className={'icon-wrapper'} />
            {t('SETTINGS.FORM_BUILDER.HELP_TITLE')}
          </div>
        </Popover>
        <div className="header-actions">
          {suggestions.length > 0 && (
            <Popover trigger="hover" placement="bottomRight" content={suggestContent}>
              <div className="suggest-trigger">
                <Icon icon={['fas', 'lightbulb']} color={colors.green} size={'sm'} className={'icon-wrapper'} />
                {t('SETTINGS.FORM_BUILDER.SUGGEST.TRIGGER')}
              </div>
            </Popover>
          )}
          <Button type="primary" icon={<Icon icon={['fas', 'plus']} />} onClick={openCreate}>
            {t('SETTINGS.FORM_BUILDER.ADD_FIELD')}
          </Button>
        </div>
      </div>

      <Panel padding="8px 20px 12px">
        {isLoading ? (
          <Spin className="centered-spin" />
        ) : fields.length === 0 ? (
          <EmptyState
            icon={['fas', 'align-left']}
            title={t('EMPTY.FIELDS.TITLE')}
            description={t('EMPTY.FIELDS.DESC')}
          />
        ) : (
          <Table<FormField>
            dataSource={fields}
            columns={columns}
            rowKey={keyOf}
            pagination={{ hideOnSinglePage: true }}
            components={{ body: { wrapper: DraggableContainer, row: DraggableRow } }}
          />
        )}
      </Panel>

      <FormFieldModal
        visible={editorOpen}
        field={editing}
        nextOrder={fields.length}
        submitting={createField.isLoading || updateField.isLoading}
        onSubmit={submitField}
        onClose={() => setEditorOpen(false)}
      />

      <FieldTranslationsModal visible={translating != null} field={translating} onClose={() => setTranslating(null)} />
    </div>
  );
};

const HelpPopoverContent = styled.div`
  width: 340px;

  .intro {
    color: ${colors.grey};
    line-height: 1.6;
    margin: 0 0 14px;
  }

  .example-box {
    border: 1px solid ${colors.greyLight};
    border-radius: 10px;
    padding: 12px 14px;
  }

  .example-caption {
    font-size: 11px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.4px;
    color: ${colors.grey};
    margin-bottom: 10px;
  }

  .question-row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 6px 0;
  }

  .question-label {
    flex: 1;
    color: ${colors.blue};
    font-size: 13px;
  }

  .type-chip {
    flex: 0 0 auto;
    padding: 2px 10px;
    border-radius: 12px;
    background: ${colors.blueExtraLight};
    color: ${colors.grey};
    font-size: 11px;
    font-weight: 700;
  }

  .question-block {
    margin-top: 14px;
  }

  .question-title {
    font-weight: 700;
    color: ${colors.blue};
    margin-bottom: 4px;
  }

  .question-text {
    color: ${colors.grey};
    line-height: 1.6;
    margin: 0;
  }
`;

const SuggestPopoverContent = styled.div`
  width: 440px;

  .suggest-header {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 8px;
  }

  .suggest-icon {
    flex: 0 0 auto;
    width: 40px;
    height: 40px;
    border-radius: 10px;
    background: ${colors.greenExtraLight};
    color: ${colors.green};
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 18px;
  }

  .suggest-title {
    font-weight: 700;
    color: ${colors.blue};
  }

  .suggest-subtitle {
    color: ${colors.grey};
    font-size: 12px;
  }

  .question-row {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 9px 0;
    border-top: 1px solid ${colors.greyLight};
  }

  .question-label {
    flex: 1;
    color: ${colors.blue};
    font-size: 13px;
  }

  .type-chip {
    flex: 0 0 auto;
    padding: 2px 10px;
    border-radius: 12px;
    background: ${colors.blueExtraLight};
    color: ${colors.grey};
    font-size: 11px;
    font-weight: 700;
  }

  .green-button {
    color: ${colors.green};
  }
`;

const FieldRowStyled = styled.tr`
  .drag-handle {
    cursor: grab;
    color: ${colors.grey};
  }

  .field-label {
    font-weight: 600;
  }

  .row-actions {
    display: flex;
    gap: 2px;
  }
`;

const FormBuilderPageStyled = styled(FormBuilderPage)`
  ${recruitmentTable}

  .page-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
  }

  .form-info {
    display: flex;
    align-items: center;
    background: white;
    padding: 5px 10px 5px 5px;
    border-radius: 7px;
    color: ${colors.green};
    font-weight: bold;
    cursor: default;

    .icon-wrapper {
      padding: 7px 5px;
      border-radius: 5px;
      margin-right: 7px;
      background: ${colors.greenExtraLight};
    }
  }

  .header-actions {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .suggest-trigger {
    display: flex;
    align-items: center;
    background: white;
    padding: 5px 10px 5px 5px;
    border-radius: 7px;
    color: ${colors.green};
    font-weight: bold;
    cursor: default;

    .icon-wrapper {
      padding: 7px 5px;
      border-radius: 5px;
      margin-right: 7px;
      background: ${colors.greenExtraLight};
    }
  }

  .centered-spin {
    display: block;
    margin: 24px auto;
  }
`;

export default FormBuilderPageStyled;

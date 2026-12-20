import React, { FC } from 'react';
import colors from '@/styles/colors';
import styled from 'styled-components';
import { useTranslation } from 'react-i18next';
import { getContrast, handleError } from '@/utils';
import { useAppState } from '@/hooks/use-app-state';
import { Button, Form, message, Select } from 'antd';
import { useCreateTag, useRefetchTags } from '@/pages/app/settings/schedule/tags/hooks';

type TagSelectProps = {
  createTagName: string;
  onCreateTagSuccess: (tagId: string) => void;
  onChangeCreateTagName: (value: string) => void;
  onToggleCreateTagModalVisibility: (visible: boolean) => void;
  className?: string;
};

const TagSelect: FC<TagSelectProps> = ({
  createTagName,
  onCreateTagSuccess,
  onChangeCreateTagName,
  onToggleCreateTagModalVisibility,
  className,
}) => {
  const refetch = useRefetchTags();
  const { t } = useTranslation();
  const { activeDepartment, tags: allTags, loadingTags } = useAppState();
  // Hide system-managed tags (slugSet === true). Outsource agencies are
  // exposed via the dedicated dropdown that writes shyfts_agencies, so
  // their backing tags are no longer relevant for the user-facing tag
  // picker.
  const tags = (allTags || []).filter((t) => !t.slugSet);

  const { createTag, isLoading } = useCreateTag(
    (tag) => {
      message.success(t('tags.success-create'));
      onChangeCreateTagName('');
      refetch(() => {
        onCreateTagSuccess(tag.id);
      });
    },
    (error) => handleError(error),
  );

  const handleTagCreate = (tagLabel: string) => {
    const colors = [
      '#E38F8D',
      '#E6A88A',
      '#E2BE89',
      '#DECF89',
      '#C8D08F',
      '#B3D392',
      '#9ACCAA',
      '#8EC9C3',
      '#8BC2DD',
      '#8FAFDE',
      '#98A1E0',
      '#AE98E1',
      '#C19ADE',
      '#D09DD5',
      '#DB96C1',
      '#DE96AB',
      '#C09C89',
      '#B29E8F',
      '#9AA7B2',
      '#AFA8A8',
    ];
    const existingTag = tags.find((tag) => tag.label.toLowerCase() === tagLabel.toLowerCase());

    if(existingTag) {
      onChangeCreateTagName('');
      onCreateTagSuccess(existingTag.id);
    } else {
      createTag({ label: tagLabel, color: colors[Math.floor(Math.random() * 20)] });
    }
  }

  const handleCreateTagModalOpen = () => {
    onToggleCreateTagModalVisibility(true);
  }

  if (!activeDepartment?.scheduleParams?.shift_tags_enabled) {
    return null;
  }

  return (
    <Form.Item name="tagIds" label={t('general.tags')} className={className}>
      <Select
        mode="multiple"
        maxTagCount={3}
        placeholder={t('tags.select-placeholder')}
        getPopupContainer={(trigger) => trigger}
        loading={loadingTags}
        disabled={loadingTags}
        searchValue={createTagName}
        onSearch={(v) => onChangeCreateTagName(v)}
        onInputKeyDown={(e) => {
          if (e.key === 'Enter' && e.currentTarget.value !== '') {
            e.stopPropagation();
            e.preventDefault();
            handleTagCreate(e.currentTarget.value);
          }
        }}
        filterOption={(value, option) => {
          return option?.label ? ((option.label as string) || '').toLowerCase().includes(value.toLowerCase()) : true;
        }}
        tagRender={({ value, onClose }) => {
          const tag = tags.find((t) => t.id === value);
          if (!tag) {
            return <span />;
          }

          return (
            <div
              className={'tag'}
              onMouseDown={(e) => e.stopPropagation()}
              style={{ backgroundColor: tag!.color, color: getContrast(tag!.color) }}
            >
              {tag!.label}
              <i className={'icon-cancel'} onClick={() => onClose()} />
            </div>
          );
        }}
      >
        <Select.Option disabled={true} value={null} className={'tag-create-option'}>
          <Button style={{ width: '100%' }} type={'text'} onClick={() => handleCreateTagModalOpen()}>
            {t('tags.create')} {createTagName ? `'${createTagName}'` : ''}
          </Button>
        </Select.Option>
        {tags.map((t) => (
          <Select.Option key={t.id} value={t.id} label={t.label} color={t.color}>
            <span className={'tag-option'} style={{ background: t.color }}>
              {t.label}
            </span>
          </Select.Option>
        ))}
      </Select>
    </Form.Item>
  );
};

const TagSelectStyled = styled(TagSelect)`
  .tag-option {
    display: block;
    padding: 2px 12px;
    width: fit-content;
    border-radius: 3px;
  }

  .tag-create-option {
    padding: 0 !important;

    button {
      font-size: 13px;
      font-weight: 600;
      text-align: start;
      padding: 7px 12px;
      color: ${colors.green};
    }
  }
`;

export default TagSelectStyled;

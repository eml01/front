import React, { FC, useEffect, useState } from 'react';
import styled from 'styled-components';
import TableView from '@/layouts/TableView';
import { Table } from 'antd';
import { useTranslation } from 'react-i18next';
import { useScheduleTagsTable } from './hooks';
import { Header, TagDrawer } from './components';
import { useAppState } from '@/hooks/use-app-state';
import { V4TagsResponse } from '@/pages/app/components/types';

type TagsProps = {
  className?: string;
};

const Tags: FC<TagsProps> = ({ className }) => {
  const { t } = useTranslation();
  const { tags, loadingTags} = useAppState();

  const [filter, setFilter] = useState('');
  const [filteredTags, setFilteredTags] = useState<V4TagsResponse[]>([]);
  const [selectedTag, setSelectedTag] = useState<V4TagsResponse | undefined | null>(null);
  const { columns } = useScheduleTagsTable((tag) => setSelectedTag(tag));

  useEffect(() => {
    if (tags) {
      setFilteredTags(tags?.filter((t) => t.label.toLowerCase().includes(filter.toLowerCase())));
    }
  }, [filter, tags]);

  return (
    <div className={className}>
      <h2>{t('tags.enable-tags.label')}</h2>
      <div className={'content-wrapper'}>
        <TableView>
          <Header onFilterChange={(v) => setFilter(v)} onCreateRequest={() => setSelectedTag(undefined)} />
          <Table
            rowKey="id"
            className={className}
            loading={loadingTags}
            dataSource={filteredTags}
            columns={columns}
            pagination={false}
          />
        </TableView>
      </div>
      <TagDrawer onClose={() => setSelectedTag(null)} tag={selectedTag} />
    </div>
  );
};

const TagsStyled = styled(Tags)`
  .content-wrapper {
    background: white;
    padding: 25px;
    border-radius: 10px;
    margin-top: 25px;
  }
`;

export default TagsStyled;

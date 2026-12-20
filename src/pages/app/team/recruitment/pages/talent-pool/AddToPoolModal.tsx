import { useCandidateSearch } from '@/pages/app/team/recruitment/hooks/useCandidates';
import { useDebouncedValue } from '@/pages/app/team/recruitment/hooks/useDebouncedValue';
import { FormSelect } from '@/pages/app/components/form';
import { Form, Input, Modal, message } from 'antd';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

type Props = {
  visible: boolean;
  submitting: boolean;
  onAdd: (candidateId: string, notes?: string) => void;
  onClose: () => void;
};

type PoolForm = {
  candidateId?: string;
  notes?: string;
};

const AddToPoolModal: React.FC<Props> = ({ visible, submitting, onAdd, onClose }) => {
  const { t } = useTranslation('recruitment');
  const [form] = Form.useForm<PoolForm>();
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!visible) return;
    setSearch('');
    form.setFieldsValue({ candidateId: undefined, notes: '' });
  }, [visible, form]);

  const debouncedSearch = useDebouncedValue(search);
  const { data: candidates, isFetching, isError } = useCandidateSearch(debouncedSearch, visible);

  useEffect(() => {
    if (isError) message.error(t('COMMON.LOAD_ERROR'));
  }, [isError, t]);

  const handleOk = () => {
    const { candidateId, notes } = form.getFieldsValue();
    if (!candidateId) {
      message.error(t('TALENT_POOL.SELECT_CANDIDATE'));
      return;
    }
    onAdd(candidateId, notes?.trim() || undefined);
  };

  return (
    <Modal
      visible={visible}
      title={t('TALENT_POOL.ADD')}
      onCancel={onClose}
      onOk={handleOk}
      confirmLoading={submitting}
      okText={t('COMMON.ADD')}
      cancelText={t('COMMON.CANCEL')}
      destroyOnClose
    >
      <Form form={form} layout="vertical">
        <FormSelect
          name="candidateId"
          label={t('TALENT_POOL.COL_CANDIDATE')}
          required
          placeholder={t('TALENT_POOL.SEARCH_PLACEHOLDER')}
          selectProps={{
            allowClear: false,
            loading: isFetching,
            filterOption: false,
            onSearch: setSearch,
            notFoundContent: null,
            options: (candidates ?? []).map((c) => ({
              value: c.id,
              label: `${c.firstName} ${c.lastName} · ${c.email}`,
            })),
          }}
        />
        <Form.Item name="notes" label={t('TALENT_POOL.COL_NOTES')}>
          <Input.TextArea rows={3} />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default AddToPoolModal;

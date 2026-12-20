import React, { FC, useState } from 'react';
import styled from 'styled-components';
import ChecklistDrawerItems from '@/pages/app/settings/schedule/checklists/components/ChecklistDrawerItems';
import { Button, Form, Modal, Select } from 'antd';
import { useWatch } from 'antd/es/form/Form';
import { useTranslation } from 'react-i18next';
import { useGetChecklists } from '@/pages/app/settings/schedule/checklists/hooks';

type ChecklistSelectProps = {
  className?: string;
};

const ChecklistSelect: FC<ChecklistSelectProps> = ({ className }) => {
  const { t } = useTranslation();
  const form = Form.useFormInstance();

  const { checklists } = useGetChecklists({ perPage: 100 });
  const checklistTemplateIdWatch = useWatch(['checklist', 'templateId'], form);

  const [modalVisible, setModalVisible] = useState(false);
  const [itemsSnapshot, setItemsSnapshot] = useState<any[]>([]);

  const openModal = () => {
    setItemsSnapshot(form.getFieldValue(['checklist', 'items']) ?? []);
    setModalVisible(true);
  };

  const onTemplateChange = (value?: string) => {
    if (value) {
      const template = checklists.data.find((c) => c.id === value);
      form.setFieldsValue({
        checklist: {
          items: template?.items,
        },
      });
      setItemsSnapshot(form.getFieldValue(['checklist', 'items']) ?? []);
      setModalVisible(true);
    }
  };

  const onOk = () => {
    setModalVisible(false);
  };

  const onCancel = () => {
    form.setFieldsValue({ checklist: { items: itemsSnapshot } });
    setModalVisible(false);
  };

  return (
    <div className={className}>
      {checklists?.data?.length > 0 && (
        <>
          <SelectRow>
            <Form.Item name={['checklist', 'templateId']} style={{ flex: 1, marginBottom: 0 }}>
              <Select
                allowClear
                placeholder={t('schedule.checklist.placeholder')}
                options={checklists?.data?.map((c) => ({ value: c.id, label: c.name }))}
                onChange={onTemplateChange}
              />
            </Form.Item>
            {checklistTemplateIdWatch && (
              <Button type="link" style={{ padding: '0 0 0 8px', whiteSpace: 'nowrap' }} onClick={openModal}>
                {t('GLOBAL.EDIT')}
              </Button>
            )}
          </SelectRow>
          <Modal
            visible={modalVisible}
            title={t('schedule.checklist.edit-items')}
            onOk={onOk}
            onCancel={onCancel}
            destroyOnClose={false}
            bodyStyle={{ overflow: 'auto', maxHeight: 'calc(80vh - 110px)', position: 'relative', zIndex: 0 }}
          >
            <ChecklistDrawerItems label={''} name={['checklist', 'items']} />
          </Modal>
        </>
      )}
    </div>
  );
};

const SelectRow = styled.div`
  display: flex;
  align-items: center;
  margin-bottom: 10px;
`;

const ChecklistSelectStyled = styled(ChecklistSelect)``;

export default ChecklistSelectStyled;

import { IDepartment } from '@/types/department.model';
import { ENTRIES_EXITS_COUNTRIES, EXIT_REASONS } from '@/types/hr/history.model';
import { isCountry } from '@/utils';
import { Button, Checkbox, DatePicker, Form, Input, message, Modal, Select } from 'antd';
import axios from 'axios';
import moment from 'moment';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
interface Props {
  visible: boolean;
  department?: IDepartment;
  userId: string;
  onClose: () => void;
}

const ModalDeleteUserConfirmation: React.FC<Props> = ({ visible, department, userId, onClose }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const [isSaving, setIsSaving] = useState(false);
  const [form] = Form.useForm();
  const history = useHistory();
  // Where the establishment keeps its entrées et sorties, archiving somebody is their departure:
  // the day, why, and a note, carried to the RUP and to the payroll file.
  const recordsExit = !!department && isCountry(department, ENTRIES_EXITS_COUNTRIES);

  useEffect(() => {
    form.resetFields();
  }, [userId]);

  const onFinish = async (values: any) => {
    setIsSaving(true);
    const { exit_date, ...rest } = values;
    axios
      .delete(`${process.env.REACT_APP_API_URL}/v3/users/${userId}`, {
        data: {
          ...rest,
          ...(recordsExit && exit_date ? { exit_date: exit_date.format('YYYY-MM-DD') } : {}),
        },
        params: {
          departmentId: department?.id,
        },
      })
      .then((response) => {
        message.success(t('USERS.MODAL_DELETE_USER.MESSAGE_SUCCESS'));
        onClose();
        history.push('/app/team/collaborators');
      })
      .catch((error) => {
        message.error(t('USERS.MODAL_DELETE_USER.MESSAGE_ERROR'));
      })
      // A refusal leaves the dialog usable, rather than spinning on a button nobody can press.
      .finally(() => setIsSaving(false));
  };

  return (
    <Modal
      forceRender={true}
      maskClosable={false}
      destroyOnClose={true}
      visible={visible}
      onCancel={onClose}
      className={'modal-danger'}
      title={t('GLOBAL.DELETION')}
      footer={[
        <Button key="back" onClick={onClose}>
          {t('GLOBAL.CANCEL')}
        </Button>,
        <Button key="submit" type="primary" loading={isSaving} onClick={() => form.submit()}>
          {t('GLOBAL.REMOVE')}
        </Button>,
      ]}
    >
      <Form layout="vertical" form={form} onFinish={onFinish} initialValues={{ exit_date: moment() }}>
        <p>{t('USERS.MODAL_DEACTIVATE_USER.CONTENT')}</p>
        {recordsExit && (
          <>
            <p style={{ color: '#6b7280', fontSize: 12 }}>{t('USERS.EXIT.HINT')}</p>
            <Form.Item name="exit_date" label={t('USERS.EXIT.DATE')} rules={[{ required: true }]}>
              <DatePicker format="L" style={{ width: '100%' }} getPopupContainer={(trigger) => trigger.parentElement!} />
            </Form.Item>
            <Form.Item name="exit_reason" label={t('USERS.EXIT.REASON')} rules={[{ required: true }]}>
              <Select
                placeholder={t('USERS.EXIT.REASON')}
                getPopupContainer={(trigger) => trigger.parentElement!}
                options={EXIT_REASONS.map((reason) => ({ value: reason, label: t(`USERS.EXIT.REASONS.${reason}`) }))}
              />
            </Form.Item>
            <Form.Item name="exit_note" label={t('USERS.EXIT.NOTE')}>
              <Input.TextArea rows={3} maxLength={1000} placeholder={t('USERS.EXIT.NOTE_PLACEHOLDER')} />
            </Form.Item>
          </>
        )}
        <>
          <Form.Item name="deleteShifts" valuePropName="checked" noStyle>
            <Checkbox>{t('USERS.MODAL_DELETE_USER.DELETE_SHIFTS')}</Checkbox>
          </Form.Item>
          <Form.Item shouldUpdate={(prevValues, curValues) => prevValues.deleteShifts !== curValues.deleteShifts}>
            {() => {
              if (form.getFieldValue('deleteShifts')) {
                return (
                  <Form.Item name="replaceShifts" valuePropName="checked" noStyle>
                    <Checkbox>{t('USERS.MODAL_DELETE_USER.REPLACE_SHIFTS')}</Checkbox>
                  </Form.Item>
                );
              }
            }}
          </Form.Item>
        </>
      </Form>
    </Modal>
  );
};

export default ModalDeleteUserConfirmation;

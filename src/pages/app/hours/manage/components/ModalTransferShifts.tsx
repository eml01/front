import React, { useState, useContext, useEffect, Dispatch } from 'react';
import styled from 'styled-components';
import { Modal, Form, Button, Select, message } from 'antd';
import AppContext from '@/pages/app/context';
import axios from 'axios';
import Colors from '@/styles/colors';
import { ActionType, updateShiftsAndContextWithShiftResponse } from '../redux/actions';
import { shallowEqual, useDispatch, useSelector } from 'react-redux';
import { InitialStateType } from '../redux/store';
import { useTranslation } from 'react-i18next';

interface Props {
  className?: string;
  visible: boolean;
  shiftsToTransfer?: {
    ids: string[];
    userRecordId: string;
  } | null;
  onClose: () => void;
}

const Option = Select.Option;

const ModalTransferShifts: React.FC<Props> = ({ className, visible, shiftsToTransfer, onClose }) => {
  const { picker, startDate, endDate } = useSelector(
    ({ picker, startDate, endDate }: InitialStateType) => ({
      picker,
      startDate,
      endDate,
    }),
    shallowEqual,
  );

  const hoursDispatch: Dispatch<ActionType> = useDispatch();

  const {
    state: { activeDepartmentId, activeSection, users, loadingUsers, activeDepartment, skills, userCategories },
  } = useContext(AppContext);
  const { t } = useTranslation(undefined, { useSuspense: true });
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [form] = Form.useForm();

  useEffect(() => {
    form.resetFields();
  }, [shiftsToTransfer]);

  const onFinish = async (values: any) => {
    setIsSaving(true);
    const { userRecordId } = values;
    axios
      .patch(
        `${process.env.REACT_APP_API_URL}/v3/shifts`,
        {
          shifts: shiftsToTransfer!.ids.map((id) => ({
            id,
            userRecordId,
          })),
        },
        {
          params: {
            picker,
            startDate: startDate.unix(),
            endDate: endDate.unix(),
            departmentId: activeDepartmentId,
            sectionId: activeSection,
          },
        },
      )
      .then((response) => {
        updateShiftsAndContextWithShiftResponse(hoursDispatch, response, {
          department: activeDepartment!,
          picker,
          startDate,
          endDate,
          activeSection,
          skills,
          userStatus: userCategories,
        });
        const totalErrors = response?.data?.message?.totalErrors || 0;
        if (totalErrors) {
          if (totalErrors > 1) {
            message.error(t('SHIFTS.MODAL_TRANSFER_SHIFTS.MESSAGE_TRANSFER_MANY_ERROR', { count: totalErrors }));
          } else {
            message.error(t('SHIFTS.MODAL_TRANSFER_SHIFTS.MESSAGE_TRANSFER_ONE_ERROR'));
          }
        }
        setIsSaving(false);
        onClose();
      })
      .catch((error) => {
        console.error(error);
        setIsSaving(false);
      });
  };

  if (shiftsToTransfer) {
    return (
      <Modal
        forceRender={true}
        maskClosable={false}
        destroyOnClose={true}
        visible={visible}
        onCancel={onClose}
        className={className}
        title={t('SHIFTS.MODAL_TRANSFER_SHIFTS.TITLE')}
        footer={[
          <Button key="back" onClick={onClose}>
            {t('GLOBAL.CANCEL')}
          </Button>,
          <Button key="submit" type="primary" loading={isSaving} onClick={() => form.submit()}>
            {t('GLOBAL.TRANSFER')}
          </Button>,
        ]}
      >
        <Form layout="vertical" form={form} onFinish={onFinish} labelCol={{ span: 2 }} wrapperCol={{ span: 24 }}>
          <p>{t('SHIFTS.MODAL_TRANSFER_SHIFTS.DESCRIPTION')}</p>
          <Form.Item name="userRecordId" style={{ marginBottom: 0 }}>
            <Select
              clearIcon
              getPopupContainer={(trigger) => trigger}
              showSearch
              placeholder={t('FORMS.USER_PLACEHOLDER')}
              optionFilterProp="children"
              loading={loadingUsers}
              disabled={loadingUsers}
              filterOption={(input, option) => option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
            >
              {users
                .filter((user) => user.recordId !== shiftsToTransfer.userRecordId)
                .map((user) => (
                  <Option key={`user_${user.recordId}`} value={`${user.recordId}`}>
                    {user.displayName}
                  </Option>
                ))}
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    );
  } else {
    return <Form form={form} style={{ display: 'none' }} />;
  }
};

export default styled(ModalTransferShifts)`
  .ant-modal-close-x {
    color: white;
    font-size: 20px;
    width: auto;
    height: auto;
    line-height: 72px;
    padding-right: 15px;
  }

  .ant-modal-header {
    padding: 25px;
    background-image: repeating-linear-gradient(
      -45deg,
      ${Colors.green},
      ${Colors.green} 15px,
      #0eb15d 15px,
      #0eb15d 30px
    );

    background-image: repeating-linear-gradient(-45deg, ${Colors.green} 0 15px, #0eb15d 15px 30px);

    .ant-modal-title {
      color: white;
      font-size: 24px;
      font-weight: 600;
      letter-spacing: 0.01em;
    }
  }

  .ant-modal-body {
    p {
      font-size: 14px;
      line-height: 22px;
    }
  }

  .ant-modal-footer {
    button {
      font-size: 15px;
      padding: 3px 10px;

      &.ant-btn:not(.ant-btn-primary) {
        background: #e2e6ef;
        border-color: #e2e6ef;
        color: #273140;
      }
      &.ant-btn-primary {
        background: ${Colors.green};
        border-color: ${Colors.green};
      }
    }
  }
`;

import { useWindowSize } from '@/hooks/use-window-size';
import AppContext from '@/pages/app/context';
import { IUserBonus } from '@/types/bonuses/bonus.model';
import { IHrHistory } from '@/types/hr/history.model';
import { IUser } from '@/types/user.model';
import { convertUtcToTimezoneDateAndTime, handleError } from '@/utils';
import { Button, DatePicker, Drawer, Form, InputNumber, message, Select } from 'antd';
import axios from 'axios';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

interface Props {
  className?: string;
  visible: boolean;
  activeUserBonus: IUserBonus | null;
  hrHistory?: IHrHistory[];
  user?: IUser;
  recordId?: string | null;
  onClose: () => void;
  onSuccess?: () => void;
}

const DrawerBonus: React.FC<Props> = ({
  className,
  visible,
  activeUserBonus,
  hrHistory,
  user,
  recordId,
  onClose,
  onSuccess,
}) => {
  const { t } = useTranslation();
  const { drawerWidth } = useWindowSize();
  const [form] = Form.useForm();
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const {
    state: { activeDepartment, loadingBonusTemplates, bonusTemplates },
  } = useContext(AppContext);

  useEffect(() => {
    if (!activeUserBonus) {
      form.resetFields();
      return;
    }

    form.setFieldsValue({
      ...activeUserBonus,
      date: moment(activeUserBonus.date),
    });
  }, [activeUserBonus]);

  const onFinish = async (values: any) => {
    setIsSaving(true);

    if (activeUserBonus && activeUserBonus.id) {
      axios
        .patch(
          `${process.env.REACT_APP_API_URL}/v3/users/${recordId ? recordId : user?.recordId}/hr/bonus/${
            activeUserBonus.id
          }`,
          {
            ...values,
            date: values.date.format('YYYY-MM-DD'),
          },
          {
            params: {
              departmentId: activeDepartment?.id,
            },
          },
        )
        .then(({ data }) => {
          message.success(t('USERS.BONUS.BONUS_UPDATED'));
          if (onSuccess) {
            onSuccess();
          }
          setIsSaving(false);
          onClose();
        })
        .catch((error) => {
          handleError(error);
        });
    } else {
      axios
        .post(
          `${process.env.REACT_APP_API_URL}/v3/users/${recordId ? recordId : user?.recordId}/hr/bonus`,
          {
            ...values,
            date: values.date.format('YYYY-MM-DD'),
          },
          {
            params: {
              departmentId: activeDepartment?.id,
            },
          },
        )
        .then(({ data }) => {
          message.success(t('USERS.BONUS.BONUS_CREATED'));
          setIsSaving(false);
          if (onSuccess) {
            onSuccess();
          }
          onClose();
        })
        .catch((error) => {
          handleError(error);
        });
    }
  };

  return (
    <Drawer
      forceRender={true}
      maskClosable={false}
      title={activeUserBonus?.id ? t('USERS.BONUS.UPDATE_BONUS') : t('USERS.BONUS.ADD_BONUS')}
      placement="right"
      visible={visible}
      destroyOnClose={true}
      onClose={onClose}
      className={className}
      width={drawerWidth}
    >
      <Form form={form} layout="vertical" size="large" onFinish={onFinish} scrollToFirstError={true}>
        {hrHistory && (
          <Form.Item name="hr_history_id" label="History" rules={[{ required: true }]}>
            <Select
              getPopupContainer={(trigger) => trigger}
              showSearch
              placeholder="History"
              optionFilterProp="children"
              allowClear={true}
              filterOption={(input, option) => option!.title.toLowerCase().indexOf(input.toLowerCase()) >= 0}
            >
              {hrHistory.map((history) => (
                <Select.Option key={history.id} value={history.id} title={history.name}>
                  {`${convertUtcToTimezoneDateAndTime(history.start, activeDepartment, 'L')}${
                    history.end
                      ? ` - ${convertUtcToTimezoneDateAndTime(history.end, activeDepartment, 'L')}${
                          history.name ? ` (${history.name})` : ''
                        }`
                      : ''
                  }`}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
        )}
        <Form.Item name="bonus_template_id" label={t('GLOBAL.BONUS_TEMPLATE')} rules={[{ required: true }]}>
          <Select
            getPopupContainer={(trigger) => trigger}
            showSearch
            placeholder={t('GLOBAL.BONUS_TEMPLATE')}
            optionFilterProp="children"
            loading={loadingBonusTemplates}
            disabled={loadingBonusTemplates}
            allowClear={true}
            filterOption={(input, option) => option!.title.toLowerCase().indexOf(input.toLowerCase()) >= 0}
          >
            {bonusTemplates.map((bonusTemplate) => (
              <Select.Option key={bonusTemplate.id} value={bonusTemplate.id} title={bonusTemplate.name}>
                {bonusTemplate.name} ({bonusTemplate.code} - {bonusTemplate.type})
              </Select.Option>
            ))}
          </Select>
        </Form.Item>
        <Form.Item name="amount" className="item" label={t('GLOBAL.AMOUNT')} rules={[{ required: true }]}>
          <InputNumber size="large" min={1} max={9999} style={{ width: '100%' }} placeholder={t('GLOBAL.AMOUNT')} />
        </Form.Item>
        <Form.Item name="date" className="item" label={t('GLOBAL.DATE')} rules={[{ required: true }]}>
          <DatePicker size="large" style={{ width: '100%' }} />
        </Form.Item>
        <div className="actions-container">
          <div className="actions">
            <Button type="primary" danger onClick={onClose}>
              {t('GLOBAL.CANCEL')}
            </Button>
            <Button type="primary" htmlType="submit" loading={isSaving}>
              {t('GLOBAL.SAVE')}
            </Button>
          </div>
        </div>
      </Form>
    </Drawer>
  );
};

export default DrawerBonus;

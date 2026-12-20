import api from '@/api';
import ScrollToTop from '@/components/ScrollToTop';
import { useWindowSize } from '@/hooks/use-window-size';
import AppContext from '@/pages/app/context';
import { client } from '@/ReactQueryProvider';
import { IV4Dimona } from '@/types/dimona.model';
import { handleError } from '@/utils';
import { Button, Drawer, Form, Input, message, Select } from 'antd';
import moment from 'moment';
import 'moment-timezone';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import PhoneInput from 'react-phone-input-2';
moment.tz.setDefault('Atlantic/Reykjavik');

const { Option } = Select;

interface Props {
  className?: string;
  activeDimona: IV4Dimona | null;
  visible: boolean;
  setDrawerConvertDimonaToUserVisible: React.Dispatch<React.SetStateAction<boolean>>;
  dates: [moment.Moment, moment.Moment];
}

const DrawerConvertDimonaToUser: React.FC<Props> = ({
  className,
  activeDimona,
  visible,
  setDrawerConvertDimonaToUserVisible,
  dates,
}) => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState<boolean>(false);
  const { windowSize, drawerWidth } = useWindowSize();

  const {
    state: { loadingUsers, users },
  } = useContext(AppContext);
  const { t } = useTranslation(undefined, { useSuspense: false });

  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);

  useEffect(() => {
    form.resetFields();
    // eslint-disable-next-line
  }, [activeDimona]);

  const onFinish = async (values: any) => {
    if (!activeDimona) return;
    setLoading(true);
    try {
      await api(`dimonas/${activeDimona.id}/create-user`, {
        method: 'POST',
        body: JSON.stringify({
          ...values,
          phone: values.phone ? (values.phone.includes('+') ? values.phone : `+${values.phone}`) : undefined,
        }),
      });
      client.invalidateQueries({ queryKey: ['get-dimonas', dates[0], dates[1]] });
      setDrawerConvertDimonaToUserVisible(false);
      message.success(t('DIMONA.CONVERT_TO_USER_CONFIRMATION'));
    } catch (error) {
      handleError(error);
    } finally {
      setLoading(false);
    }
  };

  const onClose = () => {
    setDrawerConvertDimonaToUserVisible(false);
  };

  return (
    <Drawer
      forceRender={true}
      maskClosable={false}
      title={t('DIMONA.CONVERT_TO_USER')}
      placement="right"
      visible={visible}
      destroyOnClose={true}
      onClose={onClose}
      className={className}
      width={drawerWidth}
    >
      <ScrollToTop />
      <Form form={form} layout="vertical" size="large" onFinish={onFinish} scrollToFirstError={true}>
        <Form.Item label={t('GLOBAL.EMAIL')} name="email">
          <Input type="email" />
        </Form.Item>
        <Form.Item label={t('GLOBAL.PHONE')} name="phone">
          <PhoneInput
            containerClass="ant-form-item-control-input-content"
            inputClass="ant-input"
            inputStyle={{ width: '100%', background: '#f7f8fb' }}
          />
        </Form.Item>
        <div className="actions-container">
          <div className="actions">
            <Button type="primary" danger onClick={onClose}>
              {t('GLOBAL.CANCEL')}
            </Button>
            <Button type="primary" htmlType="submit" loading={loading}>
              {t('DIMONA.CONVERT_TO_USER')}
            </Button>
          </div>
        </div>
      </Form>
    </Drawer>
  );
};

export default DrawerConvertDimonaToUser;

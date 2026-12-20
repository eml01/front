import ScrollToTop from '@/components/ScrollToTop';
import { useWindowSize } from '@/hooks/use-window-size';
import AppContext from '@/pages/app/context';
import { IBonusTemplate } from '@/types/bonuses/bonus-template.model';
import { handleError } from '@/utils';
import { Button, Drawer, Form, Input, Select } from 'antd';
import axios from 'axios';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

const { Option } = Select;
interface IHrPartnerCode {
  code: string;
  id: string;
  name: string;
  shortcode: string;
}

interface IHrPartner {
  id: string;
  name: string;
  codes: IHrPartnerCode[];
}

interface Props {
  className?: string;
  visible: boolean;
  bonusTemplate?: IBonusTemplate | null;
  onClose: () => void;
  onSave: () => void;
}

const DrawerBonusTemplate: React.FC<Props> = ({ className, visible, bonusTemplate, onClose, onSave }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const { drawerWidth } = useWindowSize();
  const [form] = Form.useForm();
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);

  useEffect(() => {
    if (!bonusTemplate) {
      form.resetFields();
      return;
    }

    form.setFieldsValue({ ...bonusTemplate });
  }, [bonusTemplate]);

  const onFinish = async (values: any) => {
    setIsSaving(true);

    if (bonusTemplate && bonusTemplate.id) {
      await axios
        .patch(`${process.env.REACT_APP_API_URL}/v3/bonus-templates/${bonusTemplate.id}`, values, {
          params: {
            departmentId: activeDepartmentId,
          },
        })
        .then(({ data }) => {
          onSave();
          onClose();
        })
        .catch((error) => handleError(error));
    } else {
      await axios
        .post(`${process.env.REACT_APP_API_URL}/v3/bonus-templates`, values, {
          params: {
            departmentId: activeDepartmentId,
          },
        })
        .then(({ data }) => {
          onSave();
          onClose();
        })
        .catch((error) => handleError(error));
    }
    setIsSaving(false);
  };

  return (
    <Drawer
      forceRender={true}
      maskClosable={false}
      title={
        bonusTemplate?.id
          ? t('BONUS_TEMPLATES.EDIT_BONUS_TEMPLATE', { name: bonusTemplate.name })
          : t('BONUS_TEMPLATES.CREATE_BONUS_TEMPLATE')
      }
      placement="right"
      visible={visible}
      destroyOnClose={true}
      onClose={onClose}
      className={className}
      width={drawerWidth}
    >
      <ScrollToTop />
      <Form form={form} layout="vertical" size="large" onFinish={onFinish} scrollToFirstError={true}>
        <Form.Item name="name" label={t('GLOBAL.NAME')} rules={[{ required: true }]}>
          <Input placeholder={t('GLOBAL.NAME')} />
        </Form.Item>
        <Form.Item name="code" label={t('GLOBAL.CODE')} rules={[{ required: true }, { max: 5 }]}>
          <Input placeholder={t('GLOBAL.CODE')} />
        </Form.Item>
        <Form.Item name="type" label={t('GLOBAL.TYPE')} rules={[{ required: true }]}>
          <Input placeholder={t('GLOBAL.TYPE')} />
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

export default DrawerBonusTemplate;

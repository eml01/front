import ScrollToTop from '@/components/ScrollToTop';
import AppContext from '@/pages/app/context';
import { valueForSearch } from '@/utils';
import { useWindowSize } from '@/hooks/use-window-size';
import { Button, Checkbox, DatePicker, Drawer, Form, Input, message as Message, Modal, Select } from 'antd';
import TextArea from 'antd/lib/input/TextArea';
import moment from 'moment';
import 'moment-timezone';
import React, { useContext, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useCreateMessage, useDeleteMessage } from '../hooks';
import { V4Message } from '../types';

const { Option } = Select;

interface Props {
  className?: string;
  visible: boolean;
  message?: V4Message | null;
  onClose: () => void;
}

const MessageDrawer: React.FC<Props> = ({ className, visible, message, onClose }) => {
  const {
    state: { activeDepartment, loadingUserCategories, userCategories },
  } = useContext(AppContext);
  const [form] = Form.useForm();
  const { t, i18n } = useTranslation(undefined, { useSuspense: false });
  const { drawerWidth } = useWindowSize();

  const { createMessage, isLoading: isSaving } = useCreateMessage(
    () => onClose(),
    (error) => {
      if (error?.status === 403) {
        Message.error(t('messages.no-permission'));
        return;
      }
      Message.error(error?.response?.message);
      const errors = error?.response?.errors || {};
      form.setFields(
        Object.keys(errors).map((name) => ({
          name,
          errors: errors[name],
        })),
      );
    },
  );

  const { deleteMessage } = useDeleteMessage(
    () => onClose(),
    (error) => {
      if (error?.status === 403) {
        Message.error(t('messages.no-permission'));
        return;
      }
      Message.error(t('messages.modal-delete.error'));
    },
  );

  useEffect(() => {
    moment.updateLocale(i18n.language, {
      week: {
        dow: 1,
      },
    });
  }, [i18n.language]);

  useEffect(() => {
    form.resetFields();
    let fieldsValue: any = {
      recipients: {
        userCategories: [],
      },
      email: true,
      app: false,
      sendingDate: moment.tz(moment(), activeDepartment?.timezone!),
    };
    if (message) {
      const { sendingDate, recipients } = message;
      fieldsValue = {
        ...fieldsValue,
        ...message,
        recipients: {
          userCategories: recipients?.userCategories?.map((x) => x.id) || [],
        },
        sendingDate: sendingDate ? moment(sendingDate).tz(activeDepartment?.timezone!) : fieldsValue.sendingDate,
      };
    }
    form.setFieldsValue(fieldsValue);
    // eslint-disable-next-line
  }, [message]);

  const onFinish = async (values: any) => {
    if (!values.email && !values.app) {
      form.setFields([{ name: 'email', errors: [t('messages.channel-required')] }]);
      Message.error(t('messages.channel-required'));
      return;
    }
    form.setFields([{ name: 'email', errors: [] }]);
    createMessage({
      ...values,
      type: 'CUSTOM',
      sms: false,
      sendingDate: values.sendingDate.format('YYYY-MM-DDTHH:mm:ssZ'),
    });
  };

  const confirmDeleteMessage = () => {
    Modal.confirm({
      title: t('GLOBAL.DELETION'),
      icon: null,
      content: t('messages.modal-delete.content'),
      cancelText: t('GLOBAL.CANCEL'),
      okText: t('GLOBAL.REMOVE'),
      okType: 'danger',
      onOk: () => {
        deleteMessage(message!.id!);
      },
      onCancel: () => {},
    });
  };

  return (
    <Drawer
      forceRender={true}
      maskClosable={false}
      title={message?.id ? t('GLOBAL.MESSAGE') : t('FREE_SHIFT_NOTIFICATIONS.NEW_MESSAGE')}
      placement="right"
      visible={visible}
      destroyOnClose={true}
      onClose={onClose}
      className={className}
      width={drawerWidth}
    >
      <ScrollToTop />
      <Form form={form} layout="vertical" size="large" onFinish={onFinish} scrollToFirstError={true}>
        <Form.Item name={['recipients', 'userCategories']} label={t('GLOBAL.RECIPIENTS')} rules={[{ required: true }]}>
          <Select
            mode="multiple"
            placeholder={t('FORMS.RECIPIENTS_SEARCH')}
            maxTagTextLength={10}
            maxTagCount={3}
            suffixIcon={<i className="icon-search" />}
            disabled={loadingUserCategories || !!message?.id}
            loading={loadingUserCategories}
            filterOption={(input, option) => {
              if (option) {
                if (!option.label) {
                  let children = option.children;
                  if (Array.isArray(children)) {
                    children = children.join();
                  }
                  return valueForSearch(children).includes(valueForSearch(input));
                }
              }
              return false;
            }}
          >
            {userCategories.map((userCategory) => {
              const { id, name } = userCategory;
              return (
                <Option key={`userCategory_${id}`} value={id!}>
                  {name}
                </Option>
              );
            })}
          </Select>
        </Form.Item>
        <Form.Item name="subject" label={t('FORMS.MESSAGE_SUBJECT')} rules={[{ required: true }]}>
          <Input disabled={!!message?.id} />
        </Form.Item>
        <Form.Item name="message" label={t('GLOBAL.MESSAGE')} rules={[{ required: true }]}>
          <TextArea disabled={!!message?.id} rows={4} />
        </Form.Item>
        <Form.Item name="sendingDate" label={t('GLOBAL.SENDING_DATE')} rules={[{ required: true }]}>
          <DatePicker
            disabled={!!message?.id}
            style={{ width: '100%' }}
            showTime
            format={'L - HH:mm'}
            disabledDate={(current) => !!current && current < moment().startOf('day')}
            onSelect={(e) => {
              form.setFieldsValue({
                sendingDate: e,
              });
            }}
          />
        </Form.Item>
        <Form.Item name="email" valuePropName="checked" style={{ marginBottom: 0 }}>
          <Checkbox disabled={!!message?.id}>{t('GLOBAL.SEND_BY_EMAIL')}</Checkbox>
        </Form.Item>
        <Form.Item name="app" valuePropName="checked" style={{ marginBottom: 0 }}>
          <Checkbox disabled={!!message?.id}>{t('GLOBAL.SEND_ON_MOBILE_APP')}</Checkbox>
        </Form.Item>
        <div className="actions-container">
          {!!message?.id && message.status === 'SCHEDULED' && (
            <div className="actions">
              <Button type="primary" danger onClick={onClose}>
                {t('GLOBAL.BACK')}
              </Button>
              <Button type="default" danger onClick={confirmDeleteMessage}>
                {t('FREE_SHIFT_NOTIFICATIONS.REMOVE_MESSAGE')}
              </Button>
            </div>
          )}
          {!!message?.id && message.status !== 'SCHEDULED' && (
            <div className="actions">
              <Button type="primary" danger onClick={onClose}>
                {t('GLOBAL.BACK')}
              </Button>
            </div>
          )}
          {!message?.id && (
            <div className="actions">
              <Button type="primary" danger onClick={onClose}>
                {t('GLOBAL.CANCEL')}
              </Button>
              <Button type="primary" htmlType="submit" loading={isSaving}>
                {t('GLOBAL.SAVE')}
              </Button>
            </div>
          )}
        </div>
      </Form>
    </Drawer>
  );
};

export default MessageDrawer;

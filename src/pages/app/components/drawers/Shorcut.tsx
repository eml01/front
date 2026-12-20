import ScrollToTop from '@/components/ScrollToTop';
import AppContext from '@/pages/app/context';
import { IShortcut } from '@/types/shortcut.model';
import { difference, isNullOrUndefined } from '@/utils';
import { useWindowSize } from '@/hooks/use-window-size';
import TimePickerFormItem from '@/pages/app/components/TimePickerFormItem';
import { Button, Drawer, Form, Input, InputNumber, notification, TimePicker } from 'antd';
import Axios from 'axios';
import _ from 'lodash';
import moment from 'moment';
import 'moment-timezone';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import CustomColorPicker from '../CustomColorPicker';
import { useAppState } from '@/hooks/use-app-state';
moment.tz.setDefault('Atlantic/Reykjavik');

interface Props {
  className?: string;
  visible: boolean;
  shortcut?: IShortcut | null;
  onClose: () => void;
  onSave: (result: IShortcut) => void;
}

const DrawerShortcut: React.FC<Props> = ({ className, visible, shortcut, onClose, onSave }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const [form] = Form.useForm();
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const { windowSize, drawerWidth } = useWindowSize();

  const { activeDepartmentId, activeDepartment } = useAppState();

  useEffect(() => {
    form.resetFields();
    let fieldsValue: any = {};

    if (shortcut) {
      fieldsValue = {
        ...fieldsValue,
        ..._(shortcut).pick(['name', 'shortcut', 'break_paid', 'break_unpaid']).value(),
        start: shortcut?.start ? moment.unix(shortcut.start) : undefined,
        end: shortcut?.end ? moment.unix(shortcut.end) : undefined,
        paid_time: shortcut?.break_paid ? moment.utc(shortcut.break_paid * 1000).format('HH:mm') : undefined,
        unpaid_time: shortcut?.break_unpaid ? moment.utc(shortcut.break_unpaid * 1000).format('HH:mm') : undefined,
      };
    }
    form.setFieldsValue(fieldsValue);
    // eslint-disable-next-line
  }, [shortcut]);

  const changePaidPauseDate = ({ hour, minute }: { hour: number | null; minute: number | null }) => {
    const paid = isNullOrUndefined(hour)
      ? 0
      : moment
          .duration(0)
          .add(hour || 0, 'hour')
          .add(minute || 0, 'minute')
          .asSeconds();
    form.setFieldsValue({ break_paid: paid });
  };

  const changeUnpaidPauseDate = ({ hour, minute }: { hour: number | null; minute: number | null }) => {
    const unpaid = isNullOrUndefined(hour)
      ? 0
      : moment
          .duration(0)
          .add(hour || 0, 'hour')
          .add(minute || 0, 'minute')
          .asSeconds();
    form.setFieldsValue({ break_unpaid: unpaid });
  };

  const onFinish = async (values: any) => {
    setIsSaving(true);
    let shortcutResponse;

    // `paid_time` / `unpaid_time` are display-only fields; the seconds live in
    // `break_paid` / `break_unpaid`, which is what the backend expects.
    const shortcutValues = { ...values };
    delete shortcutValues.paid_time;
    delete shortcutValues.unpaid_time;

    try {
      if (shortcut && !_.isEmpty(shortcut)) {
        const differences = difference(shortcutValues, shortcut);
        if (!_.isEmpty(differences)) {
          shortcutResponse = await Axios.patch(
            `${process.env.REACT_APP_API_URL}/v3/shortcuts/${shortcut.id!}`,
            {
              ...differences,
              start: differences?.start ? differences.start.unix() : undefined,
              end: differences?.end ? differences.end.unix() : undefined,
            },
            {
              params: {
                departmentId: activeDepartmentId,
              },
            },
          );
        }
      } else {
        shortcutResponse = await Axios.post(`${process.env.REACT_APP_API_URL}/v3/shortcuts`, {
          departmentId: activeDepartmentId,
          ...shortcutValues,
          start: shortcutValues?.start ? shortcutValues.start.unix() : undefined,
          end: shortcutValues?.end ? shortcutValues.end.unix() : undefined,
        });
      }

      if (shortcutResponse) {
        onSave({
          ...shortcutResponse?.data?.shortcut,
        });
        onClose();
      } else {
        onClose();
      }
    } catch (error) {
      console.error(error);
      const description = shortcut?.id
        ? t('SHORTCUTS.SHORTCUT_UPDATE_FAILED')
        : t('SHORTCUTS.SHORTCUT_CREATION_FAILED');
      notification.open({
        message: t('GLOBAL.AN_ERROR_OCCURRED'),
        description,
        type: 'error',
      });
    }
    setIsSaving(false);
  };

  return (
    <Drawer
      forceRender={true}
      maskClosable={false}
      title={shortcut?.id ? t('SHORTCUTS.SHORTCUT_MODIFICATION') : t('SHORTCUTS.ADDING_SHORTCUT')}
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
          <Input placeholder={t('SHORTCUTS.SHORTCUT_NAME_PLACEHOLDER')} />
        </Form.Item>
        <Form.Item name="shortcut" label={t('GLOBAL.CODE')} rules={[{ required: true }]}>
          <Input placeholder={t('SHORTCUTS.SHORTCUT_CODE_PLACEHOLDER')} />
        </Form.Item>
        <Form.Item style={{ marginBottom: 0 }}>
          <Form.Item
            label={t('GLOBAL.START')}
            name={'start'}
            style={{ display: 'inline-block', width: 'calc(50% - 10px)', marginRight: 10 }}
            rules={[{ required: true }]}
          >
            <TimePicker
              format="HH:mm"
              style={{ width: '100%' }}
              onSelect={(e) => {
                form.setFieldsValue({
                  start: e,
                });
              }}
            />
          </Form.Item>
          <Form.Item
            label={t('GLOBAL.END')}
            name={'end'}
            style={{ display: 'inline-block', width: 'calc(50% - 10px)' }}
            rules={[{ required: true }]}
          >
            <TimePicker
              format="HH:mm"
              style={{ width: '100%' }}
              onSelect={(e) => {
                form.setFieldsValue({
                  end: e,
                });
              }}
            />
          </Form.Item>
        </Form.Item>

        <Form.Item name="break_paid" style={{ display: 'none' }}>
          <InputNumber hidden />
        </Form.Item>
        {activeDepartment?.scheduleParams?.paidBreakEnabled && (
          <TimePickerFormItem
            name="paid_time"
            label={t('GLOBAL.PAID_BREAK')}
            style={{ display: 'inline-block', width: 'calc(50% - 10px)', marginRight: 10 }}
            maxHours={7}
            changeTime={changePaidPauseDate}
          />
        )}
        <Form.Item name="break_unpaid" style={{ display: 'none' }}>
          <InputNumber hidden />
        </Form.Item>
        <TimePickerFormItem
          name="unpaid_time"
          label={t('GLOBAL.UNPAID_BREAK')}
          style={{ display: 'inline-block', width: 'calc(50% - 10px)' }}
          maxHours={7}
          changeTime={changeUnpaidPauseDate}
        />

        <Form.Item
          label={t('GLOBAL.COLOR')}
          shouldUpdate={(prevValues, curValues) => prevValues.color !== curValues.color}
        >
          {() => {
            const color = form.getFieldValue('color');
            return (
              <React.Fragment>
                <Form.Item name="color" style={{ display: 'none' }}>
                  <Input hidden id="section-color" />
                </Form.Item>
                <CustomColorPicker form={form} color={color} property="color" />
              </React.Fragment>
            );
          }}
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

export default DrawerShortcut;

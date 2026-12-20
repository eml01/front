import { useAppState } from '@/hooks/use-app-state';
import { FormSelect } from '@/pages/app/components/form';
import TasksBlock from '@/pages/app/components/TasksBlock';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { hasFeature, WEEKDAYS } from '@/utils';
import { Button, Checkbox, Col, Drawer, Form, Input, InputNumber, message, Row, Select, TimePicker } from 'antd';
import { useWatch } from 'antd/es/form/Form';
import moment from 'moment';
import React, { FC, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { useUpdateShiftTemplateDetail } from '../hooks';
import { TemplateTaskFormValue, V4ShiftTemplateDetailResponse, V4UpdateShiftTemplateDetailPayload } from '../types';
import { formatTaskUnixToApi, parseTaskTimeToUnix, REF_DATE } from '../utils';

type EditDetailDrawerProps = {
  detail: V4ShiftTemplateDetailResponse | null;
  templateId: string | null;
  onClose: () => void;
  className?: string;
};

const allAttributesFromResources = (resources: { attributes?: { id?: string; name?: string }[] }[]) => {
  const seen = new Set<string>();
  const result: { id: string; name: string }[] = [];
  resources.forEach((r) =>
    r.attributes?.forEach((a) => {
      if (a.id && !seen.has(a.id)) {
        seen.add(a.id);
        result.push({ id: a.id, name: a.name || a.id });
      }
    }),
  );
  return result;
};

const EditDetailDrawer: FC<EditDetailDrawerProps> = ({ detail, templateId, onClose, className }) => {
  const { t } = useTranslation();
  const {
    users,
    dayoffs,
    tasks: availableTasks,
    packages,
    activeDepartment,
    tags,
    skills,
    resources,
    customHrCodes,
    features,
  } = useAppState();

  const [form] = Form.useForm();
  const startTime = useWatch('startTime', form);
  const endTime = useWatch('endTime', form);
  const shiftType = useWatch('shiftType', form);

  const hrCodes = activeDepartment?.hr_codes?.length
    ? activeDepartment.hr_codes
    : customHrCodes?.map((c) => ({ id: c.id, code: c.hr_code || c.code, description: c.name || c.code })) ?? [];
  const allAttributes = allAttributesFromResources(resources || []);

  const { updateShiftTemplateDetail, isLoading } = useUpdateShiftTemplateDetail(() => {
    message.success(t('WEEK_TEMPLATES.MESSAGE_SAVING_SUCCESS'));
    handleClose();
  });

  const onFinish = (values: Record<string, unknown>) => {
    if (detail?.id && templateId) {
      const payload: V4UpdateShiftTemplateDetailPayload = {};
      if (values.ressourceRecordId !== undefined) {
        payload.ressourceRecordId = values.ressourceRecordId as string;
      }

      if (values.dayNumber !== undefined) {
        const dayNum = values.dayNumber as number;
        payload.dayNumber = dayNum >= 1 && dayNum <= 7 ? dayNum - 1 : dayNum;
      }
      const startMoment = values.startTime as moment.Moment | undefined;
      if (startMoment && moment.isMoment(startMoment) && startMoment.isValid()) {
        payload.startHour = startMoment.hour();
        payload.startMinute = startMoment.minute();
      } else if (detail.startHour != null && detail.startMinute != null) {
        payload.startHour = detail.startHour;
        payload.startMinute = detail.startMinute;
      }
      const endMoment = values.endTime as moment.Moment | undefined;
      if (endMoment && moment.isMoment(endMoment) && endMoment.isValid()) {
        payload.endHour = endMoment.hour();
        payload.endMinute = endMoment.minute();
      } else if (detail.endHour != null && detail.endMinute != null) {
        payload.endHour = detail.endHour;
        payload.endMinute = detail.endMinute;
      }
      if (values.shiftType !== undefined) payload.shiftType = values.shiftType as number;
      if (values.shiftType === 2) {
        if (values.dayoffType !== undefined) payload.dayoffType = values.dayoffType as string;
        if (values.dayoffPaid !== undefined) payload.dayoffPaid = values.dayoffPaid as boolean;
        if (values.fullDay !== undefined) payload.fullDay = values.fullDay as boolean;
      }
      payload.hrCode = values.hrCode != null && values.hrCode !== '' ? String(values.hrCode) : null;
      if (values.comment !== undefined) payload.comment = values.comment as string;
      if (values.attributes !== undefined) payload.attributes = values.attributes as string[];
      if (values.skills !== undefined) payload.skills = values.skills as string[];
      if (values.packageId !== undefined) payload.packageId = values.packageId as string;
      if (values.tagIds !== undefined) payload.tagIds = values.tagIds as string[];
      const pauseDuration = values.pauseDuration as number | string | null | undefined;
      const isPauseEmpty = pauseDuration == null || pauseDuration === '';
      payload.breaks = isPauseEmpty
        ? []
        : [{ duration: Number(pauseDuration), paid: (values.pausePaid as boolean) ?? null }];
      if (values.tasks !== undefined && Array.isArray(values.tasks)) {
        payload.tasks = (values.tasks as TemplateTaskFormValue[]).map((t) => ({
          taskId: t.taskId ? Number(t.taskId) : null,
          startDate: t.startDate ?? null,
          endDate: t.endDate ?? null,
        }));
      }

      updateShiftTemplateDetail({ templateId, detailId: detail.id, payload });
    }
  };

  useEffect(() => {
    if (detail) {
      const startTime =
        detail.startHour != null && detail.startMinute != null
          ? moment().hour(detail.startHour).minute(detail.startMinute).second(0).millisecond(0)
          : undefined;
      const endTime =
        detail.endHour != null && detail.endMinute != null
          ? moment().hour(detail.endHour).minute(detail.endMinute).second(0).millisecond(0)
          : undefined;
      const dayNum = detail.dayNumber;
      const formDayNumber = dayNum != null ? (dayNum >= 0 && dayNum <= 6 ? dayNum + 1 : dayNum) : undefined;
      const hrCodeValue =
        detail.hrCode != null
          ? hrCodes.find((hr) => hr.id === detail.hrCode || hr.code === detail.hrCode)?.id ?? detail.hrCode
          : undefined;

      form.setFieldsValue({
        ressourceRecordId: detail.ressourceRecordId ?? undefined,
        dayNumber: formDayNumber,
        startTime,
        endTime,
        shiftType: detail.shiftType ?? undefined,
        dayoffType: detail.dayoffType ?? undefined,
        dayoffPaid: detail.dayoffPaid ?? false,
        hrCode: hrCodeValue,
        comment: detail.comment ?? undefined,
        attributes: detail.attributes ?? [],
        skills: detail.skills ?? [],
        fullDay: detail.fullDay ?? false,
        packageId: detail.packageId ?? undefined,
        tagIds: detail.tagIds ?? [],
        pauseDuration: detail.breaks?.[0]?.duration ?? undefined,
        pausePaid: detail.breaks?.[0]?.paid ?? false,
        tasks: detail.tasks?.length
          ? detail.tasks.map((t) => ({
              taskId: t.taskId != null ? String(t.taskId) : undefined,
              startDate: t.startDate ?? undefined,
              endDate: t.endDate ?? undefined,
            }))
          : [],
      });
    }
  }, [detail, form]);

  const handleClose = () => {
    form.resetFields();
    onClose();
  };

  return (
    <Drawer
      title={t('GLOBAL.EDIT')}
      width={530}
      onClose={handleClose}
      className={className}
      visible={detail !== null && templateId !== null}
    >
      <Form form={form} layout="vertical" size="large" onFinish={onFinish}>
        <FormSelect
          name="ressourceRecordId"
          label={t('GLOBAL.USER')}
          placeholder={t('GLOBAL.USER')}
          children={null}
          formItemProps={{ rules: [{ required: true }] }}
          selectProps={{
            allowClear: false,
            optionFilterProp: 'label',
            options: [
              { value: '0', label: t('GLOBAL.FREE_SHIFT') },
              ...users.map((user) => ({ value: user.recordId, label: user.displayName })),
            ],
          }}
        />

        <FormSelect
          name="dayNumber"
          label={t('GLOBAL.DAY')}
          placeholder={t('GLOBAL.DAY')}
          children={null}
          formItemProps={{ rules: [{ required: true }] }}
          selectProps={{
            allowClear: false,
            options: WEEKDAYS.map((day, idx) => ({ value: idx + 1, label: t(`GLOBAL.${day.toUpperCase()}`) })),
          }}
        />

        <Form.Item label={t('GLOBAL.HOURS')} required>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="startTime" noStyle rules={[{ required: true }]}>
                <TimePicker format="HH:mm" minuteStep={5} style={{ width: '100%' }} placeholder={t('GLOBAL.START')} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="endTime" noStyle rules={[{ required: true }]}>
                <TimePicker format="HH:mm" minuteStep={5} style={{ width: '100%' }} placeholder={t('GLOBAL.END')} />
              </Form.Item>
            </Col>
          </Row>
        </Form.Item>

        <FormSelect
          name="shiftType"
          label={t('GLOBAL.TYPE')}
          placeholder={t('GLOBAL.TYPE')}
          children={null}
          formItemProps={{ rules: [{ required: true }] }}
          selectProps={{
            allowClear: false,
            options: [
              { value: 1, label: t('GLOBAL.SHIFT') },
              { value: 2, label: t('GLOBAL.ABSENCE') },
            ],
          }}
        />

        {shiftType === 2 && (
          <>
            <FormSelect
              name="dayoffType"
              label={t('DAYOFFS.DAYOFF_TYPE')}
              placeholder={t('DAYOFFS.DAYOFF_TYPE')}
              required
              formItemProps={{ rules: [{ required: true, message: t('GLOBAL.REQUIRED') }] }}
            >
              {dayoffs.map((d) => (
                <Select.Option key={d.id} value={d.id!}>
                  {d.name}
                </Select.Option>
              ))}
            </FormSelect>
            <Form.Item style={{ marginBottom: 24 }}>
              <Form.Item name="dayoffPaid" valuePropName="checked" noStyle>
                <Checkbox>{t('GLOBAL.PAID')}</Checkbox>
              </Form.Item>
              <Form.Item
                name="fullDay"
                valuePropName="checked"
                noStyle
                style={{ display: 'inline-block', marginLeft: 24 }}
              >
                <Checkbox>{t('GLOBAL.FULL_DAY')}</Checkbox>
              </Form.Item>
            </Form.Item>
          </>
        )}

        {hrCodes.length > 0 && (
          <FormSelect
            name="hrCode"
            label={t('GLOBAL.HR_CODE')}
            placeholder={t('GLOBAL.HR_CODE')}
            children={null}
            selectProps={{
              options: hrCodes.map((hr) => ({ value: hr.id, label: hr.description })),
            }}
          />
        )}

        {hasFeature(features, FeatureSlug.ATTRIBUTES) && allAttributes.length > 0 && (
          <FormSelect
            name="attributes"
            label={t('GLOBAL.ATTRIBUTES')}
            placeholder={t('GLOBAL.ATTRIBUTES')}
            children={null}
            selectProps={{
              mode: 'multiple',
              optionFilterProp: 'label',
              options: allAttributes.map((a) => ({ value: a.id, label: a.name })),
            }}
          />
        )}

        {hasFeature(features, FeatureSlug.SKILLS) && skills?.length > 0 && (
          <FormSelect
            name="skills"
            label={t('GLOBAL.SKILLS')}
            placeholder={t('GLOBAL.SKILLS')}
            children={null}
            selectProps={{
              mode: 'multiple',
              optionFilterProp: 'label',
              options: skills.map((s) => ({ value: s.id, label: s.name || s.skill_name })),
            }}
          />
        )}

        <Form.Item label={t('GLOBAL.BREAKS')}>
          <Row gutter={8} align="middle">
            <Col flex="1">
              <Form.Item name="pauseDuration" noStyle>
                <InputNumber min={0} placeholder={t('GLOBAL.DURATION')} style={{ width: '100%' }} addonAfter="min" />
              </Form.Item>
            </Col>
            <Col>
              <Form.Item name="pausePaid" valuePropName="checked" noStyle>
                <Checkbox>{t('GLOBAL.PAID')}</Checkbox>
              </Form.Item>
            </Col>
          </Row>
        </Form.Item>

        {hasFeature(features, FeatureSlug.TASKS) && availableTasks?.length > 0 && (
          <Form.Item name="tasks" label={t('GLOBAL.TASKS')}>
            <TasksBlock
              key={detail?.id}
              start={
                startTime && moment.isMoment(startTime)
                  ? REF_DATE.clone().hour(startTime.hour()).minute(startTime.minute()).unix()
                  : detail?.startHour != null && detail?.startMinute != null
                  ? REF_DATE.clone().hour(detail.startHour).minute(detail.startMinute).unix()
                  : REF_DATE.unix()
              }
              end={
                endTime && moment.isMoment(endTime)
                  ? REF_DATE.clone().hour(endTime.hour()).minute(endTime.minute()).unix()
                  : detail?.endHour != null && detail?.endMinute != null
                  ? REF_DATE.clone().hour(detail.endHour).minute(detail.endMinute).unix()
                  : REF_DATE.clone().add(8, 'hours').unix()
              }
              defaultTasks={(detail?.tasks ?? form.getFieldValue('tasks') ?? []).map(
                (t: { taskId?: string | number | null; startDate?: string | null; endDate?: string | null }) => ({
                  taskTypeId: t.taskId != null ? String(t.taskId) : null,
                  start: parseTaskTimeToUnix(t.startDate),
                  end: parseTaskTimeToUnix(t.endDate),
                }),
              )}
              onTasksChange={(tasks) =>
                form.setFieldsValue({
                  tasks: tasks.map((t) => ({
                    taskId: t.taskTypeId ?? undefined,
                    startDate: t.start != null ? formatTaskUnixToApi(t.start) : undefined,
                    endDate: t.end != null ? formatTaskUnixToApi(t.end) : undefined,
                  })),
                })
              }
            />
          </Form.Item>
        )}

        {packages?.length > 0 && (
          <FormSelect
            name="packageId"
            label={t('GLOBAL.PACKAGE')}
            placeholder={t('GLOBAL.PACKAGE')}
            children={null}
            selectProps={{
              options: packages.map((pkg) => ({ value: pkg.id!, label: pkg.name })),
            }}
          />
        )}

        {tags?.length > 0 && (
          <FormSelect
            name="tagIds"
            label={t('general.tags')}
            placeholder={t('general.tags')}
            children={null}
            selectProps={{
              mode: 'multiple',
              optionFilterProp: 'label',
              options: tags.map((tag) => ({ value: tag.id, label: tag.label })),
            }}
          />
        )}

        <Form.Item name="comment" label={t('GLOBAL.COMMENT')}>
          <Input.TextArea rows={4} placeholder={t('GLOBAL.COMMENT')} />
        </Form.Item>

        <div className={`actions-container ${className}`}>
          <div className="actions">
            <Button type="primary" danger onClick={handleClose}>
              {t('GLOBAL.CANCEL')}
            </Button>
            <Button type="primary" htmlType="submit" loading={isLoading}>
              {t('GLOBAL.SAVE')}
            </Button>
          </div>
        </div>
      </Form>
    </Drawer>
  );
};

export const EditDetailDrawerStyled = styled(EditDetailDrawer)``;

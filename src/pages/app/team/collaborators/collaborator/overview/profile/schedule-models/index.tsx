import colors from '@/styles/colors';
import { IDepartment } from '@/types/department.model';
import { IScheduleModel } from '@/types/schedule-models/schedule-model.model';
import { IUserParams } from '@/types/user-params.model';
import { IUser } from '@/types/user.model';
import { handleError } from '@/utils';
import { Alert, Button, Form, message, Modal, Spin } from 'antd';
import axios from 'axios';
import moment from 'moment';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import FormActions from '../../FormActions';
import { useGenerateAutoScheduleModels } from '../hooks/use-generate-auto-schedule-models';
import Model from './components/Model';
import ModalCreateScheduleModel from './modals/ModalCreateScheduleModel';
import ModalScheduleModelDetails from './modals/ModalScheduleModelDetails';

interface Props {
  className?: string;
  user?: IUser;
  department?: IDepartment;
  activeSubTab?: string;
}

const TabScheduleModels: React.FC<Props> = ({ className, user, department, activeSubTab }) => {
  const { t } = useTranslation();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState<boolean>(false);
  const [formHasChanged, setFormHasChanged] = useState<boolean>(false);
  const [activeScheduleModel, setActiveScheduleModel] = useState<IScheduleModel | null>(null);
  const [scheduleModels, setScheduleModels] = useState<IScheduleModel[]>([]);
  const [scheduleModelsLoading, setScheduleModelsLoading] = useState<boolean>(false);
  const [userParamsLoading, setUserParamsLoading] = useState<boolean>(false);
  const [userParams, setUserParams] = useState<IUserParams>({});
  const [days, setDays] = useState<any[]>([]);

  const [modalCreateScheduleModelVisible, setModalCreateScheduleModelVisible] = useState<boolean>(false);

  const { generateAutoScheduleModels } = useGenerateAutoScheduleModels(() => {
    message.success(t('SCHEDULE_MODELS.GENERATION_SWITCHED_TO_AUTO.SUCCESS'));
  });

  useEffect(() => {
    let mounted = true;

    if (mounted) {
      fetchScheduleModels();
    }

    return () => {
      mounted = false;
    };
  }, [user]);

  useEffect(() => {
    let mounted = true;

    const cancelTokenSource = axios.CancelToken.source();
    if (mounted && user && activeSubTab === 'SCHEDULE-MODELS') {
      getUserParams();
    }

    return () => {
      mounted = false;
      cancelTokenSource.cancel();
    };
  }, [user, activeSubTab]);

  const getUserParams = () => {
    setUserParamsLoading(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/users/${user?.recordId}/params`, {
        params: {
          departmentId: department?.id,
        },
      })
      .then(({ data }) => {
        setUserParams(data);
        setUserParamsLoading(false);
      })
      .catch((error) => {
        setUserParamsLoading(false);
      });
  };

  const fetchScheduleModels = () => {
    setScheduleModelsLoading(true);
    const cancelTokenSource = axios.CancelToken.source();
    setScheduleModels([]);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/users/${user?.recordId}/schedule-models`, {
        params: {
          departmentId: department?.id,
        },
        cancelToken: cancelTokenSource.token,
      })
      .then(({ data }) => {
        if (data.length == 0) {
          createDefaultScheduleModel();
        }
        setScheduleModels(data);
        setScheduleModelsLoading(false);
      })
      .catch((err) => {
        handleError(err);
        setScheduleModelsLoading(false);
      });
  };

  useEffect(() => {
    setFields();
  }, [userParams, scheduleModels]);

  const setFields = () => {
    form.resetFields();
    if (userParams) {
      let values: any = {};
      scheduleModels?.forEach((sm) => {
        const found = userParams.params?.schedule_models?.find((model) => model.id == sm.id);
        if (found) {
          values[`${sm.id}`] = {
            ...sm,
            start: found.start ? moment.unix(found.start) : undefined,
            end: found.end ? moment.unix(found.end) : undefined,
            generation: found.generation,
            auto_approve: String(found.auto_approve),
          };
        } else {
          values[`${sm.id}`] = {
            ...sm,
            start: undefined,
            end: undefined,
            generation: 'MANUAL',
            auto_approve: userParams.params?.auto_approved_schedule_models == false ? 'false' : 'true',
          };
        }
      });
      form.setFieldsValue(values);
    }
    setFormHasChanged(false);
  };

  const createDefaultScheduleModel = () => {
    if (user && department) {
      axios
        .post(
          `${process.env.REACT_APP_API_URL}/v3/users/${user.recordId}/schedule-models`,
          {
            name: t('SCHEDULE_MODELS.DEFAULT_NAME'),
          },
          {
            params: {
              departmentId: department.id,
            },
          },
        )
        .then(({ data }) => {
          setScheduleModels(data);
        })
        .catch((error) => {
          message.error(t('SCHEDULE_MODELS.MESSAGES.DEFAULT_ERROR'));
        });
    }
  };

  const onCreate = () => {
    setModalCreateScheduleModelVisible(true);
  };

  const onFinish = (values: any) => {
    if (!user?.recordId) return;
    setLoading(true);
    let formatted_values: any = {};
    let generationChangedToAuto = false;

    for (const [key, value] of Object.entries(values)) {
      const previous = userParams?.params?.schedule_models?.find((sm) => sm.id === key);
      const previousGeneration = previous?.generation;
      const newGeneration = (value as any).generation;

      formatted_values[key] = {
        id: key,
        start: (value as any).start,
        end: (value as any).end,
        generation: newGeneration,
        auto_approve: (value as any).auto_approve == 'false' ? false : true,
      };

      if ((previousGeneration === 'MANUAL' || !previousGeneration) && newGeneration === 'AUTO') {
        generationChangedToAuto = true;
      }
    }

    const submitPatch = (onSaved?: () => void) => {
      axios
        .patch(
          `${process.env.REACT_APP_API_URL}/v3/users/${user?.recordId}/params`,
          {
            params: {
              schedule_models: formatted_values,
            },
          },
          {
            params: {
              departmentId: department?.id,
            },
          },
        )
        .then(({ data }) => {
          setFormHasChanged(false);
          setLoading(false);
          getUserParams();
          onSaved?.();
        })
        .catch((err) => {
          setLoading(false);
          handleError(err);
        });
    };

    if (generationChangedToAuto) {
      Modal.confirm({
        title: t('SCHEDULE_MODELS.GENERATION_SWITCHED_TO_AUTO.TITLE'),
        content: t('SCHEDULE_MODELS.GENERATION_SWITCHED_TO_AUTO.DESCRIPTION'),
        okText: t('SCHEDULE_MODELS.GENERATION_SWITCHED_TO_AUTO.RUN_NOW'),
        cancelText: t('SCHEDULE_MODELS.GENERATION_SWITCHED_TO_AUTO.WAIT_TOMORROW'),
        onOk: () => {
          submitPatch(() => {
            if (!user?.recordId || !department?.id) return;
            generateAutoScheduleModels({ userRecordId: user.recordId, departmentId: department.id });
          });
        },
        onCancel: () => {
          submitPatch();
        },
      });
    } else {
      submitPatch();
    }
  };

  const onValuesChange = () => {
    setFormHasChanged(true);
  };

  const onReset = () => {
    setFields();
  };

  return (
    <div className={className}>
      {!userParamsLoading &&
        userParams.params?.schedule_models &&
        userParams.params?.schedule_models.length > 1 &&
        getOverlappingSchedules(userParams.params?.schedule_models).length > 0 && (
          <Alert
            type="info"
            showIcon
            closable
            description={t('SCHEDULE_MODELS.MULTIPLE_DATES_ALERT')}
            message={t('GLOBAL.WARNING')}
          />
        )}
      {!scheduleModelsLoading && !userParamsLoading ? (
        <Form form={form} className="container" layout="vertical" onFinish={onFinish} onValuesChange={onValuesChange}>
          <div className="content">
            <h4>{t('GLOBAL.SCHEDULE_MODELS')}</h4>
            {scheduleModels.map((sm, i) => (
              <Model
                scheduleModel={sm}
                scheduleModels={scheduleModels}
                setScheduleModels={setScheduleModels}
                days={days}
                index={i}
                setDays={setDays}
                setActiveScheduleModel={setActiveScheduleModel}
                userParams={userParams}
                setFormHasChanged={setFormHasChanged}
                getUserParams={getUserParams}
              />
            ))}
          </div>
          <div>
            <Button type="primary" htmlType="button" icon={<i className="icon-plus"></i>} onClick={onCreate}>
              {t('SCHEDULE_MODELS.ADD_SCHEDULE_MODEL')}
            </Button>
          </div>
          <FormActions saving={loading} active={formHasChanged} onReset={onReset} />
        </Form>
      ) : (
        <Spin spinning={true} style={{ color: colors.green }} />
      )}
      <ModalCreateScheduleModel
        visible={modalCreateScheduleModelVisible}
        user={user!}
        department={department!}
        setVisible={setModalCreateScheduleModelVisible}
        setScheduleModels={setScheduleModels}
      />
      {activeScheduleModel && (
        <ModalScheduleModelDetails
          user={user!}
          activeScheduleModel={activeScheduleModel}
          setActiveScheduleModel={setActiveScheduleModel}
          setScheduleModels={setScheduleModels}
          userParams={userParams}
        />
      )}
    </div>
  );
};

export default styled(TabScheduleModels)`
  .row {
    display: flex;
    gap: 15px;
    margin-bottom: 25px;
    align-items: flex-end;
    justify-content: center;

    .ant-row {
      margin: 0;
    }
  }

  .container {
    display: flex;
    flex-direction: column;
  }

  .content {
    display: flex;
    flex-direction: column;

    h4  {
      margin-bottom: 25px;
    }
  }

  .actions {
    display: flex;
    justify-content: space-between;

    .left {
      display: flex;
      gap: 15px;
    }

    .right {
      display: flex;
      gap: 15px;
    }
  }

  .ant-alert-info {
    color: #3279bb;
    background-color: #3279bb33;
    border-color: #3279bb;
    margin-bottom: 10px;
  }

  .ant-alert-message {
    color: #3279bb;
  }

  .ant-alert-icon svg {
    fill: #3279bb;
  }
`;

function getOverlappingSchedules(schedules: any[]): any[] {
  const result: any[] = [];

  for (let i = 0; i < schedules.length; i++) {
    const current = schedules[i];
    const currentStart = current.start;
    const currentEnd = current.end ?? Infinity;

    for (let j = 0; j < schedules.length; j++) {
      if (i === j) continue;

      const other = schedules[j];
      const otherStart = other.start;
      const otherEnd = other.end ?? Infinity;

      const isOverlap = currentStart <= otherEnd && otherStart <= currentEnd;

      if (isOverlap) {
        if (!result.includes(current)) result.push(current);
        if (!result.includes(other)) result.push(other);
      }
    }
  }

  return result;
}

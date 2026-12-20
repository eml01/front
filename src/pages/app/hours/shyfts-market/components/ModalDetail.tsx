import Tag from '@/pages/app/components/Tag';
import colors from '@/styles/colors';
import { IAttribut } from '@/types/attribut.model';
import { IDepartment } from '@/types/department.model';
import { ISection } from '@/types/section.model';
import { IShift } from '@/types/shift.model';
import { ISkill } from '@/types/skill.model';
import { IUser } from '@/types/user.model';
import { handleError } from '@/utils';
import {
  buildConstraintMessage,
  extractWarningsFromSuccessResponse,
  notifyConstraintWarnings,
} from '@/utils/shiftConstraints';
import { Button, Checkbox, Form, Modal, Table, message, notification } from 'antd';
import axios from 'axios';
import moment from 'moment';
import 'moment-timezone';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { IShyftMarket } from '..';
import { useShiftMarketDetailsTable } from '../hooks';
import { useAppState } from '@/hooks/use-app-state';
import { refetchBadges } from '../helpers';
moment.tz.setDefault('Atlantic/Reykjavik');

export interface IShyftMarketDetail {
  id: string;
  start: number;
  end: number;
  status: string;
  section?: ISection;
  skills: ISkill[];
  attributes: IAttribut[];
  showDimona: boolean;
  users: IUser[];
  count: number;
  count_id?: string;
  changeRequest?: {
    id: string;
    originalRecordId: string;
    originalShiftId: string;
  };
}

interface Props {
  className?: string;
  activeDepartment?: IDepartment;
  shift: IShyftMarket | null;
  onClose: (requestHasPending?: boolean) => void;
  onAssign: () => void;
}

const ModalDetail: React.FC<Props> = ({ className, activeDepartment, shift, onClose, onAssign }) => {
  const { i18n, t } = useTranslation(undefined, { useSuspense: true });
  const { activeSection, activeDepartmentId, users, dispatch } = useAppState();
  const [shiftDetail, setShiftDetail] = useState<IShyftMarketDetail | null>(null);
  const [tags, setTags] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [planned, setPlanned] = useState<any>(null);
  const [loadingPlanned, setLoadingPlanned] = useState<boolean>(false);
  const [form] = Form.useForm();

  useEffect(() => {
    if (shift) {
      let mounted = true;
      const cancelTokenSource = axios.CancelToken.source();
      setLoading(true);

      axios
        .get(`${process.env.REACT_APP_API_URL}/v3/shyfts-market/${shift.id}`, {
          cancelToken: cancelTokenSource.token,
          params: {
            departmentId: activeDepartment?.id,
          },
        })
        .then(({ data }) => {
          if (mounted) {
            setShiftDetail(data);
            setLoading(false);
          }
        })
        .catch((error) => {
          if (axios.isCancel(error)) {
            message.error(t('GLOBAL.AN_ERROR_OCCURRED'));
            console.error(error);
          }
          if (mounted) {
            setLoading(false);
          }
        });
      return () => {
        mounted = false;
        cancelTokenSource.cancel();
      };
    }
  }, [shift]);

  useEffect(() => {
    if (!shift || !shiftDetail) return;
    setLoadingPlanned(true);

    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/shifts`, {
        params: {
          departmentId: activeDepartment?.id,
          sectionId: activeSection,
          startDate: shift.start,
          endDate: shift.end,
          picker: 'day',
        },
      })
      .then(({ data }) => {
        setPlanned(
          data.shifts
            .filter((shift: IShift) => shift.userRecordId != null)
            .filter((shift: IShift) => shift.shyftType == 1)
            .filter((shift: IShift) =>
              moment
                .unix(shift.start!)
                .isBetween(moment.unix(shiftDetail.start), moment.unix(shiftDetail.end), undefined, '[)'),
            ),
        );
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoadingPlanned(false);
      });
  }, [shift, shiftDetail]);

  useEffect(() => {
    form.resetFields();
    if (shiftDetail) {
      const { section, skills, attributes } = shiftDetail;
      const tags = [];
      if (section) {
        tags.push(section);
      }
      if (skills?.length) {
        tags.push(...skills);
      }
      if (attributes?.length) {
        tags.push(...attributes);
      }
      setTags(tags);
    }
    return () => {
      setTags([]);
    };
  }, [shiftDetail]);

  useEffect(() => {
    moment.tz.setDefault('Atlantic/Reykjavik');
    moment.updateLocale(i18n.language, {
      week: {
        dow: 1,
      },
    });
  }, [i18n.language, shiftDetail]);

  const showAssignFailure = (failure: any) => {
    const rows: any[] = Array.isArray(failure?.errors) ? failure.errors : [];
    const title =
      failure?.message === 'USER_ALREADY_BOOKED'
        ? t('SHYFTS_MARKET.ERRORS.USER_ALREADY_BOOKED')
        : failure?.message === 'SHIFT_REJECTED'
        ? t('SHYFTS_MARKET.ERRORS.SHIFT_REJECTED')
        : t('GLOBAL.AN_ERROR_OCCURRED');
    if (rows.length) {
      notification.error({
        message: title,
        description: (
          <ul style={{ paddingLeft: 18, marginBottom: 0 }}>
            {[...new Set(rows.map((row) => buildConstraintMessage(row, t)))].map((text, index) => (
              <li key={index}>{text}</li>
            ))}
          </ul>
        ),
        duration: 8,
      });
    } else {
      message.error(title);
    }
  };

  const onRefetchBadges = () => {
    refetchBadges(
      (data) => {
        dispatch({
          type: 'SET_BADGES',
          payload: data,
        });
      },
      activeDepartmentId,
      activeSection,
    );
  };
      
  const onWantAssign = (user: IUser) => {
    const changeRequest = shiftDetail?.changeRequest;
    const originalUser = changeRequest
      ? users.find((u) => u.recordId === changeRequest.originalRecordId)
      : undefined;
    const baseKey = changeRequest
      ? 'SHYFTS_MARKET.MODAL_ASSIGN_CONFIRMATION_CHANGE_REQUEST'
      : 'SHYFTS_MARKET.MODAL_ASSIGN_CONFIRMATION';

    Modal.confirm({
      title: t(`${baseKey}.TITLE`),
      icon: null,
      width: 560,
      content: t(`${baseKey}.CONTENT`, {
        user: user.displayName,
        originalUser: originalUser?.displayName,
      }),
      cancelText: t('GLOBAL.CANCEL'),
      okText: t(`${baseKey}.CONFIRM_BTN`),
      onOk: () => {
        if (!shift) return;
        return axios
          .patch(
            `${process.env.REACT_APP_API_URL}/v3/shyfts-market/${shift.id}`,
            {
              data: {
                userRecordId: user.recordId,
              },
            },
            {
              params: {
                departmentId: activeDepartment?.id,
              },
              headers: {
                'X-Locale': i18n.language,
              },
            },
          )
          .then(({ data }) => {
            const failures = data?.errors || data?.message?.errors || [];
            if (Array.isArray(failures) && failures.length) {
              showAssignFailure(failures[0]);
              return;
            }
            notifyConstraintWarnings(t, extractWarningsFromSuccessResponse(data));
            onAssign();
            onClose();
            onRefetchBadges();
          })
          .catch((error) => {
            if (error.response?.data?.message) {
              message.error(error.response?.data?.message);
            } else {
              message.error(t('GLOBAL.AN_ERROR_OCCURRED'));
            }
          });
      },
      onCancel: () => {},
    });
  };

  const onWantToRefuse = (user: IUser) => {
    Modal.confirm({
      title: t('SHYFTS_MARKET.MODAL_REFUSE_CONFIRMATION.TITLE'),
      icon: null,
      content: t('SHYFTS_MARKET.MODAL_REFUSE_CONFIRMATION.CONTENT', { user: user.displayName }),
      cancelText: t('GLOBAL.CANCEL'),
      okText: t('SHYFTS_MARKET.MODAL_REFUSE_CONFIRMATION.REFUSE_BTN'),
      okType: 'danger',
      onOk: () => {
        if (!shift) return;
        return axios
          .delete(`${process.env.REACT_APP_API_URL}/v3/shyfts-market/${shift.id}/${user.recordId}`, {
            params: {
              departmentId: activeDepartment?.id,
            },
          })
          .then(({ data }) => {
            // onAssign();
            onClose(data.requestHasPending);
            onRefetchBadges();
          })
          .catch((error) => {
            if (error.response?.data?.message) {
              message.error(error.response?.data?.message);
            } else {
              message.error(t('GLOBAL.AN_ERROR_OCCURRED'));
            }
          });
      },
      onCancel: () => {},
    });
  };

  const onWantAssignMultiple = (users: string[]) => {
    Modal.confirm({
      title: t('SHYFTS_MARKET.MODAL_ASSIGN_MULTI_CONFIRMATION.TITLE'),
      icon: null,
      content: t('SHYFTS_MARKET.MODAL_ASSIGN_MULTI_CONFIRMATION.CONTENT'),
      cancelText: t('GLOBAL.CANCEL'),
      okText: t('SHYFTS_MARKET.MODAL_ASSIGN_MULTI_CONFIRMATION.CONFIRM_BTN'),
      onOk: () => {
        if (!shift) return;
        return axios
          .patch(
            `${process.env.REACT_APP_API_URL}/v3/shyfts-market/${shift.id}`,
            {
              data: {
                userRecordIds: users,
                count_id: shiftDetail?.count_id,
              },
            },
            {
              params: {
                departmentId: activeDepartment?.id,
              },
              headers: {
                'X-Locale': i18n.language,
              },
            },
          )
          .then(({ data }) => {
            const failures = data?.errors || data?.message?.errors || [];
            if (Array.isArray(failures) && failures.length) {
              showAssignFailure(failures[0]);
              return;
            }
            notifyConstraintWarnings(t, extractWarningsFromSuccessResponse(data));
            onAssign();
            onClose();
            onRefetchBadges();
          })
          .catch((error) => {
            if (error.response?.data?.message) {
              message.error(error.response?.data?.message);
            } else {
              message.error(t('GLOBAL.AN_ERROR_OCCURRED'));
            }
          });
      },
      onCancel: () => {},
    });
  };

  const onFinish = async (values: any) => {
    if (values?.users?.length) {
      onWantAssignMultiple(values?.users);
    }
  };

  const { columns, plannedColumns } = useShiftMarketDetailsTable(shiftDetail, onWantAssign, onWantToRefuse);

  return (
    <Modal
      destroyOnClose={true}
      className={className}
      visible={!!shift}
      onCancel={() => onClose(shift?.requestHasPending)}
      width={'80%'}
      title={
        shiftDetail ? (
          <div>
            <h1>
              {moment.unix(shiftDetail.start).format('dddd LL')}{' '}
              {t('GLOBAL.FROM_HOUR_TO_HOUR', {
                hour1: moment.unix(shiftDetail.start).format('HH:mm'),
                hour2: moment.unix(shiftDetail.end).format('HH:mm'),
              }).toLocaleLowerCase()}{' '}
              {`(${shiftDetail?.count || 1})`}
            </h1>
            {tags.map(({ color, name, background }, i) => (
              <Tag key={`shyftMarketDetail__${i}`} size="large" color={color} background={background} name={name} />
            ))}
          </div>
        ) : null
      }
      getContainer={false}
      forceRender
      footer={
        (shiftDetail?.count || 1) > 1
          ? [
              <Button key={1} type="primary" htmlType="submit" onClick={() => form.submit()}>
                {t('SHYFTS_MARKET.MODAL_ASSIGN_MULTI_CONFIRMATION.CONFIRM_BTN')}
              </Button>,
            ]
          : null
      }
    >
      <Form form={form} onFinish={onFinish}>
        <Form.Item name="users">
          <Checkbox.Group
            style={{ width: '100%' }}
            onChange={(values) => {
              if (values?.length > (shiftDetail?.count || 1)) {
                values.pop();
                form.setFieldsValue({ users: values });
              }
            }}
          >
            <Table
              style={{ width: '100%' }}
              loading={loading}
              dataSource={shiftDetail?.users || []}
              columns={columns}
              rowKey="id"
              pagination={false}
              rowClassName={(record: any) => record.selected ? 'assigned-user' : ''}
            />
          </Checkbox.Group>
        </Form.Item>
      </Form>
      <h2>{t('GLOBAL.ALREADY_PLANNED')}</h2>
      <Table loading={loadingPlanned} dataSource={planned} columns={plannedColumns} pagination={false} />
    </Modal>
  );
};

export default styled(ModalDetail)`
  .green {
    font-size: 34px;
    cursor: pointer;
    color: ${colors.green};
  }

  .red {
    font-size: 34px;
    cursor: pointer;
    color: ${colors.red};
  }

  .white {
    cursor: pointer;
    color: white;
  }

  .ant-checkbox-inner {
    border-color: ${colors.blue};
  }

  .assigned-user > td {
    background-color: ${colors.greenLight};
  }

  .assigned-user:hover > td {
    background-color: ${colors.greenLight} !important;
  }
`;

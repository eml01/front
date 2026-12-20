import TableView from '@/layouts/TableView';
import AppContext from '@/pages/app/context';
import Constraints from '@/pages/app/components/Constraints';
import colors from '@/styles/colors';
import { Constraint } from '@/types/constraint.model';
import { IAvailableUser } from '@/types/swap-shift/available-user.model';
import { ISwapShiftFilter } from '@/types/swap-shift/filter.model';
import { ISwapShift } from '@/types/swap-shift/swap-shift.model';
import { useWindowSize } from '@/hooks/use-window-size';
import {
  extractWarningsFromSuccessResponse,
  hasBlockingConstraint,
  notifyConstraintWarnings,
} from '@/utils/shiftConstraints';
import { Button, List, Modal, Select, Table } from 'antd';
import { SelectValue } from 'antd/es/select';
import axios from 'axios';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { useShiftSwapDetailTable } from '../hooks';

interface Props {
  className?: string;
  filter: ISwapShiftFilter;
  swapShifts: ISwapShift[];
  setSwapShifts: React.Dispatch<React.SetStateAction<ISwapShift[]>>;
  swapShift: ISwapShift;
  visible: boolean;
  setVisible: React.Dispatch<React.SetStateAction<boolean>>;
}

const ModalSwapShiftDetails: React.FC<Props> = ({
  className,
  filter,
  swapShifts,
  setSwapShifts,
  swapShift,
  visible,
  setVisible,
}) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);
   const { windowSize } = useWindowSize();
  const [availableUsers, setAvailableUsers] = useState<IAvailableUser[]>([]);
  const [availableUsersLoading, setAvailableUsersLoading] = useState<boolean>(false);
  const [approveLoading, setApproveLoading] = useState<boolean>(false);
  const [activeUser, setActiveUser] = useState<SelectValue | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [validationRows, setValidationRows] = useState<Constraint[]>([]);
  const [showErrorsModal, setShowErrorsModal] = useState<boolean>(false);

  const showValidationErrors = (err: any) => {
    const responseErrors = err.response?.data?.errors;
    if (!responseErrors) return;
    const { validation, ...headlines } = responseErrors;
    setErrors(Object.values(headlines).flat(1) as string[]);
    setValidationRows(Array.isArray(validation) ? validation : []);
    setShowErrorsModal(true);
  };

  const approved = swapShift.swapShift.users.find((user) => user.admin_approved_at);

  useEffect(() => {
    let mounted = true;
    const cancelTokenSource = axios.CancelToken.source();

    if (mounted) {
      setAvailableUsersLoading(true);
      const { id, start, end } = swapShift.shift;
      axios
        .get(`${process.env.REACT_APP_API_URL}/v3/operations/get-users`, {
          params: {
            departmentId: activeDepartmentId,
            start,
            end,
            constraintWarnings: 1,
          },
          cancelToken: cancelTokenSource.token,
        })
        .then(({ data }) => {
          const res = data.filter(
            (el: any) =>
              el.constraints == undefined ||
              (el.constraints.available !== false && !hasBlockingConstraint(el.constraints.message)),
          );
          setAvailableUsers(res);
          setAvailableUsersLoading(false);
        })
        .catch((error) => {
          setAvailableUsersLoading(false);
          console.log(error);
        });
    }

    return () => {
      mounted = false;
    };
  }, []);

  const onApprove = (swapShiftRequestId: string) => {
    setApproveLoading(true);
    const cancelTokenSource = axios.CancelToken.source();
    axios
      .patch(
        `${process.env.REACT_APP_API_URL}/v3/swap-shift/${swapShift.swapShift.id}/user-request/${swapShiftRequestId}/accept`,
        null,
        {
          params: {
            departmentId: activeDepartmentId,
          },
          cancelToken: cancelTokenSource.token,
        },
      )
      .then(({ data }) => {
        notifyConstraintWarnings(t, extractWarningsFromSuccessResponse(data));
        setVisible(false);
        setSwapShifts(swapShifts.filter((ss: ISwapShift) => ss.swapShift.id !== swapShift.swapShift.id));
        setApproveLoading(false);
      })
      .catch((err) => {
        console.log(err);
        setApproveLoading(false);
        showValidationErrors(err);
      });
  };

  const onOk = () => {
    setVisible(false);
  };

  const onCancel = () => {
    setVisible(false);
  };

  const onAssignUser = () => {
    const cancelTokenSource = axios.CancelToken.source();
    axios
      .patch(
        `${process.env.REACT_APP_API_URL}/v3/swap-shift/${swapShift.swapShift.id}/force-user`,
        {
          recordId: activeUser,
        },
        {
          params: {
            departmentId: activeDepartmentId,
          },
          cancelToken: cancelTokenSource.token,
        },
      )
      .then(({ data }) => {
        notifyConstraintWarnings(t, extractWarningsFromSuccessResponse(data));
        setVisible(false);
        setSwapShifts(swapShifts.filter((ss: ISwapShift) => ss.swapShift.id !== swapShift.swapShift.id));
        setApproveLoading(false);
      })
      .catch((err) => {
        console.log(err);
        showValidationErrors(err);
      });
  };

  const onErrorsOk = () => {
    setShowErrorsModal(false);
  };

  const onErrorsCancel = () => {
    setShowErrorsModal(false);
  };

  const { columns } = useShiftSwapDetailTable(swapShift, approved, approveLoading, onApprove);

  return (
    <Modal
      className={className}
      visible={visible}
      onOk={onOk}
      onCancel={onCancel}
      title={t('SWAP_SHIFT.MODAL_DETAILS.TITLE')}
      width={windowSize.innerWidth > 1000 ? 1000 : '100%'}
      footer={null}
    >
      <Modal
        forceRender={true}
        destroyOnClose={true}
        visible={showErrorsModal}
        className={'modal-danger'}
        title={t('SWAP_SHIFT.APPROVE_ERROR')}
        onOk={onErrorsOk}
        onCancel={onErrorsCancel}
        footer={[
          <Button key="back" onClick={onErrorsCancel}>
            {t('GLOBAL.OK')}
          </Button>,
        ]}
        style={{ zIndex: 999 }}
        bodyStyle={{ zIndex: 999 }}
        maskStyle={{ zIndex: 999 }}
      >
        <List
          dataSource={errors}
          renderItem={(item) => (
            <List.Item>
              <p>{item}</p>
            </List.Item>
          )}
        />
        {!!validationRows.length && <Constraints message={validationRows} />}
      </Modal>
      <TableView>
        <Table
          dataSource={swapShift.swapShift.users}
          columns={columns}
          pagination={{ position: ['bottomCenter'], hideOnSinglePage: true }}
        />

        {!approved && (filter === 'PENDING' || (filter === 'ALL' && swapShift.swapShift.active)) && (
          <div className="available-users-container">
            <h4>{t('SWAP_SHIFT.MODAL_DETAILS.SELECT_DIFFERENT_USER_PLACEHOLDER')}</h4>
            <Select
              className="available-users-dropdown"
              size="large"
              placeholder={t('SWAP_SHIFT.MODAL_DETAILS.SELECT_DIFFERENT_USER_PLACEHOLDER')}
              loading={availableUsersLoading}
              onChange={(value) => setActiveUser(value)}
              optionFilterProp="children"
              showSearch
              filterOption={(input, option) => option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
            >
              {availableUsers.map((user) => (
                <Select.Option value={user.recordId}>{user.displayName}</Select.Option>
              ))}
            </Select>
            <Button size="large" type="primary" onClick={onAssignUser}>
              {t('SWAP_SHIFT.ASSIGN_USER')}
            </Button>
          </div>
        )}
      </TableView>
    </Modal>
  );
};

export default styled(ModalSwapShiftDetails)`
  .badge {
    display: inline-block;
    padding: 3px 10px;
    border-radius: 10px;
    color: #fff;
  }

  .admin-approved {
    background-color: ${colors.green};
  }

  .user-waiting,
  .user-not-replied {
    background-color: ${colors.orange};
  }

  .user-approved {
    background-color: ${colors.green};
  }

  .user-denied {
    background-color: ${colors.redDark};
  }

  .available-users-container {
    display: flex;
    align-items: center;
    margin-top: 25px;
    gap: 25px;

    h4 {
      margin: 0;
    }

    .available-users-dropdown {
      width: 50%;
    }
  }
`;

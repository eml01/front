import AppContext from '@/pages/app/context';
import { monthResultEntryMessage } from '@/utils/shiftConstraints';
import { Button, Checkbox, Modal, message } from 'antd';
import axios, { CancelTokenSource } from 'axios';
import React, { Dispatch, useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { batch, useDispatch, useSelector } from 'react-redux';
import styled from 'styled-components';
import { ActionType, updateShiftsAndContextWithShiftResponse } from '../../redux/actions';
import { InitialStateType } from '../../redux/store';

interface Props {
  className?: string;
  visible: boolean;
}

const ModalShiftsToReplace: React.FC<Props> = ({ className, visible }) => {
  const { t } = useTranslation();
  const dispatch: Dispatch<ActionType> = useDispatch();
  const {
    state: { activeDepartmentId, activeDepartment, activeSection, skills, userCategories },
  } = useContext(AppContext);
  const {
    monthly_shifts_to_replace,
    picker,
    monthly_shifts_to_replace_shift_block,
    startDate,
    endDate,
    filteredShiftsByUsers,
    usersMap,
  } = useSelector(
    ({
      monthly_shifts_to_replace,
      picker,
      monthly_shifts_to_replace_shift_block,
      startDate,
      endDate,
      filteredShiftsByUsers,
      usersMap,
    }: InitialStateType) => ({
      monthly_shifts_to_replace,
      monthly_shifts_to_replace_shift_block,
      startDate,
      endDate,
      picker,
      filteredShiftsByUsers,
      usersMap,
    }),
  );
  const [sameValues, setSameValues] = useState(false);
  const [autoApprove, setAutoApprove] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setSameValues(false);
    setAutoApprove(false);
  }, []);

  const onOk = () => {
    setLoading(true);
    dispatch({
      type: 'SET_LOADING',
      payload: true,
    });
    dispatch({
      type: 'SET_LOADING_ELEMENTS',
      payload: monthly_shifts_to_replace,
    });
    const cancel_token_source: CancelTokenSource = axios.CancelToken.source();
    axios
      .patch(
        `${process.env.REACT_APP_API_URL}/v3/shifts/month`,
        {
          shift_block_id: monthly_shifts_to_replace_shift_block,
          shifts: monthly_shifts_to_replace,
          sameValues,
        },
        {
          cancelToken: cancel_token_source.token,
          params: {
            departmentId: activeDepartmentId,
            picker: 'month',
            startDate: startDate.unix(),
            endDate: endDate.unix(),
          },
        },
      )
      .then((res) => {
        if (res.data.result && Object.keys(res.data.result).length) {
          Modal.info({
            className: 'modal-constraints',
            title: t('SCHEDULE.CONSTRAINTS.TITLE'),
            icon: null,
            content: (
              <ul>
                {Object.entries(res.data.result).map(([recordId, entries]: [string, any]) => (
                  <li key={recordId}>
                    <div>{usersMap.get(recordId)?.displayName}</div>
                    <ul>
                      {(entries as any[]).map((entry, index) => (
                        <li key={index}>{monthResultEntryMessage(entry, t)}</li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            ),
            okText: t('GLOBAL.OK'),
            okType: 'default',
          });
        }
        axios
          .post(`${process.env.REACT_APP_API_URL}/v3/operations/publish-shifts`, {
            shiftIds: monthly_shifts_to_replace,
            departmentId: activeDepartmentId,
            sectionId: activeSection ? activeSection : undefined,
            users: filteredShiftsByUsers.map((user) => user.user.recordId).filter((user) => user != null),
          })
          .then(() => {
            batch(() => {
              dispatch({
                type: 'UPDATE_SHIFTS',
                payload: {
                  newShiftsDifferences: monthly_shifts_to_replace!.map((id) => ({
                    id,
                    approved: true,
                  })),
                },
              });
              dispatch({
                type: 'UPDATE_FILTERED_SHIFTS',
                payload: { department: activeDepartment },
              });
            });
          })
          .catch((error) => {
            console.error(error);
            message.error(t('SHIFTS.MODAL_PUBLISH_SHIFTS.MESSAGE_PUBLICATION_ERROR'));
          });
        updateShiftsAndContextWithShiftResponse(dispatch, res, {
          department: activeDepartment!,
          picker,
          startDate,
          endDate,
          activeSection,
          skills,
          userStatus: userCategories,
        });
        setLoading(false);
        dispatch({
          type: 'SET_LOADING',
          payload: false,
        });
        dispatch({
          type: 'SET_MONTHLY_SHIFTS_TO_REPLACE',
          payload: null,
        });
        dispatch({
          type: 'SET_LOADING_ELEMENTS',
          payload: null,
        });
        dispatch({
          type: 'SET_SELECTED_SHIFTS_ON_SHIFT_KEY',
          payload: null,
        });
        dispatch({
          type: 'SET_MONTHLY_SELECTED_ELEMENTS',
          payload: [],
        });
        dispatch({
          type: 'SET_MONTHLY_SELECTING_ELEMENTS',
          payload: false,
        });
      });
  };

  const onChange = () => {
    setSameValues(!sameValues);
  };

  const onChangeAutoApprove = () => {
    setAutoApprove(!autoApprove);
  };

  const onCancel = () => {
    setLoading(false);
    dispatch({
      type: 'SET_MONTHLY_SHIFTS_TO_REPLACE',
      payload: null,
    });
  };

  return (
    <Modal
      className={className}
      visible={visible}
      onOk={onOk}
      onCancel={onCancel}
      footer={[
        <Button key="back" onClick={onCancel}>
          {t('GLOBAL.CANCEL')}
        </Button>,
        <Button key="submit" type="primary" loading={loading} onClick={onOk}>
          {t('GLOBAL.SEND')}
        </Button>,
      ]}
    >
      <p>{t('SCHEDULE.MONTHLY_VIEW.SHIFTS_TO_REPLACE_CONTENT')}</p>
      <Checkbox className="checkbox" onChange={onChange}>
        {t('SCHEDULE.MONTHLY_VIEW.SHIFTS_TO_REPLACE_CHECKBOX')}
      </Checkbox>
      <Checkbox className="checkbox" onChange={onChangeAutoApprove}>
        {t('SCHEDULE.MONTHLY_VIEW.AUTO_APPROVE')}
      </Checkbox>
    </Modal>
  );
};

export default styled(ModalShiftsToReplace)`
  .checkbox {
    margin: 5px 0;
  }
`;

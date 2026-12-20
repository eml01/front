import Constraints from '@/pages/app/components/Constraints';
import AppContext from '@/pages/app/context';
import {
  allConstraints,
  extractValidationErrorsFromBatchEntry,
  extractValidationErrorsFromResponseData,
  extractWarningsFromSuccessResponse,
  isForceableConstraints,
  notifyConstraintWarnings,
  withForceConfirmation,
} from '@/utils/shiftConstraints';
import { pasteShiftDates } from '@/utils';
import { ServicePeriod } from '@/pages/app/settings/types/service-periods.types';
import Colors from '@/styles/colors';
import { IShift } from '@/types/shift.model';
import { Dropdown, Menu, Modal } from 'antd';
import axios from 'axios';
import { isNull, isUndefined } from 'lodash';
import moment from 'moment';
import { MenuInfo } from 'rc-menu/lib/interface';
import React, { Dispatch, useContext, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { shallowEqual, useDispatch, useSelector } from 'react-redux';
import styled from 'styled-components';
import { ActionType, updateShiftsAndContextWithShiftResponse } from '../redux/actions';
import { InitialStateType } from '../redux/store';
import { useRefetchShiftTags } from '@/pages/app/components/hooks';

const RightClickMenu: React.FC<{ shift: IShift; close: () => void; servicePeriod?: ServicePeriod }> = ({
  shift,
  servicePeriod,
  close,
}) => {
  const {
    state: { activeDepartmentId, activeSection, activeDepartment, skills, userCategories },
  } = useContext(AppContext);
  const { t } = useTranslation(undefined, { useSuspense: false });
  const refetchShiftTags = useRefetchShiftTags();
  const hoursDispatch: Dispatch<ActionType> = useDispatch();
  const { clipboardHistory, startDate, endDate, picker, pasteMultipleFreeShiftsVisible } = useSelector(
    ({ clipboardHistory, startDate, endDate, picker, pasteMultipleFreeShiftsVisible }: InitialStateType) => ({
      clipboardHistory,
      startDate,
      endDate,
      picker,
      pasteMultipleFreeShiftsVisible,
    }),
    shallowEqual,
  );

  const handlePasteShift = (e: MenuInfo) => {
    const { id, start, end, userRecordId: shiftUserRecordId, count } = clipboardHistory!.shifts[0];
    const { timestamp, userRecordId } = shift;

    if (id) {
      const shift = document.getElementById(id);
      shift?.classList.add('optimistic');
    }

    let axiosResponse;
    if (picker === 'day') {
      const differenceInHours = moment.unix(timestamp!).diff(moment.unix(start!), 'hour');
      axiosResponse = axios.post(
        `${process.env.REACT_APP_API_URL}/v3/shifts`,
        {
          shifts: [
            {
              id,
              ...pasteShiftDates(start!, end!, moment.unix(start!).add(differenceInHours, 'hours').unix()),
              userRecordId,
            },
          ],
        },
        {
          params: {
            picker,
            startDate: startDate.unix(),
            endDate: endDate.unix(),
            departmentId: activeDepartmentId,
            sectionId: activeSection,
          },
        },
      );
    } else if (servicePeriod && picker === 'services') {
      const differenceInHours = moment.unix(timestamp!).diff(moment.unix(start!), 'hour');
      const [startHours, startMinutes] = servicePeriod.start.split(':').map(Number);
      const [endHours, endMinutes] = servicePeriod.end.split(':').map(Number);
      const newStart = moment
        .unix(start!)
        .add(differenceInHours, 'hours')
        .set({ hour: startHours, minute: startMinutes })
        .unix();
      let newEnd = moment.unix(newStart).set({ hour: endHours, minute: endMinutes }).unix();
      if (newEnd <= newStart) {
        newEnd += 86400;
      }
      axiosResponse = axios.post(
        `${process.env.REACT_APP_API_URL}/v3/shifts`,
        {
          shifts: [
            {
              id,
              start: newStart,
              end: newEnd,
            },
          ],
        },
        {
          params: {
            picker,
            startDate: startDate.unix(),
            endDate: endDate.unix(),
            departmentId: activeDepartmentId,
            sectionId: activeSection,
          },
        },
      );
    } else {
      if (count && count > 1) {
        close();
        if (id) {
          const shift = document.getElementById(id);
          shift?.classList.remove('optimistic');
        }

        hoursDispatch({
          type: 'SET_FREE_SHIFT_TO_PASTE_MULTIPLE',
          payload: shift,
        });

        hoursDispatch({
          type: 'SET_PASTE_MULTIPLE_FREE_SHIFTS_MODAL_VISIBLE',
          payload: true,
        });
      } else {
        const differenceInDays = moment(timestamp).diff(moment.unix(start!).startOf('day'), 'days');
        axiosResponse = axios.post(
          `${process.env.REACT_APP_API_URL}/v3/shifts`,
          {
            shifts: [
              {
                id,
                ...pasteShiftDates(start!, end!, moment.unix(start!).add(differenceInDays, 'day').unix()),
                userRecordId,
              },
            ],
          },
          {
            params: {
              picker,
              startDate: startDate.unix(),
              endDate: endDate.unix(),
              departmentId: activeDepartmentId,
              sectionId: activeSection,
            },
          },
        );
      }
    }

    if (axiosResponse) {
      axiosResponse
        .then((response) => {
          refetchShiftTags(startDate.format('YYYY-MM-DD'), endDate.format('YYYY-MM-DD'));
          updateShiftsAndContextWithShiftResponse(hoursDispatch, response, {
            department: activeDepartment!,
            picker,
            startDate,
            endDate,
            activeSection,
            skills,
            userStatus: userCategories,
          });
          notifyConstraintWarnings(t, extractWarningsFromSuccessResponse(response.data));
          const { totalErrors = 0 } = response.data.message;
          if (totalErrors) {
            const firstEntry = response.data.message.error?.[0];
            const groups = extractValidationErrorsFromBatchEntry(firstEntry);
            const constraints = allConstraints(groups);
            if (!isForceableConstraints(groups)) {
              Modal.info({
                className: 'modal-constraints',
                icon: null,
                title: t('SCHEDULE.CONSTRAINTS.TITLE'),
                content: <Constraints message={constraints} />,
                okText: t('GLOBAL.OK'),
                okType: 'default',
              });
              return;
            }
            Modal.confirm({
              className: 'modal-constraints',
              icon: null,
              title: t('SCHEDULE.CONSTRAINTS.TITLE'),
              content: <Constraints message={constraints} />,
              cancelText: t('GLOBAL.CANCEL'),
              okText: t('GLOBAL.SAVE'),
              onOk: withForceConfirmation(t, constraints.length, () => {
                axios({
                  method: response.config.method,
                  url: response.config.url,
                  data: {
                    ...JSON.parse(response.config.data),
                    force: true,
                  },
                  params: {
                    picker,
                    startDate: startDate.unix(),
                    endDate: endDate.unix(),
                    departmentId: activeDepartmentId,
                    sectionId: activeSection,
                  },
                })
                  .then((response) => {
                    refetchShiftTags(startDate.format('YYYY-MM-DD'), endDate.format('YYYY-MM-DD'));
                    updateShiftsAndContextWithShiftResponse(hoursDispatch, response, {
                      department: activeDepartment!,
                      picker,
                      startDate,
                      endDate,
                      activeSection,
                      skills,
                      userStatus: userCategories,
                    });
                    if (id) {
                      const shift = document.getElementById(id);
                      shift?.classList.remove('optimistic');
                    }
                  })
                  .catch((err) => {
                    if (err?.response?.status === 409) {
                      Modal.info({
                        className: 'modal-constraints',
                        icon: null,
                        title: t('SCHEDULE.CONSTRAINTS.TITLE'),
                        content: (
                          <Constraints
                            message={allConstraints(extractValidationErrorsFromResponseData(err.response?.data))}
                          />
                        ),
                        okText: t('GLOBAL.OK'),
                        okType: 'default',
                      });
                    }
                    if (id) {
                      const shift = document.getElementById(id);
                      shift?.classList.remove('optimistic');
                    }
                    console.error(err);
                  });
              }),
            });
          }
        })
        .catch((error) => {
          console.error(error);
        })
        .finally(() => {
          if (id) {
            const shift = document.getElementById(id);
            shift?.classList.remove('optimistic');
          }
        });
    }

    e.domEvent.stopPropagation();
  };

  return (
    <Menu>
      <Menu.Item key="0" onClick={handlePasteShift} disabled={!clipboardHistory?.shifts.length}>
        {picker == 'services' && t('SCHEDULE.MONTHLY_VIEW.PASTE_SHIFT')}
        {shift.userRecordId && picker != 'services' && t('SCHEDULE.PASTE_FOR_THIS_USER')}
        {isNull(shift.userRecordId) && picker !== 'services' && t('SCHEDULE.PASTE_AS_FREE_SHIFT')}
      </Menu.Item>
    </Menu>
  );
};

interface Props {
  className?: string;
  size: 'small' | 'large';
  shift: IShift;
  style?: React.CSSProperties;
  servicePeriod?: ServicePeriod;
  /** Journee figee par le verrou de paie : aucun ajout, curseur interdit. */
  locked?: boolean;
}

const AddShift: React.FC<Props> = ({ className, size, shift, servicePeriod, style, locked: lockedProp }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const clipboardHistory = useSelector((store: InitialStateType) => store.clipboardHistory);
  const days = useSelector((store: InitialStateType) => store.days);
  const hoursDispatch: Dispatch<ActionType> = useDispatch();
  const [rightClickMenuVisible, setRightClickMenuVisible] = useState<boolean>(false);

  /**
   * Journee figee par le verrou de paie. La case vide n'a pas de shift a
   * interroger, on lit donc l'etat de la journee que l'API renvoie deja, plutot
   * que de faire descendre un drapeau a travers chaque vue.
   */
  const dayKey = moment.unix(shift.timestamp ?? shift.start ?? 0).format('YYYY-MM-DD');
  const locked = lockedProp ?? days?.some((day) => day.date_string === dayKey && day.payrollLocked) ?? false;

  const onClick = () => {
    if (locked) return;

    hoursDispatch({
      type: 'SET_SELECTED_SHIFT',
      payload: shift,
    });
    hoursDispatch({
      type: 'SET_SHIFT_DRAWER_VISIBLE',
      payload: true,
    });
  };

  if (locked) {
    // La case reste vide : pas de bouton, pas de menu, pas de collage, juste un
    // curseur interdit.
    return <div className={`${className} locked`} style={style} title="Période verrouillée pour la paie" />;
  }

  if (!isUndefined(shift.userRecordId) && clipboardHistory?.shifts.length === 1) {
    return (
      <div className={className} style={style}>
        <Dropdown
          overlay={() => (
            <RightClickMenu
              shift={shift}
              close={() => {
                setRightClickMenuVisible(false);
              }}
              servicePeriod={servicePeriod}
            />
          )}
          trigger={['contextMenu']}
          visible={rightClickMenuVisible}
          onVisibleChange={(e) => {
            setRightClickMenuVisible(e);
          }}
        >
          <button onClick={onClick}>
            <i>+</i> {size !== 'small' && <span>{t('SCHEDULE.ADD_SHIFT')}</span>}
          </button>
        </Dropdown>
      </div>
    );
  } else {
    return (
      <div className={className} style={style}>
        <button onClick={onClick}>
          <i>+</i> {size !== 'small' && <span>{t('SCHEDULE.ADD_SHIFT')}</span>}
        </button>
      </div>
    );
  }
};

const AddShiftStyled = styled(AddShift)`
  display: flex;
  opacity: 0;
  height: 100%;
  width: 100%;
  position: relative;

  /* La case reste vide mais le survol dit que c'est interdit. */
  &.locked {
    opacity: 1;
    cursor: not-allowed;
  }

  @media print {
    display: none !important;
  }

  &:hover {
    opacity: 1;
    button {
      position: relative;
    }
  }

  button {
    position: absolute;
    display: flex;
    border: 1px dashed ${Colors.green};
    border-radius: 5px;
    background: white;
    align-items: center;
    justify-content: center;
    color: ${Colors.green};
    width: 100%;
    height: 100%;

    i {
      font-style: normal;
    }
  }
`;

export default AddShiftStyled;

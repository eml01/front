import { UpdateProIcon } from '@/components/custom-icons';
import Icon from '@/components/icon/Icon';
import AppContext from '@/pages/app/context';
import { useSyncShiftsWithUpdatePro } from '@/pages/app/hours/manage/hooks';
import colors from '@/styles/colors';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { IShift } from '@/types/shift.model';
import { getCoveringDimona, handleError, hasFeature } from '@/utils';
import { isRandstadShift } from '@/utils/randstadShift';
import { faPeopleArrows } from '@fortawesome/free-solid-svg-icons';
import { Menu, message } from 'antd';
import axios from 'axios';
import moment from 'moment';
import { MenuInfo } from 'rc-menu/lib/interface';
import React, { Dispatch, useContext, useEffect, useState } from 'react';
import { createGlobalStyle } from 'styled-components';

const AyPcSubmenuStyle = createGlobalStyle`
  .ay-pc-submenu .ant-menu-item {
    height: auto;
    line-height: 1.4;
    margin: 0 !important;
    padding-top: 6px;
    padding-bottom: 6px;
  }
`;
import { useTranslation } from 'react-i18next';
import { shallowEqual, useDispatch, useSelector } from 'react-redux';
import { useHistory } from 'react-router-dom';
import { ActionType, copyShifts } from '../redux/actions';
import { InitialStateType } from '../redux/store';

interface Props {
  shift: IShift;
  close: () => void;
  closeMonthRightMenu?: () => void;
}

const ShiftRightClickMenu: React.FC<Props> = ({ shift, close, closeMonthRightMenu }) => {
  const history = useHistory();
  const { t, i18n } = useTranslation(undefined, { useSuspense: true });
  const hoursDispatch: Dispatch<ActionType> = useDispatch();
  const {
    state: { features, featuresContext, activeDepartment, users, inactiveUsers },
  } = useContext(AppContext);
  const { syncShiftsWithUpdatePro } = useSyncShiftsWithUpdatePro(() => {
    message.success(t('schedule.update-pro.shift-synced-with-update-pro'));
  });

  // Neither the assign list nor the replacement scoring knows about Randstad: both rank
  // or list the account's own employees, and picking anyone but a linked talent releases
  // the order behind the planner's back. The worker on a Randstad shift is changed in the
  // shift drawer, where the picker is the talent pool.
  const shiftIsRandstad = isRandstadShift(shift, features, [...users, ...inactiveUsers]);

  const aiGradient = 'linear-gradient(135deg, #6a82fb 0%, #fc5c7d 100%)';
  const aiLabelStyle: React.CSSProperties = {
    fontWeight: 700,
    background: aiGradient,
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
    color: 'transparent',
    display: 'inline-block',
  };

  const [modalErrorVisible, setModalErrorVisible] = useState<boolean>(false);
  const [errors, setErrors] = useState<any>({});

  const {
    usersMap,
    selectedShifts,
    assignModalVisible,
    addOccurrencesModalVisible,
    selected_shifts_on_shift_key,
    picker,
    ayShiftIds,
    scheduleDimonas,
    updateProShiftIds,
    updateProFailedShiftIds,
  } = useSelector(
    ({
      usersMap,
      shiftsMap,
      assignModalVisible,
      addOccurrencesModalVisible,
      selectedShifts,
      selected_shifts_on_shift_key,
      picker,
      ayShiftIds,
      scheduleDimonas,
      updateProShiftIds,
      updateProFailedShiftIds,
    }: InitialStateType) => ({
      usersMap,
      assignModalVisible,
      addOccurrencesModalVisible,
      shiftsMap,
      selectedShifts,
      selected_shifts_on_shift_key,
      picker,
      ayShiftIds,
      scheduleDimonas,
      updateProShiftIds,
      updateProFailedShiftIds,
    }),
    shallowEqual,
  );

  const aySynced = shift.id && ayShiftIds ? ayShiftIds.includes(shift.id) : false;
  // updateProShiftIds holds every shift with a sync row, failures included, so it cannot stand for
  // "already synced" on its own — a failed shift must still be offered a re-sync.
  const updateProSynced =
    !!shift.id && !!updateProShiftIds?.includes(shift.id) && !updateProFailedShiftIds?.includes(shift.id);
  const user = shift.userRecordId ? usersMap.get(shift.userRecordId) : null;

  const dimona = user ? getCoveringDimona(scheduleDimonas || [], user.mainId!, shift) : null;

  // AbsoluteYou per-shift PC override
  const isAyShift = !!(hasFeature(features, FeatureSlug.ABSOLUTE_YOU) || activeDepartment?.ay_core);
  const [ayPcs, setAyPcs] = useState<any[]>([]);

  useEffect(() => {
    if (!isAyShift || !user?.ay_sync || !shift.userRecordId) {
      setAyPcs([]);
      return;
    }
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/ay/user/${shift.userRecordId}`, {
        params: { departmentId: activeDepartment?.id },
      })
      .then(({ data }) => setAyPcs(Array.isArray(data?.pcs) ? data.pcs : []))
      .catch(() => setAyPcs([]));
  }, [isAyShift, user?.ay_sync, shift.userRecordId, activeDepartment?.id]);

  const onSelectAyPc = (e: MenuInfo, pc: any) => {
    e.domEvent.stopPropagation();
    close();
    const pcId = String(pc.pc_id);
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/ay/shift-pc`,
        {},
        {
          params: {
            departmentId: shift.departmentId || activeDepartment?.id,
            shiftId: shift.id,
            pc_id: pcId,
          },
        },
      )
      .then(() => {
        hoursDispatch({ type: 'TRIGGER_AY_PC_REFRESH' });
        message.success(t('USERS.AY_PC_UPDATED'));
      })
      .catch((error) => handleError(error));
  };

  // Handlers
  const handleDeleteShift = (e: MenuInfo) => {
    e.domEvent.stopPropagation();
    if (picker == 'month' && selected_shifts_on_shift_key && selected_shifts_on_shift_key.length > 0) {
      hoursDispatch({
        type: 'SET_SHIFT_IDS_TO_DELETE',
        payload: selected_shifts_on_shift_key!.map((el: IShift) => el!.id as string),
      });
    } else {
      hoursDispatch({
        type: 'SET_SHIFT_IDS_TO_DELETE',
        payload: [shift.id!],
      });
    }
    close();
    if (closeMonthRightMenu) {
      closeMonthRightMenu();
    }
  };

  const handleCopyShift = (e: MenuInfo) => {
    e.domEvent.stopPropagation();
    copyShifts(hoursDispatch, {
      ids: [shift.id!],
    });
    close();
    if (closeMonthRightMenu) {
      closeMonthRightMenu();
    }
  };

  const handleApproveShift = (e: MenuInfo) => {
    e.domEvent.stopPropagation();
    hoursDispatch({ type: 'SET_SHIFT_IDS_TO_PUBLISH', payload: [shift.id!] });
    close();
    if (closeMonthRightMenu) {
      closeMonthRightMenu();
    }
  };

  const handleCreateDimona = (e: MenuInfo) => {
    e.domEvent.stopPropagation();
    const { start, end, userRecordId } = shift;
    const duration = moment.duration(moment.unix(end!).diff(moment.unix(start!)));
    const durationAsHours = duration.asHours();
    const user = usersMap.get(userRecordId!);
    if (user) {
      hoursDispatch({
        type: 'SET_NEW_DIMONA',
        payload: {
          user: {
            displayName: user.displayName!,
            recordId: user.recordId!,
          },
          startingDate: shift.start!,
          endingDate: shift.end!,
          plannedHoursNbr: durationAsHours,
        },
      });
    }
    close();
    if (closeMonthRightMenu) {
      closeMonthRightMenu();
    }
  };

  const handleCreateContract = (e: MenuInfo) => {
    e.domEvent.stopPropagation();
    const { start, end, userRecordId, price } = shift;
    const duration = moment.duration(moment.unix(end!).diff(moment.unix(start!)));
    const durationAsHours = duration.asHours();

    history.push('/app/documents/contracts/new', {
      userRecordId: userRecordId,
      start: start,
      end: end,
      salaryPeriod: 'hours',
      weekHours: durationAsHours,
      weekDays: 1,
      maxDailyHours: Math.ceil(durationAsHours),
      comingFrom: 'SHIFT_RIGHT_CLICK',
      salaryAmountGross: price,
    });
    close();
    if (closeMonthRightMenu) {
      closeMonthRightMenu();
    }
  };

  const handleMassEdition = (e: MenuInfo) => {
    e.domEvent.stopPropagation();
    hoursDispatch({
      type: 'SET_MULTIPLE_SHIFTS_DRAWER_VISIBLE',
      payload: true,
    });
    close();
    if (closeMonthRightMenu) {
      closeMonthRightMenu();
    }
  };

  const setAssignModalVisible = () => {
    close();
    if (closeMonthRightMenu) {
      closeMonthRightMenu();
    }
    hoursDispatch({
      type: 'SET_ASSIGN_MODAL_VISIBLE',
      payload: !assignModalVisible,
    });
  };

  const handleAddOccurrences = (e: MenuInfo) => {
    e.domEvent.stopPropagation();
    close();
    if (closeMonthRightMenu) {
      closeMonthRightMenu();
    }
    hoursDispatch({
      type: 'SET_ADD_OCCURRENCES_MODAL_VISIBLE',
      payload: !addOccurrencesModalVisible,
    });
    hoursDispatch({
      type: 'SET_SHIFT_TO_ADD_OCCURRENCES',
      payload: shift,
    });
  };

  const onUpdateProSync = (e: MenuInfo) => {
    e.domEvent.stopPropagation();
    e.domEvent.preventDefault();
    close();

    syncShiftsWithUpdatePro([shift.id!]);
  };

  const handleFindReplacement = (e: MenuInfo) => {
    e.domEvent.stopPropagation();
    e.domEvent.preventDefault();
    close();
    if (closeMonthRightMenu) {
      closeMonthRightMenu();
    }
    hoursDispatch({
      type: 'SET_SELECTED_SHIFT',
      payload: shift,
    });
    hoursDispatch({
      type: 'SET_FIND_REPLACEMENT_DRAWER_VISIBLE',
      payload: true,
    });
  };

  const onAySync = (e: MenuInfo) => {
    e.domEvent.stopPropagation();
    e.domEvent.preventDefault();
    close();

    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/ay/sync-shift`,
        {},
        {
          params: {
            departmentId: activeDepartment?.id,
            shiftId: shift.id,
          },
        },
      )
      .then(({ data }) => {
        message.success(t('SHIFTS.AY_SYNCED'));
        hoursDispatch({
          type: 'SET_SELECTED_SHIFTS',
          payload: [],
        });
      })
      .catch((error) => {
        if (error && error.response && error.response && error.response.data && error.response.data.errors) {
          const errors = { ...error.response.data.errors };
          if (errors.planning_id) {
            delete errors.planning_id;
          }
          hoursDispatch({
            type: 'SET_AY_ERRORS',
            payload: errors,
          });
        } else {
          handleError(error);
        }
      });
  };

  if (shift.shyftType === 3) {
    return (
      <Menu>
        <Menu.Item
          key={`shift_${shift.id}_rightClick_delete`}
          onClick={handleDeleteShift}
          style={{ color: colors.red }}
        >
          <i className="icon-delete" /> {t('GLOBAL.REMOVE')}
        </Menu.Item>
      </Menu>
    );
  } else {
    const canCreateDimona =
      shift.dimona && !shift.dayoff && shift.userRecordId && shift.dimonaQualify && !dimona;

    const canCreateContract = !shift.hasContract && shift.contractQualify && !!shift.userRecordId;

    return (
      <>
        <AyPcSubmenuStyle />
        <Menu style={{ zIndex: 999999 }}>
          {shift.approved === false && (
            <Menu.Item
              key={`shift_${shift.id}_rightClick_approve`}
              onClick={handleApproveShift}
              style={{ color: colors.green }}
            >
              <i className="icon-ok-circled" /> {t('SHIFTS.APPROVE_THIS_SHIFT')}
            </Menu.Item>
          )}
          {!shift.userRecordId && shift.shyftType == 1 && (
            <>
              {!shiftIsRandstad && (
                <Menu.Item key={`shift_${shift.id}_rightClick_assign`} onClick={setAssignModalVisible}>
                  <i className="icon-user" /> {t('SHIFTS.ASSIGN.TITLE')}
                </Menu.Item>
              )}
              {hasFeature(features, FeatureSlug.AI_REPLACEMENT) && !shiftIsRandstad && (
                <Menu.Item key={`shift_${shift.id}_rightClick_find_ideal_collaborator`} onClick={handleFindReplacement}>
                  <Icon icon={faPeopleArrows} style={{ marginRight: 5 }} />
                  {t('SHIFTS.FIND_IDEAL_COLLABORATOR')}
                </Menu.Item>
              )}
            </>
          )}
          {hasFeature(features, FeatureSlug.AI_REPLACEMENT) &&
            !shiftIsRandstad &&
            shift.userRecordId &&
            shift.shyftType == 1 && (
              <Menu.Item key={`shift_${shift.id}_rightClick_find_replacement`} onClick={handleFindReplacement}>
                <Icon icon={faPeopleArrows} style={{ marginRight: 5 }} />
                {t('SHIFTS.FIND_REPLACEMENT')}
              </Menu.Item>
            )}
          {picker !== 'month' && (
            <Menu.Item key={`shift_${shift.id}_rightClick_copy`} onClick={handleCopyShift}>
              <i className="icon-copy" /> {t('GLOBAL.COPY')}
            </Menu.Item>
          )}
          {picker == 'month' && (!selected_shifts_on_shift_key || selected_shifts_on_shift_key!.length == 1) && (
            <Menu.Item key={`shift_${shift.id}_rightClick_copy`} onClick={handleCopyShift}>
              <i className="icon-copy" /> {t('GLOBAL.COPY')}
            </Menu.Item>
          )}
          {hasFeature(features, FeatureSlug.DIMONA) && canCreateDimona && (
            <Menu.Item key={`shift_${shift.id}_rightClick_createDimona`} onClick={handleCreateDimona}>
              <i className="icon-upload-cloud" /> {t('DIMONA.CREATE_DIMONA')}
            </Menu.Item>
          )}
          {hasFeature(features, FeatureSlug.CONTRACTS_DOCUMENTS) && canCreateContract && (
            <Menu.Item key={`shift_${shift.id}_rightClick_createContract`} onClick={handleCreateContract}>
              <i className="icon-align-justify" /> {t('CONTRACTS.CREATE_CONTRACT')}
            </Menu.Item>
          )}
          {selectedShifts.size > 1 && selectedShifts.has(shift.id || '') && (
            <Menu.Item key={`shift_${shift.id}_rightClick_edit`} onClick={handleMassEdition}>
              <i className="icon-edit" />{' '}
              {t('SHIFTS.MODIFY_X_SHIFTS', {
                count: selectedShifts.size,
              })}
            </Menu.Item>
          )}
          {selected_shifts_on_shift_key && selected_shifts_on_shift_key.length > 0 && (
            <Menu.Item key={`shift_${shift.id}_rightClick_edit`} onClick={handleMassEdition}>
              <i className="icon-edit" />{' '}
              {t('SHIFTS.MODIFY_X_SHIFTS', {
                count: selected_shifts_on_shift_key.length,
              })}
            </Menu.Item>
          )}
          {picker == 'week' && !shift.userRecordId && (
            <Menu.Item
              key={`shift_${shift.id}_rightClick_add_occurrences`}
              onClick={handleAddOccurrences}
              style={{ color: '#03a9f4' }}
            >
              <i className="icon-plus" /> {t('SHIFTS.MULTIPLE_FREE_SHIFTS.ADD_OCCURRENCES')}
            </Menu.Item>
          )}
          {(hasFeature(features, FeatureSlug.ABSOLUTE_YOU) || activeDepartment?.ay_core) &&
            !aySynced &&
            shift.approved &&
            user &&
            user.ay_sync && (
              <Menu.Item
                key={`shift_${shift.id}_rightClick_ay_sync`}
                onClick={onAySync}
                style={{ color: colors.ayBrand }}
              >
                <i className="icon-ay_icon" /> {t('GLOBAL.SYNC_TO_AY')}
              </Menu.Item>
            )}
          {isAyShift && user && user.ay_sync && ayPcs.length > 1 && (
            <Menu.SubMenu
              key={`shift_${shift.id}_rightClick_ay_pc`}
              popupClassName="ay-pc-submenu"
              title={
                <span style={{ color: colors.ayBrand }}>
                  <i className="icon-ay_icon" /> {t('GLOBAL.PARITAIR_COMMITTEE')}
                </span>
              }
            >
              {ayPcs.map((p) => {
                const currentPc = (shift as any).ay_pc_override
                  ? String((shift as any).ay_pc_override)
                  : String(ayPcs.find((x) => x.is_default)?.pc_id ?? '');
                const fn = p[`function_name_${i18n.language}`] || p.function_name_fr || '';
                return (
                  <Menu.Item key={`aypc_${shift.id}_${p.pc_id}`} onClick={(e) => onSelectAyPc(e, p)}>
                    {String(p.pc_id) === currentPc ? '✓ ' : ''}
                    {p.pc_number}
                    {fn ? ` - ${fn}` : ''}
                    {p.is_default ? ` (${t('GLOBAL.DEFAULT')})` : ''}
                  </Menu.Item>
                );
              })}
            </Menu.SubMenu>
          )}
          {hasFeature(features, FeatureSlug.UPDATE_PRO) &&
            activeDepartment?.up_core &&
            !updateProSynced &&
            shift.approved &&
            user &&
            user.update_pro_sync && (
              <Menu.Item key={`shift_${shift.id}_rightClick_update_pro_sync`} onClick={onUpdateProSync}>
                <span style={{ marginLeft: 0, display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <UpdateProIcon width={'13px'} />
                  {t('schedule.update-pro.sync-with-update-pro')}
                </span>
              </Menu.Item>
            )}
          <Menu.Item
            key={`shift_${shift.id}_rightClick_delete`}
            onClick={handleDeleteShift}
            style={{ color: colors.red }}
          >
            <i className="icon-delete" /> {t('GLOBAL.REMOVE')}
          </Menu.Item>
        </Menu>
      </>
    );
  }
};

export default ShiftRightClickMenu;

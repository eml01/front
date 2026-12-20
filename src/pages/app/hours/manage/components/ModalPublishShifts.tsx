import AppContext from '@/pages/app/context';
import Colors from '@/styles/colors';
import { Button, Checkbox, Form, message, Modal } from 'antd';
import axios from 'axios';
import React, { Dispatch, useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { batch, useDispatch, useSelector } from 'react-redux';
import styled from 'styled-components';
import { ActionType } from '../redux/actions';
import { InitialStateType } from '../redux/store';
import { useFetchUpdateProShiftIds } from '@/pages/app/hours/manage/hooks';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { hasFeature, isInterimEnabled } from '@/utils';

// How long to keep re-reading the grid after publishing, waiting for the Randstad sync
// to land. Generous enough for a busy queue; the watch stops as soon as every published
// shift has an order, so this only bounds the case where a shift never syncs at all.
const PUBLISH_SYNC_WATCH_MS = 30_000;

type Props = {
  className?: string;
  visible: boolean;
  shiftIds?: string[] | null;
  sectionId?: string;
  departmentId?: string;
  onClose: () => void;
};

const ModalPublishShift: React.FC<Props> = ({ className, visible, shiftIds, sectionId, departmentId, onClose }) => {
  const {
    state: { activeDepartment, features },
  } = useContext(AppContext);
  const shiftsMap = useSelector((store: InitialStateType) => store.shiftsMap);
  const filteredShiftsByUsers = useSelector((store: InitialStateType) => store.filteredShiftsByUsers);
  const hoursDispatch: Dispatch<ActionType> = useDispatch();
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [hasShiftWithUserRecordId, setHasShiftWithUserRecordId] = useState<boolean>(false);
  const [hasShiftWithoutUserRecordId, setHasShiftWithoutUserRecordId] = useState<boolean>(false);
  const [form] = Form.useForm();
  const fetchUpdateProShifts = useFetchUpdateProShiftIds();
  const { t } = useTranslation(undefined, { useSuspense: true });

  useEffect(() => {
    form.resetFields();
    if (shiftIds) {
      setHasShiftWithUserRecordId(false);
      setHasShiftWithoutUserRecordId(false);
      let hasShiftWithUserRecordId = false;
      let hasShiftWithoutUserRecordId = false;

      for (let i = 0; i < shiftIds.length; i++) {
        const shift = shiftsMap.get(shiftIds[i]);
        if (shift) {
          if (shift.userRecordId) {
            hasShiftWithUserRecordId = true;
          } else {
            hasShiftWithoutUserRecordId = true;
          }
          if (hasShiftWithUserRecordId && hasShiftWithoutUserRecordId) {
            break;
          }
        }
      }
      setHasShiftWithUserRecordId(hasShiftWithUserRecordId);
      setHasShiftWithoutUserRecordId(hasShiftWithoutUserRecordId);
    }
  }, [shiftIds]);

  const onFinish = async (values: any) => {
    setIsSaving(true);

    const { notifyUserUpdates, notifyOpenShifts } = values;
    axios
      .post(`${process.env.REACT_APP_API_URL}/v3/operations/publish-shifts`, {
        shiftIds,
        notifyUserUpdates,
        notifyOpenShifts,
        sectionId,
        departmentId,
        users: filteredShiftsByUsers.map((user) => user.user.recordId).filter((user) => user != null),
      })
      .then(() => {
        batch(() => {
          hoursDispatch({
            type: 'UPDATE_SHIFTS',
            payload: {
              newShiftsDifferences: shiftIds!.map((id) => ({
                id,
                approved: true,
              })),
            },
          });
          hoursDispatch({
            type: 'UPDATE_FILTERED_SHIFTS',
            payload: { department: activeDepartment },
          });
        });
        setIsSaving(false);
        onClose();

        if (activeDepartment?.up_core) {
          fetchUpdateProShifts();
        }

        // The optimistic UPDATE_SHIFTS above only flips `approved`; it never reflects
        // what the backend actually did during publish. On a Randstad/Tempoteam account
        // a shift can fail a non-retryable sync and be UNPUBLISHED server-side, so the
        // grid has to reconcile from v3's authoritative /v3/shifts join rather than
        // patch itself.
        //
        // Refetching once here is too early: publish returns as soon as the sync is
        // queued, so the first read still shows the shift published. Hand the ids to the
        // manage page instead — it re-reads until each one has an order, which is the
        // point the outcome has actually landed. Gated to interim accounts so
        // non-interim publishes keep their optimistic-only behaviour.
        if (isInterimEnabled(features)) {
          hoursDispatch({
            type: 'WATCH_PUBLISHED_SHIFTS_SYNC',
            payload: { ids: shiftIds!, until: Date.now() + PUBLISH_SYNC_WATCH_MS },
          });
        }

        if (hasFeature(features, FeatureSlug.UPDATE_PRO) && activeDepartment?.up_core) {
          // v3 queues no sync for open shifts, absences or hidden shifts, so they never record an
          // attempt and would hold the watch open until its deadline.
          const idsToWatch = shiftIds!.filter((id) => {
            const shift = shiftsMap.get(id);

            return !!shift && !!shift.userRecordId && (shift.shyftType ?? 1) === 1 && !shift.hide;
          });

          if (idsToWatch.length > 0) {
            hoursDispatch({
              type: 'WATCH_PUBLISHED_UPDATE_PRO_SYNC',
              payload: { ids: idsToWatch, until: Date.now() + 30_000 },
            });
          }
        }
      })
      .catch((error) => {
        console.error(error);
        message.error(t('SHIFTS.MODAL_PUBLISH_SHIFTS.MESSAGE_PUBLICATION_ERROR'));
        setIsSaving(false);
      });
  };

  if (shiftIds) {
    return (
      <Modal
        forceRender={true}
        maskClosable={false}
        destroyOnClose={true}
        visible={visible}
        onCancel={onClose}
        className={className}
        title={t('SHIFTS.MODAL_PUBLISH_SHIFTS.TITLE')}
        footer={[
          <Button key="back" onClick={onClose}>
            {t('GLOBAL.CANCEL')}
          </Button>,
          <Button key="submit" type="primary" loading={isSaving} onClick={() => form.submit()}>
            {t('GLOBAL.PUBLISH')}
          </Button>,
        ]}
      >
        <Form layout="vertical" form={form} onFinish={onFinish} labelCol={{ span: 2 }} wrapperCol={{ span: 24 }}>
          <p>{t('SHIFTS.MODAL_PUBLISH_SHIFTS.DESCRIPTION')}</p>
          {hasShiftWithUserRecordId === true && (
            <Form.Item name="notifyUserUpdates" valuePropName="checked">
              <Checkbox>{t('SHIFTS.MODAL_PUBLISH_SHIFTS.CONFIRM_SEND_EMAIL_FOR_UPDATED_SHIFTS')}</Checkbox>
            </Form.Item>
          )}
          {hasShiftWithoutUserRecordId === true && (
            <Form.Item name="notifyOpenShifts" valuePropName="checked">
              <Checkbox>{t('SHIFTS.MODAL_PUBLISH_SHIFTS.CONFIRM_SEND_EMAIL_FOR_FREE_SHIFTS')}</Checkbox>
            </Form.Item>
          )}
        </Form>
      </Modal>
    );
  } else {
    return <Form form={form} style={{ display: 'none' }} />;
  }
};

export default styled(ModalPublishShift)`
  .ant-modal-close-x {
    color: white;
    font-size: 20px;
    width: auto;
    height: auto;
    line-height: 72px;
    padding-right: 15px;
  }

  .ant-modal-header {
    padding: 25px;
    background-image: repeating-linear-gradient(
      -45deg,
      ${Colors.green},
      ${Colors.green} 15px,
      #0eb15d 15px,
      #0eb15d 30px
    );

    background-image: repeating-linear-gradient(-45deg, ${Colors.green} 0 15px, #0eb15d 15px 30px);

    .ant-modal-title {
      color: white;
      font-size: 24px;
      font-weight: 600;
      letter-spacing: 0.01em;
    }
  }

  .ant-modal-body {
    p {
      font-size: 14px;
      line-height: 22px;
    }
  }

  .ant-modal-footer {
    button {
      font-size: 15px;
      padding: 3px 10px;

      &.ant-btn:not(.ant-btn-primary) {
        background: #e2e6ef;
        border-color: #e2e6ef;
        color: #273140;
      }
      &.ant-btn-primary {
        background: ${Colors.green};
        border-color: ${Colors.green};
      }
    }
  }
`;

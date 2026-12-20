import { Modal } from 'antd';
import i18next from 'i18next';
import moment from 'moment';
import { getUserContracts } from '../api';
import { V4Contract } from '../types/contracts.types';

export const findOverlappingContract = async (
  userRecordId: string,
  start: string,
  end?: string | null,
  excludeContractId?: string | number | null,
): Promise<V4Contract | null> => {
  const contracts = await getUserContracts(userRecordId);

  return (
    (contracts || []).find((contract) => {
      if (excludeContractId && String(contract.id) === String(excludeContractId)) {
        return false;
      }

      const startsBeforeNewEnds = !end || moment(contract.start).isSameOrBefore(end, 'day');
      const endsAfterNewStarts = !contract.end || moment(start).isSameOrBefore(contract.end, 'day');

      return startsBeforeNewEnds && endsAfterNewStarts;
    }) || null
  );
};

export const confirmContractOverlap = (overlapping: V4Contract): Promise<boolean> => {
  const t = i18next.t.bind(i18next);

  return new Promise<boolean>((resolve) => {
    Modal.confirm({
      title: t('documents.contracts.overlap.title'),
      content: t('documents.contracts.overlap.content', {
        start: moment(overlapping.start).format('L'),
        end: overlapping.end ? moment(overlapping.end).format('L') : t('documents.contracts.overlap.open-ended'),
      }),
      okText: t('documents.contracts.overlap.confirm'),
      cancelText: t('GLOBAL.CANCEL'),
      okType: 'danger',
      okButtonProps: { type: 'primary' },
      onOk: () => resolve(true),
      onCancel: () => resolve(false),
    });
  });
};

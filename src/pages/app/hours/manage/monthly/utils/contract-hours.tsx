import Colors from '@/styles/colors';
import { IShiftBlock } from '@/types/shift-block.model';
import { IUser } from '@/types/user.model';
import { minutesToHoursAndOrMinutes } from '@/utils';
import { Button, Modal } from 'antd';
import i18next from 'i18next';
import React from 'react';
import ReactDOM from 'react-dom';
import styled from 'styled-components';

const SECONDS_IN_A_DAY = 86400;
const MINUTES_IN_A_DAY = 1440;

/**
 * Worked minutes a shortcut plans on a day. The unpaid pause is not worked
 * time, the paid one is, same rule as everywhere else a shift duration is
 * computed.
 */
export const shiftBlockWorkedMinutes = (block: IShiftBlock): number => {
  const span = block.end > block.start ? block.end - block.start : block.end + SECONDS_IN_A_DAY - block.start;

  return Math.round((span - (block.pause_unpaid || 0)) / 60);
};

/**
 * Contractual minutes for one worked day: the weekly hours spread over the
 * contractual days per week. Same pair as the "38h/5j" of the HR form, which
 * is what the month row shows next to the name. Null when the collaborator has
 * no contractual reference to compare with.
 */
export const contractDailyMinutes = (user?: IUser): number | null => {
  const weekMinutes = Number(user?.maxWeekMinutes) || 0;
  const daysWeek = Number(user?.maxDaysWeek) || 0;

  if (weekMinutes <= 0 || daysWeek <= 0) {
    return null;
  }

  return Math.round(weekMinutes / daysWeek);
};

interface ContractHoursMismatch {
  userRecordId: string;
  displayName: string;
  contractMinutes: number;
}

/** What the planner answered. `abort` plans nothing at all. */
export type ContractHoursChoice = 'contract' | 'block' | 'abort';

const ContractHoursContent = styled.div`
  .title {
    display: flex;
    align-items: center;
    margin: 0 0 14px;
    font-size: 18px;
    font-weight: 600;
    color: ${Colors.blue};

    i {
      margin-right: 8px;
      color: ${Colors.green};
    }
  }

  .intro {
    margin: 0 0 18px;
    font-size: 13px;
    line-height: 20px;
    color: ${Colors.blue};
  }

  /* The footer repeats these columns so each button lines up under the card it
     answers - keep the two in sync. */
  .compare {
    display: grid;
    grid-template-columns: 1fr 24px 1fr;
    align-items: stretch;
    gap: 12px;
  }

  .side {
    display: flex;
    flex: 1;
    flex-direction: column;
    padding: 12px 14px;
    border-radius: 6px;
    background: ${Colors.blueExtraLight};
    border: 1px solid ${Colors.blueLight};

    &.contract {
      background: ${Colors.greenExtraLight};
      border-color: ${Colors.greenLight};

      .label,
      .value,
      .rows b {
        color: ${Colors.green};
      }
    }
  }

  .label {
    display: block;
    padding-bottom: 4px;
    font-size: 10px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: ${Colors.grey};
  }

  .value {
    display: block;
    /* Centres the shortcut hours when the contract card grows into a list. */
    margin: auto 0;
    font-size: 24px;
    font-weight: 700;
    line-height: 1.1;
    color: ${Colors.blue};
  }

  .rows {
    margin: 0;
    padding: 0;
    list-style: none;
    max-height: 132px;
    overflow-y: auto;

    li {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 12px;
      padding: 3px 0;
      font-size: 13px;
      color: ${Colors.blue};

      b {
        font-weight: 700;
        white-space: nowrap;
      }
    }
  }

  .separator {
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 16px;
    font-weight: 600;
    color: ${Colors.grey};
  }
`;

const ContractHoursFooter = styled.div`
  .choices {
    display: grid;
    grid-template-columns: 1fr 24px 1fr;
    gap: 12px;

    button {
      margin: 0;

      &:last-child {
        grid-column: 3;
      }
    }
  }

  /* Same red as the app's other destructive modal button, see .modal-danger in
     App.scss. */
  .abort.ant-btn {
    display: block;
    margin: 12px auto 0;
    background: #d5494e;
    border-color: #d5494e;

    &:hover,
    &:focus {
      background: #c23e43;
      border-color: #c23e43;
    }
  }
`;

interface ContractHoursModalProps {
  visible: boolean;
  blockName: string;
  blockMinutes: number;
  mismatches: ContractHoursMismatch[];
  onChoose: (choice: ContractHoursChoice) => void;
}

const ContractHoursModal: React.FC<ContractHoursModalProps> = ({
  visible,
  blockName,
  blockMinutes,
  mismatches,
  onChoose,
}) => {
  // The modal is mounted outside the app tree, so read the shared i18next
  // instance directly instead of the provider, like the contract helpers do.
  const t = i18next.t.bind(i18next);
  const single = mismatches.length === 1;

  return (
    <Modal
      className="modal-contract-hours"
      visible={visible}
      width={520}
      centered
      maskClosable={false}
      onCancel={() => onChoose('abort')}
      footer={
        <ContractHoursFooter>
          <div className="choices">
            <Button onClick={() => onChoose('block')}>
              {t('SCHEDULE.MONTHLY_VIEW.CONTRACT_HOURS.KEEP_BLOCK')}
            </Button>
            <Button type="primary" onClick={() => onChoose('contract')}>
              {t('SCHEDULE.MONTHLY_VIEW.CONTRACT_HOURS.USE_CONTRACT')}
            </Button>
          </div>
          <Button type="primary" danger className="abort" onClick={() => onChoose('abort')}>
            {t('GLOBAL.CANCEL')}
          </Button>
        </ContractHoursFooter>
      }
    >
      <ContractHoursContent>
        <p className="title">
          <i className="icon-clock" />
          {t('SCHEDULE.MONTHLY_VIEW.CONTRACT_HOURS.TITLE')}
        </p>
        <p className="intro">
          {single
            ? t('SCHEDULE.MONTHLY_VIEW.CONTRACT_HOURS.CONTENT', {
                block: blockName,
                name: mismatches[0].displayName,
              })
            : t('SCHEDULE.MONTHLY_VIEW.CONTRACT_HOURS.CONTENT_MULTIPLE', { block: blockName })}
        </p>
        <div className="compare">
          <div className="side">
            <span className="label">{t('SCHEDULE.MONTHLY_VIEW.CONTRACT_HOURS.SHORTCUT')}</span>
            <span className="value">{minutesToHoursAndOrMinutes(blockMinutes)}</span>
          </div>
          <div className="separator">&ne;</div>
          <div className="side contract">
            <span className="label">{t('SCHEDULE.MONTHLY_VIEW.CONTRACT_HOURS.CONTRACT')}</span>
            {single ? (
              <span className="value">{minutesToHoursAndOrMinutes(mismatches[0].contractMinutes)}</span>
            ) : (
              <ul className="rows">
                {mismatches.map((mismatch) => (
                  <li key={mismatch.userRecordId}>
                    <span>{mismatch.displayName}</span>
                    <b>{minutesToHoursAndOrMinutes(mismatch.contractMinutes)}</b>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </ContractHoursContent>
    </Modal>
  );
};

/**
 * Three answers do not fit antd's confirm, which offers an ok and a cancel
 * slot, so the modal is mounted on its own outside the app tree - the same
 * thing antd does for its static modals.
 */
const askContractHours = (
  block: IShiftBlock,
  blockMinutes: number,
  mismatches: ContractHoursMismatch[],
): Promise<ContractHoursChoice> =>
  new Promise<ContractHoursChoice>((resolve) => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const blockName = [block.shortcode, block.name].filter(Boolean).join('-');
    let answered = false;

    function render(visible: boolean) {
      ReactDOM.render(
        <ContractHoursModal
          visible={visible}
          blockName={blockName}
          blockMinutes={blockMinutes}
          mismatches={mismatches}
          onChoose={choose}
        />,
        container,
      );
    }

    function choose(choice: ContractHoursChoice) {
      if (answered) {
        return;
      }
      answered = true;
      resolve(choice);
      // Re-render hidden so antd plays its closing animation, then tear down.
      render(false);
      window.setTimeout(() => {
        ReactDOM.unmountComponentAtNode(container);
        container.remove();
      }, 400);
    }

    render(true);
  });

/**
 * Month view only: a shortcut carries its own hours, which can plan more (or
 * less) than what the collaborator's contract says for a day. Ask once for the
 * whole drop which hours to plan.
 *
 * Resolves to the worked minutes to force per collaborator, keyed by record id.
 * Empty when there is nothing to ask or when the shortcut hours are kept, in
 * which case the shortcut plans exactly what it always did. **Null when the
 * planner cancelled: nothing at all must be created.**
 */
export const resolveContractHours = async (
  block: IShiftBlock | undefined,
  userRecordIds: (string | null | undefined)[],
  usersMap: Map<string, IUser>,
): Promise<Record<string, number> | null> => {
  if (!block) {
    return {};
  }

  const blockMinutes = shiftBlockWorkedMinutes(block);
  if (blockMinutes <= 0 || blockMinutes > MINUTES_IN_A_DAY) {
    return {};
  }

  const mismatches: ContractHoursMismatch[] = [];
  const seen = new Set<string>();

  userRecordIds.forEach((userRecordId) => {
    if (!userRecordId || seen.has(userRecordId)) {
      return;
    }
    seen.add(userRecordId);

    const user = usersMap.get(userRecordId);
    const contractMinutes = contractDailyMinutes(user);
    if (contractMinutes === null || contractMinutes === blockMinutes) {
      return;
    }

    mismatches.push({
      userRecordId,
      displayName: user?.displayName || '',
      contractMinutes,
    });
  });

  if (mismatches.length === 0) {
    return {};
  }

  const choice = await askContractHours(block, blockMinutes, mismatches);
  if (choice === 'abort') {
    return null;
  }
  if (choice === 'block') {
    return {};
  }

  return mismatches.reduce<Record<string, number>>((workedMinutesByUser, mismatch) => {
    workedMinutesByUser[mismatch.userRecordId] = mismatch.contractMinutes;
    return workedMinutesByUser;
  }, {});
};

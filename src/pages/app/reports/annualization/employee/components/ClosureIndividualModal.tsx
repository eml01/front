import AppContext from '@/pages/app/context';
import {
  ClosureDecision,
  ClosureType,
  IAnnualizationClosureRow,
  IAnnualizationConfig,
} from '@/types/annualization.model';
import { handleError } from '@/utils';
import { Button, DatePicker, Input, Modal, Select, Spin, Steps, message } from 'antd';
import axios from 'axios';
import moment from 'moment';
import React, { useContext, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import ClosureBalanceCard from '../../config/components/ClosureBalanceCard';
import ClosureDecisionSelect from '../../config/components/ClosureDecisionSelect';
import ClosureOvertimeDetail from '../../config/components/ClosureOvertimeDetail';

interface Props {
  className?: string;
  visible: boolean;
  onClose: () => void;
  assignmentId: string;
  recordId?: string;
  config?: IAnnualizationConfig | null;
  onSuccess?: () => void;
}

const ClosureIndividualModal: React.FC<Props> = ({
  className,
  visible,
  onClose,
  assignmentId,
  recordId,
  config,
  onSuccess,
}) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);

  const [step, setStep] = useState(0);
  const [closureType, setClosureType] = useState<ClosureType>('manual');
  const [lastWorkingDay, setLastWorkingDay] = useState<moment.Moment | null>(null);
  const [notes, setNotes] = useState('');
  const [preparing, setPreparing] = useState(false);
  const [closure, setClosure] = useState<IAnnualizationClosureRow | null>(null);
  const [validating, setValidating] = useState(false);

  const reset = () => {
    setStep(0);
    setClosureType('manual');
    setLastWorkingDay(null);
    setNotes('');
    setClosure(null);
    setPreparing(false);
    setValidating(false);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const onPrepare = () => {
    setPreparing(true);
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/annualization/closures/prepare/${recordId || assignmentId}`,
        {
          departmentId: activeDepartmentId,
          closure_type: closureType,
          period_end: lastWorkingDay ? lastWorkingDay.format('YYYY-MM-DD') : undefined,
          notes,
        },
      )
      .then((res) => {
        const data = res.data?.data || res.data;
        setClosure(data);
        setStep(1);
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setPreparing(false);
      });
  };

  const onDecide = (closureId: string, decision: ClosureDecision, partialHours?: number) => {
    const payload: any = { decision, departmentId: activeDepartmentId };
    if (decision === 'partial_pay' && partialHours != null) {
      payload.partial_hours = partialHours;
    }
    axios
      .put(
        `${process.env.REACT_APP_API_URL}/v3/annualization/closures/${closureId}/decide`,
        payload,
      )
      .then(() => {
        setClosure((prev) => (prev ? { ...prev, decision, partialHours } : prev));
        message.success(t('ANNUALIZATION.CLOSURE.DECISION_SAVED'));
        setStep(2);
      })
      .catch((error) => {
        handleError(error);
      });
  };

  const onValidateAndClose = () => {
    if (!closure) return;
    setValidating(true);
    axios
      .put(
        `${process.env.REACT_APP_API_URL}/v3/annualization/closures/${closure.id}/validate`,
        { departmentId: activeDepartmentId },
      )
      .then(() => {
        message.success(t('ANNUALIZATION.CLOSURE.INDIVIDUAL_SUCCESS'));
        handleClose();
        onSuccess?.();
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setValidating(false);
      });
  };

  return (
    <Modal
      title={t('ANNUALIZATION.CLOSURE.INDIVIDUAL_TITLE')}
      visible={visible}
      onCancel={handleClose}
      footer={null}
      width={640}
      destroyOnClose
      className={className}
    >
      <Steps current={step} size="small" style={{ marginBottom: 24 }}>
        <Steps.Step title={t('ANNUALIZATION.CLOSURE.CLOSURE_TYPE')} />
        <Steps.Step title={t('ANNUALIZATION.CLOSURE.DECISION')} />
        <Steps.Step title={t('ANNUALIZATION.CLOSURE.VALIDATE')} />
      </Steps>

      {step === 0 && (
        <div className="step-content">
          <div className="field">
            <label>{t('ANNUALIZATION.CLOSURE.CLOSURE_TYPE')}</label>
            <Select value={closureType} onChange={setClosureType} style={{ width: '100%' }}>
              <Select.Option value="departure">
                {t('ANNUALIZATION.CLOSURE.CLOSURE_TYPES.departure')}
              </Select.Option>
              <Select.Option value="contract_change">
                {t('ANNUALIZATION.CLOSURE.CLOSURE_TYPES.contract_change')}
              </Select.Option>
              <Select.Option value="manual">
                {t('ANNUALIZATION.CLOSURE.CLOSURE_TYPES.manual')}
              </Select.Option>
            </Select>
          </div>
          <div className="field">
            <label>{t('ANNUALIZATION.CLOSURE.LAST_WORKING_DAY')}</label>
            <DatePicker
              value={lastWorkingDay}
              onChange={setLastWorkingDay}
              style={{ width: '100%' }}
              format="DD/MM/YYYY"
            />
          </div>
          <div className="field">
            <label>{t('ANNUALIZATION.CLOSURE.NOTES')}</label>
            <Input.TextArea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>
          <Button type="primary" onClick={onPrepare} loading={preparing} block>
            {t('ANNUALIZATION.CLOSURE.CALCULATE_BALANCE')}
          </Button>
        </div>
      )}

      {step === 1 && closure && (
        <Spin spinning={preparing}>
          <div className="step-content">
            <ClosureBalanceCard closure={closure} />
            <div style={{ marginTop: 16 }}>
              <ClosureOvertimeDetail closure={closure} config={config || null} />
            </div>
            <div style={{ marginTop: 16 }}>
              <label style={{ display: 'block', marginBottom: 8, fontWeight: 600 }}>
                {t('ANNUALIZATION.CLOSURE.DECISION')}
              </label>
              <ClosureDecisionSelect closure={closure} onDecide={onDecide} />
            </div>
          </div>
        </Spin>
      )}

      {step === 2 && closure && (
        <div className="step-content">
          <ClosureBalanceCard closure={closure} />
          <Button
            type="primary"
            onClick={onValidateAndClose}
            loading={validating}
            block
            style={{ marginTop: 16 }}
          >
            {t('ANNUALIZATION.CLOSURE.VALIDATE_CLOSE')}
          </Button>
        </div>
      )}
    </Modal>
  );
};

export default styled(ClosureIndividualModal)`
  .step-content {
    .field {
      margin-bottom: 16px;

      label {
        display: block;
        margin-bottom: 6px;
        font-weight: 600;
      }
    }
  }
`;

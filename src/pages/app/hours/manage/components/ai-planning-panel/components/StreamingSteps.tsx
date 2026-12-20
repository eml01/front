import React from 'react';
import { useTranslation } from 'react-i18next';
import { AiStep } from '../types';
import {
  StepsContainer,
  StepRow,
  StepIcon,
  StepContent,
  StepLabel,
  StepDuration,
  Spinner,
} from '../styles';

interface Props {
  steps: AiStep[];
}

const StreamingSteps: React.FC<Props> = ({ steps }) => {
  const { t } = useTranslation();

  return (
    <StepsContainer>
      {steps.map((step, index) => (
        <StepRow key={step.id} $index={index} $visible>
          <StepIcon $status={step.status}>
            {step.status === 'active' && <Spinner />}
            {step.status === 'done' && <span>&#10003;</span>}
            {step.status === 'error' && <span>&#9888;</span>}
          </StepIcon>
          <StepContent>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <StepLabel $status={step.status}>
                {step.status === 'done'
                  ? t(step.doneLabelKey)
                  : t(step.activeLabelKey)}
              </StepLabel>
              {step.status === 'done' && step.duration != null && (
                <StepDuration>{step.duration.toFixed(1)}s</StepDuration>
              )}
            </div>
          </StepContent>
        </StepRow>
      ))}
    </StepsContainer>
  );
};

export default StreamingSteps;

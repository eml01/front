import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AiAnimationStyles } from './animations';
import { StreamingSteps, LiveStats, FinalizationView } from './components';
import { AiPanelMode, AiPanelStats, AiHealthScore, AiStep } from './types';
import {
  PanelOverlay,
  PanelContainer,
  PanelHeaderWrapper,
  PanelTitleRow,
  PanelTitle,
  AiIconCircle,
  PanelSubtitle,
  CloseButton,
  ProgressBarWrapper,
  ProgressBarTrack,
  ProgressBarFill,
  ProgressPercent,
  ErrorBanner,
  CancelButton,
  ActionsWrapper,
} from './styles';
import { PANEL_SLIDE_MS } from './constants';

interface Props {
  visible: boolean;
  mode: AiPanelMode;
  steps: AiStep[];
  stats: AiPanelStats;
  healthScore: AiHealthScore | null;
  globalProgress: number;
  isGenerating: boolean;
  error: string | null;
  weekLabel: string;
  currency?: string;
  onClose: () => void;
  onAbort: () => void;
  onValidateAll: () => void;
}

const AiPlanningPanel: React.FC<Props> = ({
  visible,
  mode,
  steps,
  stats,
  healthScore,
  globalProgress,
  isGenerating,
  error,
  weekLabel,
  currency,
  onClose,
  onAbort,
  onValidateAll,
}) => {
  const { t } = useTranslation();
  const [closing, setClosing] = useState(false);

  const handleClose = useCallback(() => {
    if (isGenerating) {
      onAbort();
    }
    setClosing(true);
    setTimeout(() => {
      setClosing(false);
      onClose();
    }, PANEL_SLIDE_MS);
  }, [isGenerating, onAbort, onClose]);

  // Reset closing state when panel opens
  useEffect(() => {
    if (visible) {
      setClosing(false);
    }
  }, [visible]);

  if (!visible && !closing) return null;

  return (
    <>
      <AiAnimationStyles />
      <PanelOverlay $visible={visible}>
        <PanelContainer $visible={visible} $closing={closing}>
          {/* Header */}
          <PanelHeaderWrapper>
            <PanelTitleRow>
              <PanelTitle>
                <AiIconCircle>&#9733;</AiIconCircle>
                {t('SCHEDULE.AI.PANEL.TITLE')}
              </PanelTitle>
              <CloseButton onClick={handleClose}>&times;</CloseButton>
            </PanelTitleRow>
            <PanelSubtitle>{weekLabel}</PanelSubtitle>

            {/* Progress bar (only during generation) */}
            {mode === 'generating' && (
              <ProgressBarWrapper>
                <ProgressBarTrack>
                  <ProgressBarFill $percent={globalProgress} $loading={isGenerating} />
                </ProgressBarTrack>
                <ProgressPercent>{globalProgress}%</ProgressPercent>
              </ProgressBarWrapper>
            )}
          </PanelHeaderWrapper>

          {/* Content based on mode */}
          {mode === 'generating' && (
            <>
              <StreamingSteps steps={steps} />

              {error && <ErrorBanner>{error}</ErrorBanner>}

              <LiveStats stats={stats} currency={currency} />

              {isGenerating && (
                <ActionsWrapper>
                  <CancelButton onClick={onAbort}>
                    {t('SCHEDULE.AI.STREAM.CANCEL')}
                  </CancelButton>
                </ActionsWrapper>
              )}
            </>
          )}

          {mode === 'finalization' && (
            <FinalizationView
              stats={stats}
              healthScore={healthScore}
              currency={currency}
              onValidateAll={onValidateAll}
            />
          )}
        </PanelContainer>
      </PanelOverlay>
    </>
  );
};

export default AiPlanningPanel;

import { Button, Modal, message } from 'antd';
import moment, { Moment } from 'moment';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { CoversForecastResult, useGenerateCoversForecast } from './api';

/**
 * "Générer la prévision": covers of the next 30 days predicted from the
 * history. Always shown; when the history is too short, a popup says why.
 */
const methodLabels: Record<string, string> = {
  TMA28: 'SETTINGS.INSIGHTS.FORECAST.METHODS.TMA28.LABEL',
  WMA: 'SETTINGS.INSIGHTS.FORECAST.METHODS.WMA.LABEL',
  HOLTWINTERS: 'SETTINGS.INSIGHTS.FORECAST.METHODS.HOLTWINTERS.LABEL',
};

interface Props {
  /** Month on screen: its coming days are forecast. */
  month: Moment;
}

const CoversForecastButton: React.FC<Props> = ({ month }) => {
  const { t } = useTranslation();
  const { generateForecast, isGenerating } = useGenerateCoversForecast();

  const onGenerate = () =>
    generateForecast(
      {
        startDate: month.clone().startOf('month').format('YYYY-MM-DD'),
        endDate: month.clone().endOf('month').format('YYYY-MM-DD'),
      },
      {
        onSuccess: (result) => {
          const method = result.method ? t(methodLabels[result.method]) : '';
          message.success(
            t('SETTINGS.INSIGHTS.RESERVATIONS.FORECAST_DONE', {
              from: moment(result.from).format('L'),
              to: moment(result.to).format('L'),
              method,
            }),
            6,
          );
        },
        onError: (error: any) => {
          const result = error?.response as CoversForecastResult | undefined;
          if (error?.status === 422 && result && result.possible === false) {
            Modal.warning({
              title: t('SETTINGS.INSIGHTS.RESERVATIONS.FORECAST_IMPOSSIBLE_TITLE'),
              content:
                result.reason === 'past_period'
                  ? t('SETTINGS.INSIGHTS.RESERVATIONS.FORECAST_PAST_PERIOD')
                  : t('SETTINGS.INSIGHTS.RESERVATIONS.FORECAST_IMPOSSIBLE', {
                      required: result.weeks_required,
                      available: result.weeks_available,
                      missing: Math.max(1, result.weeks_required - result.weeks_available),
                    }),
            });
            return;
          }
          message.error(t('SETTINGS.INSIGHTS.RESERVATIONS.FORECAST_ERROR'));
        },
      },
    );

  return (
    <Button
      type="primary"
      icon={<i className="icon-magic" style={{ marginRight: 6 }} />}
      loading={isGenerating}
      onClick={onGenerate}
    >
      {t('SETTINGS.INSIGHTS.RESERVATIONS.FORECAST_BUTTON')}
    </Button>
  );
};

export default CoversForecastButton;

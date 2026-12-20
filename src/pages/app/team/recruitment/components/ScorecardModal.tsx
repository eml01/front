import { RECOMMENDATION_TYPES, RecommendationType } from '@/pages/app/team/recruitment/types';
import { useScorecardCriteria } from '@/pages/app/team/recruitment/hooks/useScorecardCriteria';
import { useSubmitScorecard } from '@/pages/app/team/recruitment/hooks/useScorecards';
import { apiErrorMessage } from '@/pages/app/team/recruitment/utils';
import { FormSelect } from '@/pages/app/components/form';
import colors from '@/styles/colors';
import { Alert, Form, Input, Modal, Rate, Select, Spin, message } from 'antd';
import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

const { Option } = Select;
const { TextArea } = Input;

type Props = {
  visible: boolean;
  applicationId: string;
  onClose: () => void;
};

type RatingDraft = {
  rating?: number;
  comment?: string;
};

type ScorecardForm = {
  ratings?: Record<string, RatingDraft>;
  recommendation?: RecommendationType;
  comment?: string;
};

const ScorecardModal: React.FC<Props> = ({ visible, applicationId, onClose }) => {
  const { t } = useTranslation('recruitment');
  const { data: criteria, isLoading, isError } = useScorecardCriteria();
  const submit = useSubmitScorecard();
  const [form] = Form.useForm<ScorecardForm>();

  useEffect(() => {
    if (!visible) return;
    form.resetFields();
  }, [visible, form]);

  const handleOk = async () => {
    let values: ScorecardForm;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }
    const list = criteria ?? [];
    const ratings = values.ratings ?? {};
    if (!values.recommendation || list.some((c) => !ratings[c.id]?.rating)) {
      message.error(t('COMMON.REQUIRED_FIELDS'));
      return;
    }
    submit.mutate(
      {
        applicationId,
        payload: {
          overallRecommendation: values.recommendation,
          comment: values.comment?.trim() || undefined,
          ratings: list.map((c) => ({
            criterionId: c.id,
            rating: ratings[c.id]!.rating!,
            comment: ratings[c.id]?.comment?.trim() || undefined,
          })),
        },
      },
      {
        onSuccess: () => {
          message.success(t('SCORECARD.SUBMITTED'));
          onClose();
        },
        onError: (e) => message.error(apiErrorMessage(e, t('COMMON.LOAD_ERROR'))),
      },
    );
  };

  return (
    <ModalStyled
      visible={visible}
      title={t('SCORECARD.NEW')}
      okText={t('SCORECARD.SUBMIT')}
      cancelText={t('COMMON.CANCEL')}
      confirmLoading={submit.isLoading}
      okButtonProps={{ disabled: isLoading || isError || (criteria ?? []).length === 0 }}
      onOk={handleOk}
      onCancel={onClose}
      destroyOnClose
    >
      {isError && <Alert className="error-alert" type="error" showIcon message={t('COMMON.LOAD_ERROR')} />}
      <Spin spinning={isLoading}>
        {!isLoading && (criteria ?? []).length === 0 ? (
          <div className="no-criteria">{t('SCORECARD.NO_CRITERIA')}</div>
        ) : (
          <Form form={form} layout="vertical">
            {(criteria ?? []).map((crit) => (
              <Form.Item
                className="criterion-item"
                key={crit.id}
                required
                label={crit.name}
                extra={crit.description || undefined}
              >
                <Form.Item name={['ratings', crit.id, 'rating']} noStyle>
                  <Rate count={5} />
                </Form.Item>
                <Form.Item className="comment-item" name={['ratings', crit.id, 'comment']}>
                  <Input placeholder={t('SCORECARD.RATING_COMMENT')} maxLength={500} />
                </Form.Item>
              </Form.Item>
            ))}
            <FormSelect
              name="recommendation"
              label={t('SCORECARD.RECOMMENDATION')}
              placeholder={t('SCORECARD.RECOMMENDATION')}
              selectProps={{ allowClear: false }}
            >
              {RECOMMENDATION_TYPES.map((r) => (
                <Option key={r} value={r}>
                  {t(`RECOMMENDATION.${r.toUpperCase()}`)}
                </Option>
              ))}
            </FormSelect>
            <Form.Item name="comment" label={t('SCORECARD.COMMENT')}>
              <TextArea rows={3} maxLength={2000} placeholder={t('SCORECARD.COMMENT')} />
            </Form.Item>
          </Form>
        )}
      </Spin>
    </ModalStyled>
  );
};

const ModalStyled = styled(Modal)`
  .error-alert {
    margin-bottom: 12px;
  }

  .no-criteria {
    color: ${colors.grey};
    padding: 8px 0;
  }

  .criterion-item {
    margin-bottom: 12px;
  }

  .comment-item {
    margin-top: 6px;
    margin-bottom: 0;
  }
`;

export default ScorecardModal;

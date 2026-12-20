import AppContext from '@/pages/app/context';
import { useContractTemplates } from '@/pages/app/documents/contracts/templates/hooks/use-contract-templates';
import { IDepartment } from '@/types/department.model';
import { AUTO_DIMONA_WORK_TYPES } from '@/types/dimona.model';
import { FeatureGroup, FeatureSlug } from '@/types/feature-slugs.generated';
import { IUserParams } from '@/types/user-params.model';
import { hasFeature, hasGroup } from '@/utils';
import { InfoCircleOutlined } from '@ant-design/icons';
import { Checkbox, Col, Form, Row, Select, Tooltip } from 'antd';
import React, { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

const Option = Select.Option;

interface Props {
  className?: string;
  department?: IDepartment;
  params: IUserParams;
}

const Automation: React.FC<Props> = ({ className, department, params }) => {
  const { t } = useTranslation(undefined, { useSuspense: true });
  const {
    state: { features },
  } = useContext(AppContext);
  const form = Form.useFormInstance();

  const { contractTemplates, loading: loadingContractTemplates } = useContractTemplates();

  const scheduleEnabled = hasGroup(features, FeatureGroup.PLANNING);
  const clockingEnabled = hasGroup(features, FeatureGroup.CLOCKING);
  const showSourceSelect = scheduleEnabled && clockingEnabled;
  const clockingOnly = clockingEnabled && !scheduleEnabled;
  const colSpan = scheduleEnabled && params.reportsList && params.reportsList.length > 0 ? 24 : 12;

  const dimonaVisible = hasFeature(features, FeatureSlug.DIMONA) && department?.params?.automaticDimona;
  const contractVisible =
    hasFeature(features, FeatureSlug.CONTRACTS_DOCUMENTS) && department?.params?.automaticContracts;

  const dimonaSource = Form.useWatch(['params', 'dimona_source'], form);
  const contractSource = Form.useWatch(['params', 'contract_source'], form);
  const automaticDimona = Form.useWatch(['params', 'automatic_dimona'], form);
  const automaticContracts = Form.useWatch(['params', 'automatic_contracts'], form);
  const autoDimonaClocking = Form.useWatch(['params', 'auto_dimona_clocking'], form);
  const autoContractClocking = Form.useWatch(['params', 'auto_contract_clocking'], form);

  const dimonaAutomated = showSourceSelect
    ? dimonaSource !== 'none'
    : clockingOnly
    ? !!autoDimonaClocking
    : !!automaticDimona;
  const contractAutomated = showSourceSelect
    ? contractSource !== 'none'
    : clockingOnly
    ? !!autoContractClocking
    : !!automaticContracts;

  const renderSourceControl = (
    sourceField: 'dimona_source' | 'contract_source',
    checkboxField: 'automatic_dimona' | 'automatic_contracts',
    clockingCheckboxField: 'auto_dimona_clocking' | 'auto_contract_clocking',
    noneLabelKey: string,
    scheduleLabelKey: string,
    clockingLabelKey: string,
  ) => {
    if (showSourceSelect) {
      return (
        <Form.Item noStyle name={['params', sourceField]}>
          <Select getPopupContainer={(trigger) => trigger}>
            <Option value="none">{t(noneLabelKey)}</Option>
            <Option value="schedule">{t(scheduleLabelKey)}</Option>
            <Option value="clocking">{t(clockingLabelKey)}</Option>
          </Select>
        </Form.Item>
      );
    }
    if (clockingOnly) {
      return (
        <Form.Item noStyle name={['params', clockingCheckboxField]} valuePropName="checked">
          <Checkbox>{t('GLOBAL.AUTOMATIC_BASED_ON_CLOCKING')}</Checkbox>
        </Form.Item>
      );
    }
    return (
      <Form.Item noStyle name={['params', checkboxField]} valuePropName="checked">
        <Checkbox>{t('GLOBAL.AUTOMATIC_BASED_ON_SCHEDULE')}</Checkbox>
      </Form.Item>
    );
  };

  return (
    <div className={className}>
      <h4>{t('GLOBAL.AUTOMATION')}</h4>
      <Row gutter={[20, 20]}>
        {dimonaVisible && (
          <Col span={colSpan}>
            <div className="automation-section">
              <div className="section-title">
                Dimona
                <Tooltip title={t('GLOBAL.AUTOMATIC_DIMONA_INFO')}>
                  <InfoCircleOutlined style={{ marginLeft: 6, color: 'rgba(0,0,0,0.45)' }} />
                </Tooltip>
              </div>
              <div className="section-fields">
                {renderSourceControl(
                  'dimona_source',
                  'automatic_dimona',
                  'auto_dimona_clocking',
                  'GLOBAL.MANUAL_DIMONA',
                  'GLOBAL.AUTOMATIC_DIMONA_BASED_ON_SCHEDULE',
                  'GLOBAL.AUTOMATIC_DIMONA_BASED_ON_CLOCKING',
                )}
                {dimonaAutomated && (
                  <Form.Item noStyle name={['params', 'workerType']}>
                    <Select
                      allowClear
                      getPopupContainer={(trigger) => trigger}
                      placeholder={t('FORMS.WORKER_TYPE_PLACEHOLDER')}
                    >
                      {AUTO_DIMONA_WORK_TYPES.map((workType) => {
                        const { id } = workType;
                        return (
                          <Option key={`workType_${id}`} value={id!}>
                            {t(`DIMONA.WORKTYPES.${id}`)}
                          </Option>
                        );
                      })}
                    </Select>
                  </Form.Item>
                )}
              </div>
            </div>
          </Col>
        )}
        {contractVisible && (
          <Col span={colSpan}>
            <div className="automation-section">
              <div className="section-title">{t('GLOBAL.CONTRACT')}</div>
              <div className="section-fields">
                {renderSourceControl(
                  'contract_source',
                  'automatic_contracts',
                  'auto_contract_clocking',
                  'GLOBAL.MANUAL_CONTRACT',
                  'GLOBAL.AUTOMATIC_CONTRACT_BASED_ON_SCHEDULE',
                  'GLOBAL.AUTOMATIC_CONTRACT_BASED_ON_CLOCKING',
                )}
                {contractAutomated && (
                  <Form.Item noStyle name={['params', 'automatic_contract_template_id']}>
                    <Select
                      getPopupContainer={(trigger) => trigger}
                      disabled={loadingContractTemplates}
                      loading={loadingContractTemplates}
                      placeholder={t('USER_CATEGORIES.DEFAULT_CONTRACT_TEMPLATE')}
                      allowClear
                    >
                      {contractTemplates?.map((contractTemplate) => (
                        <Option key={`template_${contractTemplate.id}`} value={`${contractTemplate.id}`}>
                          {contractTemplate.name}
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>
                )}
              </div>
            </div>
          </Col>
        )}
      </Row>
    </div>
  );
};

const AutomationStyled = styled(Automation)`
  .automation-section {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 14px 16px;
    background: #fafbfd;
    border: 1px solid #eef0f5;
    border-radius: 6px;
  }

  .section-title {
    font-weight: 600;
    font-size: 14px;
    color: rgba(0, 0, 0, 0.85);
  }

  .section-fields {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .section-fields .ant-select {
    width: 100%;
  }

  .section-fields .ant-form-item {
    margin-bottom: 0;
  }
`;

export default AutomationStyled;

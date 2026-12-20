import { useAppState } from '@/hooks/use-app-state';
import { IDepartmentSettings } from '@/types/department-settings.model';
import { Button, Input, Select, Tooltip } from 'antd';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

interface CustomCode {
  id?: string | number;
  code?: string;
  description?: string;
}

interface Props {
  className?: string;
  currentSettings?: IDepartmentSettings;
  updateCurrentSettings?: (settings: IDepartmentSettings) => Promise<boolean>;
}

const SpecialCodesSection: React.FC<Props> = ({ className, currentSettings, updateCurrentSettings }) => {
  const { t } = useTranslation();
  const { hrPartners } = useAppState();
  const [codes, setCodes] = useState<CustomCode[]>([]);
  const [newDescription, setNewDescription] = useState<string>('');
  const [newCode, setNewCode] = useState<string | undefined>();
  const [saving, setSaving] = useState<boolean>(false);

  useEffect(() => {
    setCodes((currentSettings?.hr?.custom_hr_codes as CustomCode[]) ?? []);
  }, [currentSettings]);

  const persist = (nextCodes: CustomCode[]) => {
    if (!updateCurrentSettings) return;
    setSaving(true);
    updateCurrentSettings({
      hr: { ...currentSettings?.hr, custom_hr_codes: nextCodes },
    } as IDepartmentSettings)
      .then(() => setSaving(false))
      .catch(() => setSaving(false));
  };

  const onAdd = () => {
    if (!newDescription || !newCode) return;
    const next = [...codes, { description: newDescription, code: newCode }];
    setCodes(next);
    setNewDescription('');
    setNewCode(undefined);
    persist(next);
  };

  const onRemove = (index: number) => {
    const next = codes.filter((_, i) => i !== index);
    setCodes(next);
    persist(next);
  };

  const onDescriptionChange = (index: number, value: string) => {
    setCodes((prev) => prev.map((c, i) => (i === index ? { ...c, description: value } : c)));
  };

  const onCodeChange = (index: number, value: string) => {
    const next = codes.map((c, i) => (i === index ? { ...c, code: value } : c));
    setCodes(next);
    persist(next);
  };

  if (hrPartners.length === 0) {
    return null;
  }

  const codeOptions = hrPartners.flatMap((hr: any) =>
    (hr.codes ?? []).map((code: any) => (
      <Select.Option key={`code_${code.id}`} value={`${code.id}`}>
        {`${code.name} (${code.code})`}
      </Select.Option>
    )),
  );

  const filterOption = (input: string, option: any) =>
    (option?.children ?? '').toLowerCase().indexOf(input.toLowerCase()) >= 0;

  return (
    <section className={className}>
      <h3 className="section-title">
        {t('SETTINGS.HR.HR_RULES.SPECIAL_CODES.LABEL', 'Custom HR codes')}
        <Tooltip
          title={t(
            'SETTINGS.HR.HR_RULES.SPECIAL_CODES.TOOLTIP',
            'E.g. create a Telework code linked to Tw, then force it on a shift directly in the planning.',
          )}
        >
          <i className="icon-info-circled section-info" />
        </Tooltip>
      </h3>
      <p className="section-description">
        {t(
          'SETTINGS.HR.HR_RULES.SPECIAL_CODES.DESCRIPTION',
          'Shyfter lets you assign a special code to each of your shifts. These codes are used in exports and timesheets.',
        )}
      </p>

      <div className="code-row">
        <Input
          placeholder={t('GLOBAL.DESCRIPTION', 'Description')}
          value={newDescription}
          onChange={(e) => setNewDescription(e.target.value)}
          onPressEnter={onAdd}
        />
        <Select
          placeholder={t('SETTINGS.HR.SPECIAL_CODES.HR_PARTNER_CODE', 'Social secretariat code')}
          value={newCode}
          onChange={(value) => setNewCode(value)}
          optionFilterProp="children"
          filterOption={filterOption}
          getPopupContainer={(trigger) => trigger}
          allowClear
          showSearch
        >
          {codeOptions}
        </Select>
        <Button type="primary" onClick={onAdd} loading={saving} disabled={!newDescription || !newCode}>
          <i className="icon-plus" />
        </Button>
      </div>

      {codes.map((code, index) => (
        <div className="code-row" key={`custom_code_${code.id ?? index}`}>
          <Input
            value={code.description}
            onChange={(e) => onDescriptionChange(index, e.target.value)}
            onBlur={() => persist(codes)}
          />
          <Select
            value={code.code}
            onChange={(value) => onCodeChange(index, value)}
            optionFilterProp="children"
            filterOption={filterOption}
            getPopupContainer={(trigger) => trigger}
            showSearch
          >
            {codeOptions}
          </Select>
          <Button type="primary" danger onClick={() => onRemove(index)} loading={saving}>
            <i className="icon-minus" />
          </Button>
        </div>
      ))}
    </section>
  );
};

export default styled(SpecialCodesSection)`
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 20px;
  background: #fff;
  border: 1px solid #f0f0f0;
  border-radius: 8px;

  .section-title {
    margin: 0;
    font-weight: 600;
  }

  .section-info {
    margin-left: 6px;
    color: #8a94a6;
    cursor: help;
    font-size: 14px;
  }

  .section-description {
    color: #888;
    margin: 0 0 10px 0;
    max-width: 720px;
  }

  .code-row {
    display: flex;
    align-items: center;
    gap: 15px;
    margin-top: 10px;
  }

  .code-row > .ant-input {
    flex: 1;
  }

  .code-row > .ant-select {
    flex: 1;
  }

  @media screen and (max-width: 900px) {
    .code-row {
      flex-direction: column;
      align-items: stretch;
    }

    .code-row > .ant-btn {
      width: 100%;
    }
  }
`;

import React, { FC, useEffect, useState } from 'react';
import { message } from 'antd';
import { useTranslation } from 'react-i18next';
import { FormSelect } from './form/form-select';
import { useRandstadPositions, useUpdateRandstadProfilePosition } from './hooks';

type PositionSelectProps = {
  name: string;
  disabled?: boolean;
  required?: boolean;
  profileId?: string;
  value?: string | null;
  className?: string;
};

const PositionSelect: FC<PositionSelectProps> = ({ name, disabled, required, profileId, value, className }) => {
  const { t } = useTranslation();
  const [selectedValue, setSelectedValue] = useState<string | undefined>(value || undefined);

  const { positions, loading } = useRandstadPositions();

  const { updatePosition, isLoading: saving } = useUpdateRandstadProfilePosition(
    profileId,
    () => message.success(t('interim.position-updated')),
    () => message.error(t('GLOBAL.AN_ERROR_OCCURRED')),
  );

  useEffect(() => {
    setSelectedValue(value || undefined);
  }, [value]);

  return (
    <div className={className}>
      <FormSelect
        name={name}
        label={t('interim.position')}
        placeholder={t('interim.position-placeholder')}
        required={!profileId && required}
        loading={loading || saving}
        selectProps={{
          disabled: disabled || loading,
          allowClear: !required,
          options: positions.map((p) => ({ label: p.label, value: p.id })),
          ...(profileId
            ? {
                value: selectedValue,
                onChange: (val: string | undefined) => {
                  setSelectedValue(val);
                  updatePosition(val || null);
                },
              }
            : {}),
        }}
        formItemProps={profileId ? { name: undefined } : undefined}
      />
    </div>
  );
};

export default PositionSelect;

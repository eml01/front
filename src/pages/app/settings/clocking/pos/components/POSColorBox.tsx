import { IDepartmentSettings } from '@/types/department-settings.model';
import { POSColorKey, POSColorType } from '@/types/pos-colors.model';
import { Form, Tooltip } from 'antd';
import React, { useEffect, useState } from 'react';
import { ChromePicker } from 'react-color';

interface Props {
  color_key: POSColorKey;
  color: string | null;
  selected: string | null;
  _default: string;
  posColors: POSColorType[];
  currentSettings?: IDepartmentSettings | null;
  setPosColors: React.Dispatch<React.SetStateAction<POSColorType[]>>;
  setFormHasChanged: React.Dispatch<React.SetStateAction<boolean>>;
}

const SIZE = 44;

const CheckIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <path d="M5 13l4 4L19 7" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const PlusIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <path d="M12 5v14M5 12h14" stroke="#98A2B3" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

const swatchBase: React.CSSProperties = {
  width: SIZE,
  height: SIZE,
  borderRadius: 13,
  border: 'none',
  padding: 0,
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  transition: 'transform 0.12s ease, box-shadow 0.12s ease',
};

const POSColorBox: React.FC<Props> = ({
  color_key,
  color,
  selected,
  _default,
  posColors,
  currentSettings,
  setPosColors,
  setFormHasChanged,
}) => {
  const [custom, setCustom] = useState<string | null>();

  useEffect(() => {
    if (currentSettings?.pos && currentSettings.pos[color_key]) {
      const color_palette = posColors.find((palette) => palette.key === color_key);
      const edited_color_palette: POSColorType = {
        ...color_palette!,
        selected: currentSettings.pos[color_key],
        custom: posColors.some((color) => color.colors.includes(currentSettings.pos![color_key])),
      };
      if (!posColors.some((color) => color.colors.includes(currentSettings.pos![color_key]))) {
        setCustom(currentSettings.pos![color_key]);
      }
      setPosColors(posColors.map((color) => (color.key === color_key ? edited_color_palette : color)));
    }
  }, [currentSettings]);

  const onColorClick = () => {
    if (posColors.length && color) {
      setFormHasChanged(true);
      const color_palette = posColors.find((palette) => palette.key === color_key);
      const edited_color_palette: POSColorType = { ...color_palette!, selected: color };
      setPosColors(posColors.map((color) => (color.key === color_key ? edited_color_palette : color)));
    }
  };

  const onPlusClick = () => {
    if (custom) {
      setFormHasChanged(true);
      const color_palette = posColors.find((palette) => palette.key === color_key);
      const edited_color_palette: POSColorType = { ...color_palette!, selected: custom, custom: true };
      setPosColors(posColors.map((color) => (color.key === color_key ? edited_color_palette : color)));
    }
  };

  const onChange = (e: any) => {
    if (e && e.hex) {
      setFormHasChanged(true);
      const hex = e.hex;
      setCustom(hex);
      const color_palette = posColors.find((palette) => palette.key === color_key);
      const edited_color_palette: POSColorType = { ...color_palette!, selected: hex, custom: true };
      setPosColors(posColors.map((color) => (color.key === color_key ? edited_color_palette : color)));
    }
  };

  if (color) {
    const isSelected = selected ? color === selected : color === _default;
    return (
      <Form.Item name={color_key} style={{ margin: 0 }}>
        <button
          type="button"
          onClick={onColorClick}
          style={{
            ...swatchBase,
            backgroundColor: color,
            boxShadow: isSelected
              ? `0 0 0 3px #fff, 0 0 0 5px ${color}, 0 2px 6px rgba(16,24,40,0.18)`
              : '0 1px 2px rgba(16,24,40,0.12), inset 0 0 0 1px rgba(0,0,0,0.05)',
          }}
        >
          {isSelected && <CheckIcon />}
        </button>
      </Form.Item>
    );
  }

  const customSelected = !!custom && custom === selected;
  return (
    <Form.Item name={color_key} style={{ margin: 0 }}>
      <Tooltip placement="right" overlay={<ChromePicker color={custom ? custom : '#22EF84'} onChange={onChange} />}>
        <button
          type="button"
          onClick={onPlusClick}
          style={{
            ...swatchBase,
            backgroundColor: custom ? custom : '#fff',
            border: custom ? 'none' : '2px dashed #D0D5DD',
            boxShadow: customSelected
              ? `0 0 0 3px #fff, 0 0 0 5px ${custom}, 0 2px 6px rgba(16,24,40,0.18)`
              : custom
              ? '0 1px 2px rgba(16,24,40,0.12), inset 0 0 0 1px rgba(0,0,0,0.05)'
              : 'none',
          }}
        >
          {customSelected ? <CheckIcon /> : !custom ? <PlusIcon /> : null}
        </button>
      </Tooltip>
    </Form.Item>
  );
};

export default POSColorBox;

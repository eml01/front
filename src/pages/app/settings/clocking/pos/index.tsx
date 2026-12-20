import AppContext from '@/pages/app/context';
import { IDepartmentSettings } from '@/types/department-settings.model';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { POSColorType } from '@/types/pos-colors.model';
import { ISettingsListElement } from '@/types/settings/list-element.model';
import { handleError, hasFeature, isAdmin } from '@/utils';
import { Form, Select, Switch } from 'antd';
import { SelectValue } from 'antd/es/select';
import Paragraph from 'antd/lib/typography/Paragraph';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import SettingsForm from '../../components/SettingsForm';
import POSColor from './components/POSColor';
import POSLogo from './components/POSLogo';
import POSPreview from './components/POSPreview';

interface Props {
  className?: string;
  currentSettings?: IDepartmentSettings | null;
  updateCurrentSettings: (settings: IDepartmentSettings) => Promise<boolean>;
}

const ClockingPos: React.FC<Props> = ({ className, currentSettings, updateCurrentSettings }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartment, activeSection, sections, loadingSections, features, featuresContext },
    dispatch,
  } = useContext(AppContext);
  const [form] = Form.useForm();
  const [formHasChanged, setFormHasChanged] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [posColors, setPosColors] = useState<POSColorType[]>([]);
  const [reseting, setReseting] = useState<boolean>(false);
  const [commentActive, setCommentActive] = useState<boolean>(false);
  const [apiKeySectionId, setApiKeySectionId] = useState<string | null>(activeSection || null);
  const [checked, setChecked] = useState<(string | null)[]>([]);
  const [bgMode, setBgMode] = useState<string>('teal');

  // POS v4 n'utilise du backend que la couleur d'accent (pos.primary) + le logo.
  const V4_ACCENTS = ['#22EF84', '#2A6FDB', '#F5853F', '#EC6390', '#7C5BD6', '#005961'];
  const POS_COLORS: POSColorType[] = [
    {
      title: t('SETTINGS.ACCOUNT.APPS.POS.COLORS.PRIMARY'),
      key: 'primary',
      colors: V4_ACCENTS,
      selected: !reseting ? (currentSettings?.pos?.primary ? currentSettings?.pos.primary : null) : V4_ACCENTS[0],
      custom: !reseting ? (currentSettings?.pos?.primary ? true : false) : false,
    },
  ];

  // Arrière-plan POS v4 : teal | light | dark (settingsStore.mode). Sauvé dans pos.background.
  const BG_MODES: { key: string; swatch: string; label: string }[] = [
    { key: 'teal', swatch: '#00747F', label: t('SETTINGS.ACCOUNT.APPS.POS.THEMES.TEAL') },
    { key: 'light', swatch: '#ECFFF6', label: t('SETTINGS.ACCOUNT.APPS.POS.THEMES.LIGHT') },
    { key: 'dark', swatch: '#26323F', label: t('SETTINGS.ACCOUNT.APPS.POS.THEMES.DARK') },
  ];

  const onBgChange = (key: string) => {
    setBgMode(key);
    setFormHasChanged(true);
  };

  useEffect(() => {
    if (activeSection) {
      setApiKeySectionId(activeSection);
    } else {
      setApiKeySectionId(null);
    }
  }, [activeSection]);

  useEffect(() => {
    onReset();
  }, [currentSettings]);

  useEffect(() => {
    setPosColors(POS_COLORS);
    if (reseting) {
      setBgMode('teal');
      setFormHasChanged(true);
    }
  }, [reseting]);

  const onPosColorsReset = () => {
    setReseting(true);
  };

  const onChangeApiKeySection = (value: SelectValue) => {
    setApiKeySectionId(value as string);
  };

  const updateForm = (c: any, e: any, name: any) => {
    setChecked(c ? [...checked, name] : checked.filter((el) => el != name));
  };

  const elements = [
    {
      title: t('GLOBAL.GENERAL'),
      visible: isAdmin(activeDepartment!.role!),
    },
    {
      title: t('GLOBAL.API_KEY'),
      visible: true,
    },
  ];
  const lists: ISettingsListElement[][][] = [
    [
      [
        {
          label: t('SETTINGS.CLOCKING.POS.AUTO_PICTURE.LABEL'),
          description: t('SETTINGS.CLOCKING.POS.AUTO_PICTURE.DESCRIPTION'),
          name: ['department', 'tablet_picture'],
          valuePropName: 'checked',
          style: { margin: 0 },
          element: (
            <Switch
              defaultChecked={currentSettings?.department?.tablet_picture}
              onChange={(checked, e) => updateForm(checked, e, 'tablet_picture')}
            />
          ),
          show: hasFeature(features, FeatureSlug.CLOCKING_PICTURE),
        },
        {
          label: t('SETTINGS.CLOCKING.POS.RANDOM_PICTURE.LABEL'),
          description: t('SETTINGS.CLOCKING.POS.RANDOM_PICTURE.DESCRIPTION'),
          name: ['department', 'random_picture'],
          valuePropName: 'checked',
          style: { margin: 0 },
          element: <Switch defaultChecked={currentSettings?.department?.random_picture} />,
          show: hasFeature(features, FeatureSlug.CLOCKING_PICTURE) && checked.includes('tablet_picture'),
          shouldUpdate: (prevValues, curValues) => {
            return prevValues.department?.random_picture !== curValues.department?.random_picture;
          },
          newBadge: '2025-03-01',
        },
        {
          label: t('SETTINGS.CLOCKING.POS.DISPLAY_CLOCKING_DETAILS.LABEL'),
          description: t('SETTINGS.CLOCKING.POS.DISPLAY_CLOCKING_DETAILS.DESCRIPTION'),
          name: ['pos', 'clocking_details'],
          valuePropName: 'checked',
          style: { margin: 0 },
          element: <Switch defaultChecked={currentSettings?.pos?.clocking_details} />,
          show: true,
        },
        {
          label: t('SETTINGS.CLOCKING.POS.DISPLAY_CLOCKING_DURATION.LABEL'),
          description: t('SETTINGS.CLOCKING.POS.DISPLAY_CLOCKING_DURATION.DESCRIPTION'),
          name: ['pos', 'worked_hours'],
          valuePropName: 'checked',
          style: { margin: 0 },
          element: <Switch defaultChecked={currentSettings?.pos?.worked_hours} />,
          show: true,
        },
        {
          label: t('SETTINGS.CLOCKING.POS.ACTIVATE_CLOCKOUT_COMMENT.LABEL'),
          description: t('SETTINGS.CLOCKING.POS.ACTIVATE_CLOCKOUT_COMMENT.DESCRIPTION'),
          name: ['pos', 'comment'],
          valuePropName: 'checked',
          style: { margin: 0 },
          element: (
            <Switch defaultChecked={currentSettings?.pos?.comment} onChange={(checked) => setCommentActive(checked)} />
          ),
          show: true,
        },
        {
          label: t('SETTINGS.CLOCKING.POS.COMMENT_MANDATORY.LABEL'),
          description: t('SETTINGS.CLOCKING.POS.COMMENT_MANDATORY.DESCRIPTION'),
          name: ['pos', 'comment_mandatory'],
          valuePropName: 'checked',
          style: { margin: 0 },
          element: <Switch defaultChecked={currentSettings?.pos?.comment_mandatory} />,
          show: commentActive,
        },
      ],
      [
        {
          label: t('SETTINGS.CLOCKING.POS.CUSTOM_POS.LABEL'),
          description: t('SETTINGS.CLOCKING.POS.CUSTOM_POS.DESCRIPTION'),
          name: ['pos'],
          style: { margin: 0 },
          element: (
            <button type="button" onClick={onPosColorsReset}>
              {t('GLOBAL.RESET')}
            </button>
          ),
          show: true,
          newBadge: '2026-09-01',
        },
        {
          label: '',
          description: '',
          style: { margin: 0 },
          element: (
            <div
              style={{
                display: 'flex',
                gap: 48,
                marginTop: 20,
                paddingBottom: 8,
                flexWrap: 'wrap',
                alignItems: 'flex-start',
              }}
            >
              {/* Contrôles empilés : logo + couleur principale + arrière-plan */}
              <div style={{ flex: '1 1 300px', minWidth: 280, display: 'flex', flexDirection: 'column', gap: 28 }}>
                {/* Logo */}
                <div>
                  <span style={{ fontSize: 14, fontWeight: 600, color: '#344054' }}>{t('GLOBAL.COMPANY_LOGO')}</span>
                  <div style={{ marginTop: 16 }}>
                    <POSLogo currentSettings={currentSettings} />
                  </div>
                </div>

                {/* Couleur principale */}
                <div>
                  {posColors.map((color) => (
                    <POSColor
                      color={color}
                      posColors={posColors}
                      setPosColors={setPosColors}
                      setFormHasChanged={setFormHasChanged}
                      currentSettings={currentSettings}
                    />
                  ))}
                </div>

                {/* Arrière-plan (Teal / Clair / Sombre) */}
                <div>
                  <span style={{ fontSize: 14, fontWeight: 600, color: '#344054' }}>
                    {t('SETTINGS.ACCOUNT.APPS.POS.COLORS.BACKGROUND')}
                  </span>
                  <div style={{ display: 'flex', gap: 12, marginTop: 16, flexWrap: 'wrap' }}>
                    {BG_MODES.map((m) => {
                      const isSelected = bgMode === m.key;
                      const accent = posColors[0]?.selected || V4_ACCENTS[0];
                      return (
                        <button
                          key={m.key}
                          type="button"
                          onClick={() => onBgChange(m.key)}
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 8,
                            width: 96,
                            padding: 8,
                            cursor: 'pointer',
                            background: '#fff',
                            borderRadius: 12,
                            border: isSelected ? `2px solid ${accent}` : '2px solid #EAECF0',
                            boxShadow: isSelected ? `0 0 0 3px ${accent}22` : 'none',
                            transition: 'border-color 0.12s ease, box-shadow 0.12s ease',
                          }}
                        >
                          <div
                            style={{
                              height: 44,
                              borderRadius: 8,
                              background: m.swatch,
                              boxShadow: 'inset 0 0 0 1px rgba(16,24,40,0.08)',
                            }}
                          />
                          <span style={{ fontSize: 13, fontWeight: 600, color: '#344054', textAlign: 'left' }}>
                            {m.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Aperçu */}
              <div>
                <span style={{ fontSize: 14, fontWeight: 600, color: '#344054' }}>{t('GLOBAL.PREVIEWS')}</span>
                <div
                  style={{
                    marginTop: 16,
                    width: 576,
                    height: 384,
                    maxWidth: '100%',
                    overflow: 'hidden',
                    borderRadius: 18,
                    boxShadow: '0 24px 48px -20px rgba(6,25,28,0.45)',
                  }}
                >
                  <div style={{ width: 1440, height: 960, transform: 'scale(0.4)', transformOrigin: 'top left' }}>
                    <POSPreview
                      posColors={posColors}
                      mode={bgMode}
                      establishmentName={activeDepartment?.company}
                      logo={currentSettings?.pos?.logo}
                    />
                  </div>
                </div>
              </div>
            </div>
          ),
          elementBelow: true,
          show: true,
        },
      ],
    ],
    [
      [
        {
          label: t('SETTINGS.CLOCKING.POS.API_KEY.LABEL'),
          description: t('SETTINGS.CLOCKING.POS.API_KEY.DESCRIPTION'),
          style: { margin: 0 },
          element: (
            <Paragraph keyboard copyable style={{ fontSize: 16, marginTop: 15 }}>
              {currentSettings?.department?.api_key}
            </Paragraph>
          ),
          elementBelow: true,
          show: true,
        },
        {
          label: t('SETTINGS.CLOCKING.POS.API_KEY_SECTION.LABEL'),
          description: t('SETTINGS.CLOCKING.POS.API_KEY_SECTION.DESCRIPTION'),
          style: { margin: 0 },
          element: (
            <div style={{ display: 'flex', alignItems: 'center', gap: 15 }}>
              <Select
                loading={loadingSections}
                disabled={loadingSections}
                showSearch
                optionFilterProp="children"
                placeholder={t('GLOBAL.SECTIONS')}
                filterOption={(input, option) => option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
                style={{ maxWidth: '33%' }}
                size="large"
                onChange={onChangeApiKeySection}
                value={apiKeySectionId as any}
                allowClear
              >
                {sections.map((section) => (
                  <Select.Option value={section.id!}>{section.name}</Select.Option>
                ))}
              </Select>
              {apiKeySectionId && (
                <Paragraph keyboard copyable style={{ fontSize: 16, marginTop: 15, maxWidth: '66%' }}>
                  {`${currentSettings?.department?.api_key}#sectionId=${apiKeySectionId}`}
                </Paragraph>
              )}
            </div>
          ),
          elementBelow: true,
          show: hasFeature(features, FeatureSlug.SECTIONS) && sections.length > 0,
        },
      ],
    ],
  ];

  const onReset = () => {
    setFormHasChanged(false);
    form.resetFields();
    setPosColors(POS_COLORS);
    setBgMode(currentSettings?.pos?.background || 'teal');
    if (currentSettings) {
      if (currentSettings.pos?.comment) {
        setCommentActive(currentSettings.pos.comment);
      } else {
        setCommentActive(false);
      }
    }
    if (currentSettings?.department) {
      setChecked(
        Object.entries(currentSettings?.department).map(([key, value]: any) =>
          value == true || (value !== undefined && value > 1) ? key : null,
        ),
      );
    }
    form.setFieldsValue(currentSettings);
  };

  const onValuesChanged = () => {
    setFormHasChanged(true);
  };

  const onFinish = (values: any) => {
    setLoading(true);
    posColors.forEach((color) => {
      if (color.selected) {
        values = { ...values, pos: { ...values.pos, [color.key]: color.selected } };
      }
    });
    values = { ...values, pos: { ...values.pos, background: bgMode } };
    updateCurrentSettings(values)
      .then(() => {})
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  return (
    <div className={className}>
      <h2>Shyfter POS</h2>
      <SettingsForm
        form={form}
        formHasChanged={formHasChanged}
        elements={elements}
        lists={lists}
        loading={loading}
        onFinish={onFinish}
        onReset={onReset}
        onValuesChange={onValuesChanged}
      />
    </div>
  );
};

export default styled(ClockingPos)``;

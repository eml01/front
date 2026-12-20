import { deleteRupSetting, IRupColumn } from '@/api/rup';
import Icon from '@/components/icon/Icon';
import AppContext from '@/pages/app/context';
import { IDepartmentSettings } from '@/types/department-settings.model';
import { IField } from '@/types/field.model';
import { ISettingsListElement } from '@/types/settings/list-element.model';
import { handleError, isCountry } from '@/utils';
import { faTrashCan } from '@fortawesome/free-solid-svg-icons';
import { Alert, Button, Card, Form, message, Select, Tooltip } from 'antd';
import arrayMove from 'array-move';
import Axios from 'axios';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SortableContainer, SortableElement } from 'react-sortable-hoc';
import styled from 'styled-components';
import SettingsForm from '../../components/SettingsForm';

const { Option } = Select;

interface Props {
  className?: string;
  currentSettings?: IDepartmentSettings | null;
  updateCurrentSettings: (settings: IDepartmentSettings) => Promise<boolean>;
}

const SortableItem = SortableElement(
  ({
    item,
    onRemove,
    t,
  }: {
    item: IRupColumn;
    onRemove: (id: number | undefined) => void;
    t: (key: string) => string;
  }) => (
    <div
      style={{
        padding: '12px 16px',
        marginBottom: '8px',
        backgroundColor: '#f5f5f5',
        borderRadius: '4px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        cursor: 'move',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
        <i className="icon-menu" style={{ color: '#999', fontSize: '16px' }} />
        <span style={{ fontWeight: 500 }}>{item.display_label}</span>
        <span style={{ color: '#999', fontSize: '12px' }}>
          (
          {item.field_source === 'profile'
            ? t('SETTINGS.HR.RUP.PROFILE_FIELD')
            : item.field_source === 'contract'
            ? t('SETTINGS.HR.RUP.CONTRACT_FIELD')
            : item.field_source === 'computed'
            ? t('SETTINGS.HR.RUP.COMPUTED_FIELD')
            : t('SETTINGS.HR.RUP.CUSTOM_FIELD')}
          )
        </span>
      </div>
      <Tooltip title={t('SETTINGS.HR.RUP.REMOVE_COLUMN_TOOLTIP') || 'Retirer cette colonne'}>
        <Button
          type="link"
          danger
          size="small"
          onClick={() => onRemove(item.id)}
          style={{ padding: '0 8px' }}
          icon={<Icon icon={faTrashCan} />}
        />
      </Tooltip>
    </div>
  ),
);

const SortableList = SortableContainer(
  ({
    items,
    onRemove,
    onSelectField,
    onCancelAdd,
    addingNewColumn,
    standardProfileFields,
    standardContractFields,
    availableFields,
    t,
  }: {
    items: IRupColumn[];
    onRemove: (id: number | undefined) => void;
    onSelectField: (value: string) => void;
    onCancelAdd: () => void;
    addingNewColumn: boolean;
    standardProfileFields: Array<{ key: string; label: string }>;
    standardContractFields: Array<{ key: string; label: string }>;
    availableFields: IField[];
    t: (key: string) => string;
  }) => {
    const [selectOpen, setSelectOpen] = React.useState<boolean>(false);

    React.useEffect(() => {
      if (addingNewColumn) {
        setSelectOpen(true);
      }
    }, [addingNewColumn]);

    // Filtrer les champs déjà utilisés
    const usedProfileFields = items.filter((col) => col.field_source === 'profile').map((col) => col.field_key);
    const usedContractFields = items.filter((col) => col.field_source === 'contract').map((col) => col.field_key);
    const usedCustomFieldIds = items
      .filter((col) => col.field_source === 'custom_field' && col.field_id !== null)
      .map((col) => col.field_id as number);

    const availableProfileFields = standardProfileFields.filter(
      (field: { key: string; label: string }) => !usedProfileFields.includes(field.key),
    );
    const availableContractFields = standardContractFields.filter(
      (field: { key: string; label: string }) => !usedContractFields.includes(field.key),
    );
    const availableCustomFields = availableFields.filter(
      (field: IField) => field.id && !usedCustomFieldIds.includes(parseInt(field.id)),
    );
    return (
      <div>
        {items.map((item, index) => (
          <SortableItem key={`item-${item.id || index}`} index={index} item={item} onRemove={onRemove} t={t} />
        ))}
        {addingNewColumn && (
          <div
            style={{
              padding: '12px 16px',
              marginBottom: '8px',
              backgroundColor: '#fff3cd',
              borderRadius: '4px',
              border: '1px solid #ffc107',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <Select
              style={{ flex: 1 }}
              placeholder={t('SETTINGS.HR.RUP.SELECT_FIELD')}
              onChange={onSelectField}
              showSearch
              autoFocus
              open={selectOpen}
              onDropdownVisibleChange={setSelectOpen}
              filterOption={(input, option) => {
                const label = (option?.label as string) || String(option?.children || '');
                return label.toLowerCase().indexOf(input.toLowerCase()) >= 0;
              }}
            >
              {availableProfileFields.length > 0 && (
                <Select.OptGroup label={t('SETTINGS.HR.RUP.PROFILE_FIELD')}>
                  {availableProfileFields.map((field) => (
                    <Option key={`profile_${field.key}`} value={`profile_${field.key}`} label={field.label}>
                      {field.label}
                    </Option>
                  ))}
                </Select.OptGroup>
              )}
              {availableContractFields.length > 0 && (
                <Select.OptGroup label={t('SETTINGS.HR.RUP.CONTRACT_FIELD')}>
                  {availableContractFields.map((field) => (
                    <Option key={`contract_${field.key}`} value={`contract_${field.key}`} label={field.label}>
                      {field.label}
                    </Option>
                  ))}
                </Select.OptGroup>
              )}
              {availableCustomFields.length > 0 && (
                <Select.OptGroup label={t('SETTINGS.HR.RUP.CUSTOM_FIELD')}>
                  {availableCustomFields.map((field) => (
                    <Option key={field.id} value={field.id} label={field.name}>
                      {field.name}
                    </Option>
                  ))}
                </Select.OptGroup>
              )}
            </Select>
            <Button type="link" danger size="small" onClick={onCancelAdd} style={{ padding: '0 8px' }}>
              <i className="icon-close" />
            </Button>
          </div>
        )}
      </div>
    );
  },
);

const HrRup: React.FC<Props> = ({ className, currentSettings, updateCurrentSettings }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartment, activeDepartmentId },
  } = useContext(AppContext);
  const [form] = Form.useForm();
  const [rupColumns, setRupColumns] = useState<IRupColumn[]>([]);
  const [availableFields, setAvailableFields] = useState<IField[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [formHasChanged, setFormHasChanged] = useState<boolean>(false);
  const [addingNewColumn, setAddingNewColumn] = useState<boolean>(false);

  // Champs profile disponibles (hors ceux par défaut: last_name, first_name, nationality, birthdate, birthplace, gender, national_number)
  const standardProfileFields: Array<{ key: string; label: string }> = [
    { key: 'email', label: t('SETTINGS.HR.RUP.FIELD_EMAIL') || 'Email' },
    { key: 'phone', label: t('SETTINGS.HR.RUP.FIELD_PHONE') || 'Téléphone' },
  ];

  // Champs contract disponibles (hors ceux par défaut)
  const standardContractFields: Array<{ key: string; label: string }> = [
    { key: 'start_date', label: t('SETTINGS.HR.RUP.FIELD_START_DATE') || 'Date de début' },
    { key: 'end_date', label: t('SETTINGS.HR.RUP.FIELD_END_DATE') || 'Date de fin' },
    { key: 'hours_week', label: t('SETTINGS.HR.RUP.FIELD_HOURS_WEEK') || 'Heures par semaine' },
  ];

  useEffect(() => {
    onReset();
  }, [currentSettings]);

  const getDefaultColumns = (): IRupColumn[] => {
    return [];
  };

  useEffect(() => {
    if (activeDepartmentId) {
      const cancelTokenSource = Axios.CancelToken.source();
      Axios.get(`${process.env.REACT_APP_API_URL}/v3/users-fields`, {
        params: {
          departmentId: activeDepartmentId,
        },
        cancelToken: cancelTokenSource.token,
      })
        .then((response) => {
          setAvailableFields(response.data);
        })
        .catch((error) => {
          if (!Axios.isCancel(error)) {
            console.error(error);
          }
        });

      return () => {
        cancelTokenSource.cancel();
      };
    }
  }, [activeDepartmentId]);

  const onSortEnd = ({ oldIndex, newIndex }: { oldIndex: number; newIndex: number }) => {
    const newColumns = arrayMove(rupColumns, oldIndex, newIndex).map((col, index) => ({
      ...col,
      position: index + 1,
    }));
    setRupColumns(newColumns);
    setFormHasChanged(true);
  };

  const onRemoveColumn = async (id: number | undefined) => {
    if (id && activeDepartmentId) {
      // Appeler l'API pour supprimer la colonne
      try {
        await deleteRupSetting(id, activeDepartmentId);
        setRupColumns(rupColumns.filter((col) => col.id !== id));
        message.success(t('SETTINGS.HR.RUP.COLUMN_REMOVED_SUCCESS') || 'Colonne supprimée avec succès');
        setFormHasChanged(true);
      } catch (error) {
        handleError(error);
      }
    } else {
      // For new columns without id, remove by index
      const index = rupColumns.findIndex((col) => !col.id);
      if (index !== -1) {
        const newColumns = [...rupColumns];
        newColumns.splice(index, 1);
        setRupColumns(newColumns.map((col, idx) => ({ ...col, position: idx + 1 })));
        setFormHasChanged(true);
      }
    }
  };

  const onStartAddColumn = () => {
    setAddingNewColumn(true);
    setFormHasChanged(true);
  };

  const onCancelAddColumn = () => {
    setAddingNewColumn(false);
  };

  const onSelectField = (fieldValue: string) => {
    if (!fieldValue) {
      return;
    }

    // Déterminer le type de champ et extraire les informations
    let fieldSource: 'profile' | 'contract' | 'computed' | 'custom_field';
    let displayLabel = '';
    let fieldKey = fieldValue;
    let fieldId: number | null = null;

    // Vérifier si c'est un champ profil (commence par "profile_")
    if (fieldValue.startsWith('profile_')) {
      fieldSource = 'profile';
      const actualKey = fieldValue.replace('profile_', '');
      const field = standardProfileFields.find((f) => f.key === actualKey);
      displayLabel = field?.label || actualKey;
      fieldKey = actualKey;
    } else if (fieldValue.startsWith('contract_')) {
      // C'est un champ contrat
      fieldSource = 'contract';
      const actualKey = fieldValue.replace('contract_', '');
      const field = standardContractFields.find((f) => f.key === actualKey);
      displayLabel = field?.label || actualKey;
      fieldKey = actualKey;
    } else {
      // C'est un champ personnalisé
      fieldSource = 'custom_field';
      const field = availableFields.find((f) => f.id === fieldValue);
      displayLabel = field?.name || fieldValue;
      fieldKey = fieldValue;
      fieldId = parseInt(fieldValue);
    }

    // Vérifier si la colonne existe déjà
    const alreadyExists = rupColumns.some((col) => {
      if (fieldSource === 'profile' || fieldSource === 'contract') {
        return col.field_source === fieldSource && col.field_key === fieldKey;
      } else {
        return col.field_source === 'custom_field' && col.field_id === fieldId;
      }
    });

    if (alreadyExists) {
      message.warning(t('SETTINGS.HR.RUP.COLUMN_ALREADY_EXISTS'));
      setAddingNewColumn(false);
      return;
    }

    const newColumn: IRupColumn = {
      field_source: fieldSource,
      field_key: fieldKey,
      display_label: displayLabel,
      position: rupColumns.length + 1,
      field_id: fieldId,
    };

    setRupColumns([...rupColumns, newColumn]);
    setAddingNewColumn(false);
    setFormHasChanged(true);
  };

  const onReset = () => {
    setFormHasChanged(false);
    setAddingNewColumn(false);
    if (currentSettings && (currentSettings.hr as any)?.rup) {
      setRupColumns((currentSettings.hr as any).rup as IRupColumn[]);
    } else {
      setRupColumns(getDefaultColumns());
    }
    form.resetFields();
    form.setFieldsValue({ ...currentSettings });
  };

  const onValuesChanged = () => {
    setFormHasChanged(true);
  };

  const onFinish = (values: any) => {
    setLoading(true);
    const settingsToUpdate = {
      hr: {
        rup: rupColumns.map((col, index) => ({
          ...col,
          position: index + 1,
        })),
      },
    };

    updateCurrentSettings(settingsToUpdate as IDepartmentSettings)
      .then(() => {
        setFormHasChanged(false);
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  if (!isCountry(activeDepartment!, ['FR'])) {
    return (
      <div className={className}>
        <h2>{t('SETTINGS.HR.RUP.TITLE')}</h2>
        <p>{t('SETTINGS.HR.RUP.ONLY_FRANCE')}</p>
      </div>
    );
  }

  const rupConfigurationElement = (
    <>
      <Alert message={t('SETTINGS.HR.RUP.INFO_MESSAGE')} type="warning" showIcon style={{ marginTop: 15 }} />
      <Card style={{ marginTop: 15 }}>
        {rupColumns.length === 0 && !addingNewColumn ? (
          <p style={{ color: '#999', textAlign: 'center', padding: '40px' }}>{t('SETTINGS.HR.RUP.NO_COLUMNS')}</p>
        ) : (
          <SortableList
            items={rupColumns}
            onSortEnd={onSortEnd}
            onRemove={onRemoveColumn}
            onSelectField={onSelectField}
            onCancelAdd={onCancelAddColumn}
            addingNewColumn={addingNewColumn}
            standardProfileFields={standardProfileFields}
            standardContractFields={standardContractFields}
            availableFields={availableFields}
            t={t}
          />
        )}
        {!addingNewColumn && (
          <div
            style={{
              padding: '12px 16px',
              marginTop: '8px',
              backgroundColor: '#fafafa',
              borderRadius: '4px',
              border: '1px dashed #d9d9d9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'all 0.3s',
            }}
            onClick={onStartAddColumn}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#f0f0f0';
              e.currentTarget.style.borderColor = '#bfbfbf';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#fafafa';
              e.currentTarget.style.borderColor = '#d9d9d9';
            }}
          >
            <Button
              type="text"
              icon={<i className="icon-plus" style={{ marginRight: '8px' }} />}
              style={{ border: 'none', background: 'transparent', boxShadow: 'none', color: '#666' }}
            >
              {t('SETTINGS.HR.RUP.ADD_COLUMN')}
            </Button>
          </div>
        )}
      </Card>
    </>
  );

  const elements = [
    {
      title: t('GLOBAL.GENERAL'),
      visible: true,
    },
  ];

  const lists: ISettingsListElement[][][] = [
    [
      [
        {
          label: t('SETTINGS.HR.RUP.COLUMNS_CONFIGURATION'),
          description: t('SETTINGS.HR.RUP.DESCRIPTION'),
          name: ['hr', 'rup'],
          element: rupConfigurationElement,
          elementBelow: true,
          show: true,
        },
      ],
    ],
  ];

  return (
    <div className={className}>
      <h2>{t('SETTINGS.HR.RUP.TITLE')}</h2>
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

export default styled(HrRup)`
  .ant-card {
    margin-bottom: 24px;
  }
`;

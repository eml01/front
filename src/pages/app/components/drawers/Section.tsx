import ScrollToTop from '@/components/ScrollToTop';
import { useWindowSize } from '@/hooks/use-window-size';
import AppContext from '@/pages/app/context';
import { useAcertaOptions } from '@/pages/app/settings/hr/acerta/hooks';
import { IAddress } from '@/types/address.model';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { ISection } from '@/types/section.model';
import { hasFeature } from '@/utils';
import { Button, Drawer, Form, Input, Modal, Select } from 'antd';
import axios from 'axios';
import _ from 'lodash';
import React, { useCallback, useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import CustomColorPicker from '../CustomColorPicker';
import PlaceAutocomplete from '../PlaceAutocomplete';
import ValidationMessages from '../ValidationMessages';

type UpdateProLocation = { id: string; name: string };

interface Props {
  className?: string;
  visible: boolean;
  section?: ISection | null;
  onClose: () => void;
  onSave: (result: ISection) => void;
  locations?: UpdateProLocation[];
}

const DrawerSection: React.FC<Props> = ({ className, visible, section, onClose, onSave, locations: locationsProp }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const [form] = Form.useForm();
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const { windowSize, drawerWidth } = useWindowSize();
  const [address, setAddress] = useState<IAddress | null>(null);

  useEffect(() => {
    const fieldsValue: any = {
      name: undefined,
      shortcode: undefined,
      address: undefined,
      background: '#03a9f4',
      ay_location_id: undefined,
      update_pro_location_id: undefined,
      jointCommittee: undefined,
      employmentType: undefined,
      ebloxBranchNumber: undefined,
    };

    if (section) {
      const values = _(section)
        .pick([
          'name',
          'shortcode',
          'background',
          'price',
          'address',
          'ay_location_id',
          'update_pro_location_id',
          'jointCommittee',
          'employmentType',
          'ebloxBranchNumber',
        ])
        .value();
      fieldsValue.name = values.name;
      fieldsValue.shortcode = values.shortcode;
      fieldsValue.background = values.background || '#ffffff';
      fieldsValue.address = section.address?.address;
      fieldsValue.ay_location_id = values.ay_location_id;
      fieldsValue.update_pro_location_id = values.update_pro_location_id;
      fieldsValue.jointCommittee = values.jointCommittee;
      fieldsValue.employmentType = values.employmentType;
      fieldsValue.ebloxBranchNumber = values.ebloxBranchNumber ?? undefined;
      setAddress(values.address ? values.address : null);
    } else {
      setAddress(null);
    }
    form.setFieldsValue(fieldsValue);
    // eslint-disable-next-line
  }, [section]);

  const {
    state: { activeDepartmentId, activeDepartment, features, featuresContext },
  } = useContext(AppContext);
  const hasAcertaSync = hasFeature(features, FeatureSlug.ACERTA_SYNC);
  const hasEbloxSync = hasFeature(features, FeatureSlug.EBLOX_SYNC);
  const { jointCommittees, employmentTypes, isLoading: isLoadingAcertaOptions } = useAcertaOptions(hasAcertaSync);

  const locations = locationsProp ?? [];

  const initialValues: any = {
    background: '#03a9f4',
  };

  const onAddressChange = useCallback(
    (address: IAddress) => {
      form.setFieldsValue({
        address: address.fullAddress,
      });
      setAddress(address);
    },
    [form],
  );

  const onFinish = async (values: any) => {
    setIsSaving(true);
    let userStatusResponse;

    try {
      if (section && !_.isEmpty(section)) {
        userStatusResponse = await axios.patch(
          `${process.env.REACT_APP_API_URL}/v3/sections/${section.id!}`,
          {
            ...values,
            address,
          },
          {
            params: {
              departmentId: activeDepartmentId,
            },
          },
        );
      } else {
        userStatusResponse = await axios.post(
          `${process.env.REACT_APP_API_URL}/v3/sections`,
          {
            departmentId: activeDepartmentId,
            ...values,
            address,
          },
          {
            params: {
              departmentId: activeDepartmentId,
            },
          },
        );
      }

      if (userStatusResponse) {
        onSave({
          ...userStatusResponse?.data.section,
        });
        onClose();
      } else {
        onClose();
      }
    } catch (error: any) {
      if (error?.response?.status === 403 && error?.response?.data?.error === 'sections_quota_reached') {
        Modal.error({
          icon: null,
          title: t('SETTINGS.SECTIONS.QUOTA.LIMIT_REACHED_SHORT'),
          content: (
            <span>
              {t('SETTINGS.SECTIONS.QUOTA.CONTACT_SALES')}{' '}
              <a href={`mailto:${featuresContext?.salesManagerEmail || 'sales@shyfter.co'}`}>
                {featuresContext?.salesManagerEmail || 'sales@shyfter.co'}
              </a>
            </span>
          ),
          okText: t('GLOBAL.OK'),
        });
      } else if (error && error.response && error.response.data && error.response.data.errors) {
        const messages = Object.values(error.response.data.errors).map((array: any) => array.join(','));
        if (messages.length > 0) {
          Modal.confirm({
            className: 'modal-danger',
            icon: null,
            title: t('GLOBAL.ERROR(S)'),
            content: <ValidationMessages messages={messages} />,
            cancelText: t('GLOBAL.CANCEL'),
            okText: t('GLOBAL.OK'),
          });
        }
      }
    }
    setIsSaving(false);
  };

  return (
    <Drawer
      forceRender={true}
      maskClosable={false}
      title={section?.id ? t('SECTIONS.SECTION_MODIFICATION') : t('SECTIONS.ADDING_SECTION')}
      placement="right"
      visible={visible}
      destroyOnClose={true}
      onClose={onClose}
      className={className}
      width={drawerWidth}
    >
      <ScrollToTop />
      <Form form={form} layout="vertical" size="large" onFinish={onFinish} scrollToFirstError={true}>
        <Form.Item name="name" label={t('GLOBAL.NAME')} rules={[{ required: true }]}>
          <Input placeholder={t('SECTIONS.SECTION_NAME_PLACEHOLDER')} id="section-name" />
        </Form.Item>
        <Form.Item name="shortcode" label={t('GLOBAL.CODE')}>
          <Input maxLength={10} placeholder={t('GLOBAL.CODE')} id="section-shortcode" />
        </Form.Item>
        <Form.Item label={t('GLOBAL.ADDRESS')} name="address">
          <PlaceAutocomplete onAddressChange={onAddressChange} size="large" />
        </Form.Item>
        {activeDepartment?.ay_core && (
          <Form.Item name="ay_location_id" label={t('GLOBAL.AY_ID')}>
            <Input placeholder={t('GLOBAL.AY_ID')} />
          </Form.Item>
        )}
        {activeDepartment?.up_core && (
          <Form.Item name="update_pro_location_id" label={t('GLOBAL.UPDATE_PRO_ID')}>
            <Select
              placeholder={t('GLOBAL.UPDATE_PRO_ID')}
              allowClear
              options={locations.map((l) => ({
                label: l.name,
                value: l.id,
              }))}
            />
          </Form.Item>
        )}
        {hasAcertaSync && (
          <>
            <Form.Item
              name="jointCommittee"
              label={
                <span>
                  {t('SECTIONS.JOINT_COMMITTEE.LABEL')}
                  {/*<Tooltip title={t('SECTIONS.JOINT_COMMITTEE.TOOLTIP')}>*/}
                  {/*  <Icon icon={['fas', 'circle-info']} style={{ marginLeft: '5px' }} />*/}
                  {/*</Tooltip>*/}
                </span>
              }
            >
              <Select
                placeholder={t('SECTIONS.JOINT_COMMITTEE.PLACEHOLDER')}
                allowClear
                showSearch
                optionFilterProp="label"
                loading={isLoadingAcertaOptions}
                options={jointCommittees.map((jc) => ({
                  label: jc.label,
                  value: jc.id,
                }))}
              />
            </Form.Item>
            <Form.Item name="employmentType" label={t('SECTIONS.EMPLOYMENT_TYPE.LABEL')}>
              <Select
                placeholder={t('SECTIONS.EMPLOYMENT_TYPE.PLACEHOLDER')}
                allowClear
                showSearch
                optionFilterProp="label"
                loading={isLoadingAcertaOptions}
                options={employmentTypes.map((et) => ({
                  label: et.label,
                  value: et.id,
                }))}
              />
            </Form.Item>
          </>
        )}
        {hasEbloxSync && (
          <Form.Item
            name="ebloxBranchNumber"
            label={t('sections.eblox.branch-number.label')}
            extra={t('sections.eblox.branch-number.description')}
            rules={[{ pattern: /^\d{10}$/, message: t('sections.eblox.branch-number.invalid') }]}
            normalize={(value: string) => value.trim()}
          >
            <Input maxLength={10} inputMode="numeric" placeholder="2127973726" />
          </Form.Item>
        )}
        <Form.Item name="background" hidden>
          <Input />
        </Form.Item>
        <Form.Item
          label={t('GLOBAL.COLOR')}
          shouldUpdate={(prevValues, curValues) => prevValues.background !== curValues.background}
        >
          {() => {
            const background = form.getFieldValue('background');
            return <CustomColorPicker form={form} color={background} property="background" />;
          }}
        </Form.Item>
        <div className="actions-container">
          <div className="actions">
            <Button type="primary" danger onClick={onClose}>
              {t('GLOBAL.CANCEL')}
            </Button>
            <Button type="primary" htmlType="submit" loading={isSaving}>
              {t('GLOBAL.SAVE')}
            </Button>
          </div>
        </div>
      </Form>
    </Drawer>
  );
};

export default DrawerSection;

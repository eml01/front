import { usePusher } from '@/components/PusherProvider';
import RangePickerExtraFooter from '@/pages/app/components/RangePickerExtraFooter';
import AppContext from '@/pages/app/context';
import { client } from '@/ReactQueryProvider';
import colors from '@/styles/colors';
import { handleError, REGIME_TYPES } from '@/utils';
import { CaretRightOutlined, MinusCircleOutlined, PlusOutlined } from '@ant-design/icons';
import {
  Button,
  Col,
  Collapse,
  DatePicker,
  Form,
  Input,
  InputNumber,
  List,
  message,
  Modal,
  Row,
  Select,
  Tooltip,
  Pagination,
} from 'antd';
import { FormInstance } from 'antd/es/form/Form';
import { parseInt } from 'lodash';
import moment, { isMoment } from 'moment';
import { Channel } from 'pusher-js';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { createProfileHrContract, deleteProfileHrContract, editProfileHrContract } from '../api';
import { V4GetProfileHrContractsResponse, V4GetProfileResponse, V4ProfileHrContract } from '../types/profile.types';
import DrawerDimona from "@/pages/app/components/drawers/Dimona";

interface Props {
  className?: string;
  page: number;
  onPageChange: (newPage: number) => void;
  profile: V4GetProfileResponse;
  form: FormInstance<any>;
  profileHrContracts: V4GetProfileHrContractsResponse | null;
  dates: [moment.Moment, moment.Moment];
  setDates: React.Dispatch<React.SetStateAction<[moment.Moment, moment.Moment]>>;
  hideMissingFields?: boolean;
}

const HrContracts: React.FC<Props> = ({ className, profile, profileHrContracts, form, dates, setDates, page, onPageChange, hideMissingFields }) => {
  const { t } = useTranslation();
  const [allProfileHrContracts, setAllProfileHrContracts] = useState<V4ProfileHrContract[]>([]);
  const [activeKey, setActiveKey] = useState<string[]>([]);
  const [dimonaDrawerSelectedContractId, setDimonaDrawerSelectedContractId] = useState<number | null>(null);
  const [selectedWageCode, setSelectedWageCode] = useState<
    | {
        id: string;
        label: string;
        type: string;
      }
    | undefined
  >();
  const [wageCodeTypes, setWageCodeTypes] = useState<any>([]);
  const [backendErrors, setBackendErrors] = useState<any>({});
  const contractsWatch = Form.useWatch('profileHrContracts', form);
  const pusher = usePusher();
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);

  useEffect(() => {
    let channel: Channel | null = null;

    if (pusher && activeDepartmentId) {
      channel = pusher.channel(`private-department-${activeDepartmentId}`);

      if (!channel) return;

      const callbacks = channel.callbacks;

      if (!callbacks.get('hrContracts.refresh')) {
        channel.bind('hrContracts.refresh', async (message: any) => {
          client.invalidateQueries({ queryKey: ['get-profile-hr-contracts', message.profile, dates] });
        });
      }
      if (!callbacks.get('hrContracts.synced')) {
        channel.bind('hrContracts.synced', async (message: any) => {
          client.invalidateQueries({ queryKey: ['get-profile-hr-contracts', message.profile, dates] });
        });
      }
    }

    return () => {
      if (channel) {
        channel.unbind();
      }
    };
  }, [pusher, activeDepartmentId]);

  useEffect(() => {
    if (profileHrContracts) {
      setWageCodeTypes(profileHrContracts.fields.wageCodeTypes);
    }
  }, [profileHrContracts]);

  useEffect(() => {
    if (!profileHrContracts) return;
    setAllProfileHrContracts(profileHrContracts.data);
  }, [profileHrContracts, form, dates]);

  const onAddProfileHrContract = (profileHrContractId?: string) => {
    const currentFormValues = form.getFieldsValue(); // Get the current form values

    // Step 1: Find the last contract based on the latest start date
    const lastContract = allProfileHrContracts
      .filter((contract) => contract.startDate)
      .reduce((latestContract: any, currentContract) => {
        if (!latestContract || moment(currentContract.startDate).isAfter(moment(latestContract.startDate))) {
          return currentContract;
        }
        return latestContract;
      }, null);

    // Step 2: Define the new profile HR contract, inheriting values from the last contract
    let newProfileHrContract: any = {
      id: `new-${Date.now()}`,
      startDate: moment().format('YYYY-MM-DD'), // Default start date for the new contract
      studentSolidarity: null,
      employmentStatus: 'Employee',
      employerEffectiveHoursPerWeek: profileHrContracts?.fields.employer.effectiveHours || 0,
      employerStandardHoursPerWeek: profileHrContracts?.fields.employer.standardHours || 0,
    };

    // If last contract exists, copy its values for the new contract
    if (lastContract) {
      newProfileHrContract = {
        ...lastContract,
        id: `new-${Date.now()}`, // Ensure a new id for the new contract
        startDate: moment().format('YYYY-MM-DD'), // Override with a new start date
        studentSolidarity: null,
      };
    }

    if (profileHrContractId) {
      const profileHrContract = allProfileHrContracts.find(
        (profileHrContract) => profileHrContract.id == profileHrContractId,
      );
      if (profileHrContract) {
        const contractFormToCopy = currentFormValues.profileHrContracts.find((c: any) => c.id === profileHrContractId);
        newProfileHrContract = {
          ...profileHrContract,
          ...contractFormToCopy,
          id: `new-${Date.now()}`,
          studentSolidarity: null,
          startDate: null,
          wageCompositions: [],
        };
      }
    }

    // Step 3: Add the new profile HR contract to the state
    setSelectedWageCode(undefined); // Clear selected wage code

    // Update the state with the new contract added at the end
    setAllProfileHrContracts(
      (prev) =>
        [
          ...prev,
          {
            ...newProfileHrContract,
            startDate: newProfileHrContract.startDate ? moment(newProfileHrContract.startDate) : null, // Ensure the start date is a moment object
          },
        ] as any,
    );

    // Step 4: Update the form values
    const updatedProfileHrContracts = [
      ...currentFormValues?.profileHrContracts || [],
      {
        ...newProfileHrContract,
        startDate: newProfileHrContract.startDate
          ? moment(newProfileHrContract.startDate)
          : newProfileHrContract.startDate, // Ensure moment format for startDate
        hireDate: newProfileHrContract.hireDate ? moment(newProfileHrContract.hireDate) : null,
        fireDate: null,
        outOfServiceReason: null,
        endDate: newProfileHrContract.endDate ? moment(newProfileHrContract.endDate) : null,
        seniorityDate: newProfileHrContract.seniorityDate ? moment(newProfileHrContract.seniorityDate) : null,
        careerStartDate: newProfileHrContract.careerStartDate ? moment(newProfileHrContract.careerStartDate) : null,
        wageCompositions: [], // Empty wage compositions to start with
      },
    ];

    // Set the updated values back into the form
    form.setFieldsValue({
      profileHrContracts: updatedProfileHrContracts,
    });

    // Step 5: Set the new contract as the active key in the collapse panel
    setActiveKey([newProfileHrContract.id]);
  };

  const onSaveProfileHrContract = async (profileHrContractId: string) => {
    const { profileHrContracts } = form.getFieldsValue();

    if (!profileHrContracts) return;

    const profileHrContract = profileHrContracts
      .filter((contract: any) => contract != undefined)
      .filter((contract: any) => !!contract.id)
      .find((profileHrContract: any) => profileHrContract.id == profileHrContractId);
    if (!profileHrContract) return;

    try {
      await createProfileHrContract(profile.data.id, {
        ...profileHrContract,
        startDate: moment(profileHrContract.startDate).format('YYYY-MM-DD'),
        endDate: profileHrContract.endDate ? moment(profileHrContract.endDate).format('YYYY-MM-DD') : undefined,
        hireDate: profileHrContract.hireDate ? moment(profileHrContract.hireDate).format('YYYY-MM-DD') : undefined,
        fireDate: profileHrContract.fireDate ? moment(profileHrContract.fireDate).format('YYYY-MM-DD') : undefined,
        seniorityDate: profileHrContract.seniorityDate
          ? moment(profileHrContract.seniorityDate).format('YYYY-MM-DD')
          : undefined,
        careerStartDate: profileHrContract.careerStartDate
          ? moment(profileHrContract.careerStartDate).format('YYYY-MM-DD')
          : undefined,
        wageCompositions: profileHrContract.wageCompositions.map((wage) => ({
          ...wage,
          startDate: moment(wage.startDate).format('YYYY-MM-DD'),
          endDate: wage.endDate ? moment(wage.endDate).format('YYYY-MM-DD') : undefined,
        })),
        id: undefined,
      }).then((contract: any) => {
        setAllProfileHrContracts((prev) =>
          prev.map((c) => (c.id === contract.id || c.id.includes('new-') ? contract : c)),
        );
        const formValues = form.getFieldsValue();
        form.setFieldsValue({
          ...formValues,
          profileHrContracts: formValues.profileHrContracts.map((c: any) => ({
            ...c,
            id: c.id.includes('new-') ? contract.id : c.id,
          })),
        });
        setActiveKey(contract.id);
      });
      setBackendErrors({ ...backendErrors, [`${profileHrContractId}`]: undefined });
      message.success(t('users.profile.hr-contracts.hr-contract-created'));
    } catch (error: any) {
      handleError(error);
      setBackendErrors({ [`${profileHrContractId}`]: error?.response?.errors || {} });
    }
  };

  const onEditProfileHrContract = async (profileHrContractId: string) => {
    if (!profile) return;

    const { profileHrContracts } = form.getFieldsValue();

    if (!profileHrContracts) return;

    const profileHrContract = profileHrContracts
      .filter((contract: any) => contract != undefined)
      .filter((contract: any) => !!contract.id)
      .find((profileHrContract: any) => profileHrContract.id == profileHrContractId);

    if (!profileHrContract) return;

    try {
      await editProfileHrContract(profile.data.id, profileHrContractId, {
        ...profileHrContract,
        startDate: moment(profileHrContract.startDate).format('YYYY-MM-DD'),
        endDate: profileHrContract.endDate ? moment(profileHrContract.endDate).format('YYYY-MM-DD') : undefined,
        hireDate: profileHrContract.hireDate ? moment(profileHrContract.hireDate).format('YYYY-MM-DD') : undefined,
        fireDate: profileHrContract.fireDate ? moment(profileHrContract.fireDate).format('YYYY-MM-DD') : undefined,
        seniorityDate: profileHrContract.seniorityDate
          ? moment(profileHrContract.seniorityDate).format('YYYY-MM-DD')
          : undefined,
        careerStartDate: profileHrContract.careerStartDate
          ? moment(profileHrContract.careerStartDate).format('YYYY-MM-DD')
          : undefined,
        wageCompositions: profileHrContract.wageCompositions.map((wage) => ({
          ...wage,
          startDate: moment(wage.startDate).format('YYYY-MM-DD'),
          endDate: wage.endDate ? moment(wage.endDate).format('YYYY-MM-DD') : undefined,
        })),
        id: undefined,
      }).then((contract: any) => {
        setAllProfileHrContracts((prev) => prev.map((c) => (c.id === contract.id ? contract : c)));
      });
      setBackendErrors({ ...backendErrors, [`${profileHrContractId}`]: undefined });
      message.success(t('users.profile.hr-contracts.hr-contract-edited'));
    } catch (error: any) {
      handleError(error);
      setBackendErrors({ [`${profileHrContractId}`]: error?.response?.errors || {} });
    }
  };

  const onWantToDeleteContract = (e: React.MouseEvent<HTMLElement, MouseEvent>, profileHrContractId: string) => {
    e.preventDefault();
    e.stopPropagation();

    Modal.confirm({
      className: 'modal-danger',
      title: t('documents.contracts.delete-hr-contract-confirmation.title'),
      icon: null,
      content: (
        <span
          dangerouslySetInnerHTML={{
            __html: t('documents.contracts.delete-hr-contract-confirmation.content'),
          }}
        ></span>
      ),
      maskClosable: true,
      okText: t('general.delete'),
      onOk: () => onDeleteProfileHrContract(e, profileHrContractId),
    });
  };

  const onDeleteProfileHrContract = async (
    e: React.MouseEvent<HTMLElement, MouseEvent>,
    profileHrContractId: string,
  ) => {
    e.preventDefault();
    e.stopPropagation();

    if (!profile) return;

    // const { profileHrContracts } = form.getFieldsValue();

    if (!profileHrContracts) return;

    const profileHrContract = allProfileHrContracts
      .filter((contract: any) => contract != undefined)
      .filter((contract: any) => !!contract.id)
      .find((profileHrContract: any) => profileHrContract.id == profileHrContractId);
    if (!profileHrContract) return;

    if (profileHrContract.id.startsWith('new-')) {
      setAllProfileHrContracts((prev) =>
        prev.filter((profileHrContract) => profileHrContract.id !== profileHrContractId),
      );
      return;
    }

    try {
      await deleteProfileHrContract(profile.data.id, profileHrContractId, { force: false });
      message.success(t('users.profile.hr-contracts.hr-contract-deleted'));
      setAllProfileHrContracts(allProfileHrContracts.filter((contract) => contract.id !== profileHrContractId));
    } catch (error: any) {
      if (error.status == 422) {
        Modal.confirm({
          className: 'modal-danger',
          title: t('users.profile.hr-contracts.force-delete-title'),
          icon: null,
          content: t('users.profile.hr-contracts.force-delete-content'),
          maskClosable: true,
          okText: t('general.delete'),
          onOk: async () => {
            await deleteProfileHrContract(profile.data.id, profileHrContractId, { force: true });
          },
        });
      } else {
        handleError(error);
        setBackendErrors({ [`${profileHrContractId}`]: error?.response?.errors || {} });
      }
    }
  };

  return (
    <div className={className}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h4>{t('users.profile.hr-contracts.title')}</h4>
        <DatePicker.RangePicker
          allowClear={false}
          getPopupContainer={(trigger) => trigger}
          format={'L'}
          value={dates}
          onChange={(dates: any) => setDates(dates)}
          renderExtraFooter={() => <RangePickerExtraFooter setRangePickerValues={setDates} lastYear={false} />}
        />
      </div>
      {!hideMissingFields && profileHrContracts && profileHrContracts.missingProfileFields.length > 0 && (
        <div style={{ backgroundColor: colors.redLight, padding: 20, marginBottom: 20, borderRadius: 10 }}>
          <h3 style={{ color: colors.red, textDecoration: 'underline' }}>
            {t('users.profile.hr-contracts.missing-fields')}
          </h3>
          <ul className="missing-fields">
            {profileHrContracts.missingProfileFields.map((field) => (
              <li>{field}</li>
            ))}
          </ul>
        </div>
      )}
      <div className="content">
        {allProfileHrContracts.length > 0 && (
          <Collapse
            accordion
            activeKey={activeKey}
            expandIcon={({ isActive }) => <CaretRightOutlined rotate={isActive ? 90 : 0} />}
            onChange={(key) => setActiveKey(key as string[])}
          >
            {allProfileHrContracts.map((profileHrContract, i) => {
              const newProfileHrContract = profileHrContract.id.startsWith('new-');
              const startDate = contractsWatch?.[i]?.startDate || profileHrContract.startDate;
              const schedule = contractsWatch?.[i]?.schedule;

              const errors = backendErrors[profileHrContract.id];

              return (
                <Collapse.Panel
                  forceRender
                  header={
                    <div className="flex items-center gap-5">
                      <span>
                        {profileHrContract.external?.exportError ? (
                          <i className="icon-attention" style={{ fontSize: 16, color: colors.orange }} />
                        ) : (
                          ''
                        )}
                      </span>
                      <span>
                        {profileHrContract.endDate
                          ? t('general.from-date-to-date', {
                              start: isMoment(startDate) ? startDate.format('YYYY-MM-DD') : startDate,
                              end: isMoment(profileHrContract.endDate)
                                ? profileHrContract.endDate.format('YYYY-MM-DD')
                                : profileHrContract.endDate,
                            })
                          : t('general.since-date', {
                              date: isMoment(startDate) ? startDate.format('YYYY-MM-DD') : startDate,
                            })}
                      </span>
                    </div>
                  }
                  key={profileHrContract.id}
                  id={profileHrContract.id}
                  className="site-collapse-custom-panel"
                  extra={
                    <div>
                      {profileHrContract?.external?.exporting && (
                        <Tooltip overlay={t('GLOBAL.EXPORTING')}>
                          <i className="icon-arrows-cw" style={{ marginRight: 10 }} />
                        </Tooltip>
                      )}
                      {!profileHrContract.external?.hasDimona && (
                        <Button
                          type="primary"
                          onClick={() => setDimonaDrawerSelectedContractId(i)}
                          style={{ marginRight: 10 }}
                        >
                          {t('documents.contracts.create-dimona')}
                        </Button>
                      )}
                      <Button
                        type="primary"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          onAddProfileHrContract(profileHrContract.id);
                        }}
                        style={{ marginRight: 10 }}
                      >
                        <i className="icon-copy" />
                      </Button>
                      {profileHrContract.external && profileHrContract.external.canDelete && (
                        <Button type="primary" danger onClick={(e) => onWantToDeleteContract(e, profileHrContract.id)}>
                          <i className="icon-trash-empty" />
                        </Button>
                      )}
                    </div>
                  }
                >
                  <Form.Item name={['profileHrContracts', i, 'id']} hidden />
                  <Row gutter={[20, 0]}>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item
                        label={t('general.start-date')}
                        name={['profileHrContracts', i, 'startDate']}
                        rules={[{ required: true }]}
                        validateStatus={errors?.startDate ? 'error' : ''}
                        help={errors?.startDate && errors?.startDate.join(', ')}
                      >
                        <DatePicker size="large" style={{ width: '100%' }} />
                      </Form.Item>
                    </Col>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item
                        label={t('documents.contracts.fields.days-week')}
                        name={['profileHrContracts', i, 'daysWeek']}
                        rules={[{ required: true }]}
                        validateStatus={errors?.daysWeek ? 'error' : ''}
                        help={errors?.daysWeek && errors?.daysWeek.join(', ')}
                      >
                        <InputNumber
                          type="number"
                          min={0}
                          style={{ width: '100%' }}
                          step="0.0001"
                          parser={(value) => {
                            return parseFloat(value?.replace(',', '.').replace(/[^\d\n,.]/, '') || '');
                          }}
                          size="large"
                        />
                      </Form.Item>
                    </Col>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item
                        label={t('documents.contracts.fields.career-start-date')}
                        name={['profileHrContracts', i, 'careerStartDate']}
                        validateStatus={errors?.careerStartDate ? 'error' : ''}
                        help={errors?.careerStartDate && errors?.careerStartDate.join(', ')}
                      >
                        <DatePicker size="large" style={{ width: '100%' }} />
                      </Form.Item>
                    </Col>
                  </Row>
                  <Row gutter={[20, 0]}>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item
                        label={t('documents.contracts.fields.hire-date')}
                        name={['profileHrContracts', i, 'hireDate']}
                        rules={[{ required: true }]}
                        validateStatus={errors?.hireDate ? 'error' : ''}
                        help={errors?.hireDate && errors?.hireDate.join(', ')}
                      >
                        <DatePicker size="large" style={{ width: '100%' }} />
                      </Form.Item>
                    </Col>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item
                        label={t('documents.contracts.fields.fire-date')}
                        name={['profileHrContracts', i, 'fireDate']}
                        validateStatus={errors?.fireDate ? 'error' : ''}
                        help={errors?.fireDate && errors?.fireDate.join(', ')}
                      >
                        <DatePicker size="large" style={{ width: '100%' }} />
                      </Form.Item>
                    </Col>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item
                        label={t('documents.contracts.fields.out-of-service-reason')}
                        name={['profileHrContracts', i, 'outOfServiceReason']}
                        validateStatus={errors?.outOfServiceReason ? 'error' : ''}
                        help={errors?.outOfServiceReason && errors?.outOfServiceReason.join(', ')}
                      >
                        <Select
                          placeholder={t('documents.contracts.fields.out-of-service-reason')}
                          size="large"
                          showSearch
                          allowClear
                          filterOption={(input, option) =>
                            option?.label?.toLowerCase().includes(input.toLowerCase()) ?? false
                          }
                          dropdownMatchSelectWidth={false}
                        >
                          {profileHrContracts?.fields.outOfServiceReasons.map((outOfServiceReason) => (
                            <Select.Option
                              key={outOfServiceReason.id}
                              value={outOfServiceReason.id}
                              label={outOfServiceReason.label}
                            >
                              {outOfServiceReason.label}
                            </Select.Option>
                          ))}
                        </Select>
                      </Form.Item>
                    </Col>
                  </Row>
                  <Row gutter={[20, 0]}>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item
                        label={t('documents.contracts.fields.seniority-date')}
                        name={['profileHrContracts', i, 'seniorityDate']}
                        validateStatus={errors?.seniorityDate ? 'error' : ''}
                        help={errors?.seniorityDate && errors?.seniorityDate.join(', ')}
                      >
                        <DatePicker size="large" style={{ width: '100%' }} />
                      </Form.Item>
                    </Col>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item label={t('documents.contracts.fields.role')} name={['profileHrContracts', i, 'role']}>
                        <Input
                          style={{ width: '100%' }}
                          size="large"
                          placeholder={t('documents.contracts.fields.role')}
                        />
                      </Form.Item>
                    </Col>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item
                        label={t('documents.contracts.fields.employment-status')}
                        name={['profileHrContracts', i, 'employmentStatus']}
                        rules={[{ required: true }]}
                      >
                        <Select
                          size="large"
                          placeholder={t('documents.contracts.fields.employment-status')}
                          dropdownMatchSelectWidth={false}
                        >
                          {profileHrContracts?.fields.employmentStatus.map((s) => (
                            <Select.Option key={s.id} value={s.id} label={s.label}>
                              {s.label}
                            </Select.Option>
                          ))}
                        </Select>
                      </Form.Item>
                    </Col>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item
                        label={t('documents.contracts.fields.division')}
                        name={['profileHrContracts', i, 'division']}
                      >
                        <Select
                          size="large"
                          placeholder={t('documents.contracts.fields.division')}
                          allowClear
                          dropdownMatchSelectWidth={false}
                        >
                          {profileHrContracts?.fields.divisions.map((d) => (
                            <Select.Option key={d.id} value={d.id} label={d.label}>
                              {d.label}
                            </Select.Option>
                          ))}
                        </Select>
                      </Form.Item>
                    </Col>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item
                        label={t('documents.contracts.fields.invoicing-division')}
                        name={['profileHrContracts', i, 'invoicingDivision']}
                      >
                        <Select
                          size="large"
                          placeholder={t('documents.contracts.fields.invoicing-division')}
                          allowClear
                          dropdownMatchSelectWidth={false}
                        >
                          {profileHrContracts?.fields.invoicingDivisions.map((d) => (
                            <Select.Option key={d.id} value={d.id} label={d.label}>
                              {d.label}
                            </Select.Option>
                          ))}
                        </Select>
                      </Form.Item>
                    </Col>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item
                        label={t('documents.contracts.fields.working-time-plan')}
                        name={['profileHrContracts', i, 'regime']}
                        validateStatus={errors?.regime ? 'error' : ''}
                        help={errors?.regime && errors?.regime.join(', ')}
                      >
                        <Select
                          allowClear
                          getPopupContainer={(trigger) => trigger}
                          placeholder={t('documents.contracts.fields.working-time-plan')}
                          optionFilterProp="children"
                          size="large"
                          dropdownMatchSelectWidth={false}
                        >
                          {REGIME_TYPES.map((type) => {
                            return (
                              <Select.Option key={`regime_${type}`} value={type!}>
                                {t(`CONTRACTS.REGIME_TYPES.${type}`)}
                              </Select.Option>
                            );
                          })}
                        </Select>
                      </Form.Item>
                    </Col>
                  </Row>
                  <Row gutter={[20, 0]}>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item
                        label={t('documents.contracts.contract-type')}
                        name={['profileHrContracts', i, 'contractType']}
                        rules={[{ required: true }]}
                        validateStatus={errors?.contractType ? 'error' : ''}
                        help={errors?.contractType && errors?.contractType.join(', ')}
                      >
                        <Select
                          placeholder={t('documents.contracts.contract-type')}
                          size="large"
                          showSearch
                          filterOption={(input, option) =>
                            option?.label?.toLowerCase().includes(input.toLowerCase()) ?? false
                          }
                          dropdownMatchSelectWidth={false}
                        >
                          {profileHrContracts?.fields.contractTypes.map((contractType) => (
                            <Select.Option key={contractType.id} value={contractType.id} label={contractType.label}>
                              {contractType.label}
                            </Select.Option>
                          ))}
                        </Select>
                      </Form.Item>
                    </Col>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item
                        label={t('documents.contracts.rtt-type')}
                        name={['profileHrContracts', i, 'workHourReductionType']}
                        validateStatus={errors?.workHourReductionType ? 'error' : ''}
                        help={errors?.workHourReductionType && errors?.workHourReductionType.join(', ')}
                      >
                        <Select
                          placeholder={t('documents.contracts.rtt-type')}
                          size="large"
                          showSearch
                          allowClear
                          filterOption={(input, option) =>
                            option?.label?.toLowerCase().includes(input.toLowerCase()) ?? false
                          }
                          dropdownMatchSelectWidth={false}
                        >
                          {profileHrContracts?.fields.workHourReductionTypes.map((workHourReductionType) => (
                            <Select.Option
                              key={workHourReductionType.id}
                              value={workHourReductionType.id}
                              label={workHourReductionType.label}
                            >
                              {workHourReductionType.label}
                            </Select.Option>
                          ))}
                        </Select>
                      </Form.Item>
                    </Col>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item
                        label={t('documents.contracts.fields.cost-center')}
                        name={['profileHrContracts', i, 'costCenter']}
                      >
                        <Select
                          size="large"
                          placeholder={t('documents.contracts.fields.cost-center')}
                          allowClear
                          dropdownMatchSelectWidth={false}
                        >
                          {profileHrContracts?.fields.costCenters.map((c) => (
                            <Select.Option key={c.id} value={c.id} label={c.label}>
                              {c.label}
                            </Select.Option>
                          ))}
                        </Select>
                      </Form.Item>
                    </Col>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item
                        label={t('documents.contracts.fields.transport-code')}
                        name={['profileHrContracts', i, 'transportCode']}
                      >
                        <Select
                          size="large"
                          placeholder={t('documents.contracts.fields.transport-code')}
                          allowClear
                          dropdownMatchSelectWidth={false}
                        >
                          {profileHrContracts?.fields.transportCodes.map((t) => (
                            <Select.Option key={t.id} value={t.id} label={t.label}>
                              {t.label}
                            </Select.Option>
                          ))}
                        </Select>
                      </Form.Item>
                    </Col>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item
                        label={t('documents.contracts.fields.office')}
                        name={['profileHrContracts', i, 'office']}
                      >
                        <Select
                          size="large"
                          placeholder={t('documents.contracts.fields.office')}
                          showSearch
                          allowClear
                          filterOption={(input, option) =>
                            option?.label?.toLowerCase().includes(input.toLowerCase()) ?? false
                          }
                          dropdownMatchSelectWidth={false}
                        >
                          {profileHrContracts?.fields.offices.map((o) => (
                            <Select.Option key={o.id} value={o.id} label={o.name}>
                              {o.name}
                              <br />
                              <span
                                style={{ color: 'gray', fontStyle: 'italic' }}
                              >{`${o.street} ${o.houseNumber}, ${o.zipCode} ${o.city}`}</span>
                            </Select.Option>
                          ))}
                        </Select>
                      </Form.Item>
                    </Col>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item
                        label={t('documents.contracts.fields.student-solidarity')}
                        name={['profileHrContracts', i, 'studentSolidarity']}
                        validateStatus={errors?.studentSolidarity ? 'error' : ''}
                        help={errors?.studentSolidarity && errors?.studentSolidarity.join(', ')}
                      >
                        <Select
                          placeholder={t('documents.contracts.fields.student-solidarity')}
                          size="large"
                          showSearch
                          allowClear
                          filterOption={(input, option) =>
                            option?.label?.toLowerCase().includes(input.toLowerCase()) ?? false
                          }
                          dropdownMatchSelectWidth={false}
                        >
                          {profileHrContracts?.fields.studentSolidarity.map((studentSolidarity) => (
                            <Select.Option
                              key={studentSolidarity.id}
                              value={studentSolidarity.id}
                              label={studentSolidarity.label}
                            >
                              {studentSolidarity.label}
                            </Select.Option>
                          ))}
                        </Select>
                      </Form.Item>
                    </Col>
                  </Row>
                  <Row gutter={[20, 0]}>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item
                        label={t('documents.contracts.schedule')}
                        name={['profileHrContracts', i, 'schedule']}
                        validateStatus={errors?.schedule ? 'error' : ''}
                        help={errors?.schedule && errors?.schedule.join(', ')}
                      >
                        <Select
                          placeholder={t('documents.contracts.schedule')}
                          size="large"
                          showSearch
                          allowClear
                          filterOption={(input, option) =>
                            option?.label?.toLowerCase().includes(input.toLowerCase()) ?? false
                          }
                          dropdownMatchSelectWidth={false}
                          onChange={(scheduleId) => {
                            const formValues = form.getFieldsValue();
                            const schedule = profileHrContracts?.fields.schedules.find((s) => s.id === scheduleId);
                            const scheduleTotalHours =
                              (schedule!.monday || 0) +
                              (schedule!.tuesday || 0) +
                              (schedule!.wednesday || 0) +
                              (schedule!.thursday || 0) +
                              (schedule!.friday || 0) +
                              (schedule!.saturday || 0) +
                              (schedule!.sunday || 0);

                            formValues.profileHrContracts[i] = {
                              ...formValues.profileHrContracts[i],
                              effectiveHoursPerWeek: scheduleTotalHours,
                            };

                            form.setFieldsValue({ ...formValues });
                          }}
                        >
                          {profileHrContracts?.fields.schedules.map((schedule) => (
                            <Select.Option key={schedule.id} value={schedule.id} label={schedule.label}>
                              {schedule.label}
                            </Select.Option>
                          ))}
                        </Select>
                      </Form.Item>
                    </Col>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item
                        label={
                          <div>
                            <span>{t('documents.contracts.fields.effective-hours-week')}</span>
                            <Tooltip overlay={t('documents.contracts.fields.effective-hours-week-tooltip')}>
                              <span>
                                <i className="icon-info-circled" />
                              </span>
                            </Tooltip>
                          </div>
                        }
                        name={['profileHrContracts', i, 'effectiveHoursPerWeek']}
                        rules={[{ required: true, message: t('GLOBAL.MANDATORY') }]}
                        validateStatus={errors?.effectiveHoursPerWeek ? 'error' : ''}
                        help={errors?.effectiveHoursPerWeek && errors?.effectiveHoursPerWeek.join(', ')}
                      >
                        <InputNumber
                          type="number"
                          min={0}
                          style={{ width: '100%' }}
                          step="1"
                          disabled={!!schedule}
                          parser={(value) => {
                            return parseFloat(value?.replace(',', '.').replace(/[^\d\n,.]/, '') || '');
                          }}
                          size="large"
                        />
                      </Form.Item>
                    </Col>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item
                        label={t('documents.contracts.fields.standard-hours-week')}
                        name={['profileHrContracts', i, 'standardHoursPerWeek']}
                        rules={[{ required: true }]}
                        validateStatus={errors?.standardHoursPerWeek ? 'error' : ''}
                        help={errors?.standardHoursPerWeek && errors?.standardHoursPerWeek.join(', ')}
                      >
                        <InputNumber
                          type="number"
                          min={0}
                          style={{ width: '100%' }}
                          step="1"
                          parser={(value) => {
                            return parseFloat(value?.replace(',', '.').replace(/[^\d\n,.]/, '') || '');
                          }}
                          size="large"
                        />
                      </Form.Item>
                    </Col>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item
                        label={t('documents.contracts.fields.employer-effective-hours-week')}
                        name={['profileHrContracts', i, 'employerEffectiveHoursPerWeek']}
                        rules={[{ required: true }]}
                        validateStatus={errors?.employerEffectiveHoursPerWeek ? 'error' : ''}
                        help={errors?.employerEffectiveHoursPerWeek && errors?.employerEffectiveHoursPerWeek.join(', ')}
                      >
                        <InputNumber
                          type="number"
                          min={0}
                          style={{ width: '100%' }}
                          step="1"
                          parser={(value) => {
                            return parseFloat(value?.replace(',', '.').replace(/[^\d\n,.]/, '') || '');
                          }}
                          size="large"
                        />
                      </Form.Item>
                    </Col>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item
                        label={t('documents.contracts.fields.employer-standard-hours-week')}
                        name={['profileHrContracts', i, 'employerStandardHoursPerWeek']}
                        rules={[{ required: true }]}
                        validateStatus={errors?.employerStandardHoursPerWeek ? 'error' : ''}
                        help={errors?.employerStandardHoursPerWeek && errors?.employerStandardHoursPerWeek.join(', ')}
                      >
                        <InputNumber
                          type="number"
                          min={0}
                          style={{ width: '100%' }}
                          step="1"
                          parser={(value) => {
                            return parseFloat(value?.replace(',', '.').replace(/[^\d\n,.]/, '') || '');
                          }}
                          size="large"
                        />
                      </Form.Item>
                    </Col>
                  </Row>
                  <h4>{t('users.profile.hr-contracts.salary')}</h4>
                  <div style={{ display: 'flex', gap: '10px', width: '100%' }}>
                    <Col lg={12} md={12}>
                      <Form.Item
                        label={t('users.profile.hr-contracts.wage-code')}
                        name={['profileHrContracts', i, 'salary', 'id']}
                        rules={[{ required: true }]}
                        style={{ flex: 1 }}
                        validateStatus={errors?.salary ? 'error' : ''}
                        help={errors?.salary && errors?.salary.join(', ')}
                      >
                        <Select
                          placeholder={t('users.profile.hr-contracts.wage-code')}
                          size="large"
                          showSearch
                          dropdownMatchSelectWidth={false}
                          filterOption={(input, option) =>
                            option?.label?.toLowerCase().includes(input.toLowerCase()) ?? false
                          }
                          onChange={(value) => {
                            // Get current wage compositions for the current contract:
                            const contract = form.getFieldValue(['profileHrContracts', i]) || {};
                            const currentSalary = form.getFieldValue(['profileHrContracts', i, 'salary']) || [];
                          }}
                        >
                          {(profileHrContracts?.fields.wageCodes || [])
                            .filter((code) => code.active && code.default)
                            .map((wageCode: any) => (
                              <Select.Option
                                key={wageCode.id}
                                value={wageCode.id}
                                label={wageCode.label}
                                disabled={!wageCode.active}
                              >
                                <div className="flex-col">
                                  <span>{wageCode.label}</span>
                                  {wageCode.description && (
                                    <span style={{ fontSize: 11, color: colors.grey }}>{wageCode.description}</span>
                                  )}
                                </div>
                              </Select.Option>
                            ))}
                        </Select>
                      </Form.Item>
                    </Col>
                    <Col lg={12} md={12}>
                      {/* Conditionally render wage code type inputs */}
                      <Form.Item shouldUpdate>
                        {({ getFieldValue }) => {
                          const selectedWageCodeId = getFieldValue(['profileHrContracts', i, 'salary', 'id']);
                          const selectedWageCode = profileHrContracts?.fields.wageCodes.find(
                            (code) => code.id === selectedWageCodeId,
                          );
                          if (!selectedWageCode) return null;
                          const wageCodeType = wageCodeTypes.find((wct: any) => wct.id == selectedWageCode.type);
                          return wageCodeType ? (
                            <>
                              {wageCodeType.inputs.map((input: any) => (
                                <Form.Item
                                  key={input.property}
                                  label={input.label}
                                  style={{ flex: 1 }}
                                  name={['profileHrContracts', i, 'salary', input.property]}
                                  rules={[{ required: true }]}
                                >
                                  {input.type === 'float' ? (
                                    <InputNumber
                                      type="number"
                                      min={0}
                                      step={1 / Math.pow(10, input.decimals)}
                                      size="large"
                                      parser={(value) =>
                                        parseFloat(value?.replace(',', '.').replace(/[^\d\n,.]/, '') || '')
                                      }
                                      style={{ width: '100%' }}
                                    />
                                  ) : input.type === 'integer' ? (
                                    <InputNumber
                                      type="number"
                                      min={0}
                                      step={1}
                                      size="large"
                                      parser={(value) =>
                                        parseInt(value?.replace(',', '.').replace(/[^\d\n,.]/, '') || '')
                                      }
                                      style={{ width: '100%' }}
                                    />
                                  ) : null}
                                </Form.Item>
                              ))}
                            </>
                          ) : null;
                        }}
                      </Form.Item>
                    </Col>
                  </div>
                  <Form.List name={['profileHrContracts', i, 'wageCompositions']}>
                    {(fields, { add, remove }) => {
                      return (
                        <>
                          <h4>{t('users.profile.hr-contracts.wage-compositions')}</h4>
                          <List
                            bordered
                            dataSource={fields}
                            renderItem={(field, index) => (
                              <List.Item
                                actions={[<MinusCircleOutlined key="remove" onClick={() => remove(field.name)} />]}
                              >
                                <div style={{ display: 'flex', gap: '10px', width: '100%' }}>
                                  <Col lg={12} md={12}>
                                    <Form.Item
                                      label={t('users.profile.hr-contracts.wage-code')}
                                      name={[field.name, 'id']}
                                      rules={[{ required: true }]}
                                      style={{ flex: 1 }}
                                      validateStatus={errors?.wageCompositions?.[index] ? 'error' : ''}
                                      help={
                                        errors?.wageCompositions?.[index] &&
                                        errors?.wageCompositions?.[index].join(', ')
                                      }
                                    >
                                      <Select
                                        placeholder={t('users.profile.hr-contracts.wage-code')}
                                        size="large"
                                        showSearch
                                        dropdownMatchSelectWidth={false}
                                        filterOption={(input, option) =>
                                          option?.label?.toLowerCase().includes(input.toLowerCase()) ?? false
                                        }
                                        onChange={(value) => {
                                          const formValues = form.getFieldsValue();
                                          form.setFieldsValue({
                                            ...formValues,
                                            profileHrContracts: formValues.profileHrContracts.map(
                                              (c: any, index: number) => {
                                                if (index !== i) {
                                                  return c;
                                                }

                                                const newWageCompositions = [...(c.wageCompositions || [])];
                                                newWageCompositions[field.name] = { id: value };

                                                return {
                                                  ...c,
                                                  wageCompositions: newWageCompositions,
                                                };
                                              },
                                            ),
                                          });
                                        }}
                                      >
                                        {(profileHrContracts?.fields.wageCodes || [])
                                          .filter((code) => code.active && !code.default)
                                          .map((wageCode) => (
                                            <Select.Option
                                              key={wageCode.id}
                                              value={wageCode.id}
                                              label={wageCode.label}
                                              disabled={!wageCode.active}
                                            >
                                              <div className="flex-col">
                                                <span>{wageCode.label}</span>
                                                {wageCode.description && (
                                                  <span style={{ fontSize: 11, color: colors.grey }}>
                                                    {wageCode.description}
                                                  </span>
                                                )}
                                              </div>
                                            </Select.Option>
                                          ))}
                                      </Select>
                                    </Form.Item>
                                    <Form.Item shouldUpdate>
                                      {({ getFieldValue }) => {
                                        const selectedWageCodeId = getFieldValue([
                                          'profileHrContracts',
                                          i,
                                          'wageCompositions',
                                          field.name,
                                          'id',
                                        ]);

                                        if (!selectedWageCodeId) return null;

                                        return (
                                          <Form.Item
                                            key={`${i}-wage-composition-${field.name}-start-date`}
                                            label={t('general.start-date')}
                                            rules={[{ required: true }]}
                                            name={[field.name, 'startDate']}
                                          >
                                            <DatePicker size="large" style={{ width: '100%' }} />
                                          </Form.Item>
                                        );
                                      }}
                                    </Form.Item>
                                    <Form.Item shouldUpdate>
                                      {({ getFieldValue }) => {
                                        const selectedWageCodeId = getFieldValue([
                                          'profileHrContracts',
                                          i,
                                          'wageCompositions',
                                          field.name,
                                          'id',
                                        ]);

                                        if (!selectedWageCodeId) return null;

                                        return (
                                          <Form.Item
                                            key={`${i}-wage-composition-${field.name}-end-date`}
                                            label={t('general.end-date')}
                                            rules={[{ required: true }]}
                                            name={[field.name, 'endDate']}
                                          >
                                            <DatePicker size="large" style={{ width: '100%' }} />
                                          </Form.Item>
                                        );
                                      }}
                                    </Form.Item>
                                  </Col>
                                  <Col lg={12} md={12}>
                                    {/* Conditionally render wage code type inputs */}
                                    <Form.Item shouldUpdate>
                                      {({ getFieldValue }) => {
                                        const selectedWageCodeId = getFieldValue([
                                          'profileHrContracts',
                                          i,
                                          'wageCompositions',
                                          field.name,
                                          'id',
                                        ]);
                                        const selectedWageCode = profileHrContracts?.fields.wageCodes.find(
                                          (code) => code.id === selectedWageCodeId,
                                        );
                                        if (!selectedWageCode) return null;
                                        const wageCodeType = wageCodeTypes.find(
                                          (wct: any) => wct.id == selectedWageCode.type,
                                        );
                                        return wageCodeType ? (
                                          <>
                                            {wageCodeType.inputs.map((input: any) => (
                                              <Form.Item
                                                key={input.property}
                                                label={input.label}
                                                style={{ flex: 1 }}
                                                name={[field.name, input.property]}
                                                rules={[{ required: true }]}
                                              >
                                                {input.type === 'float' ? (
                                                  <InputNumber
                                                    type="number"
                                                    min={0}
                                                    step={1 / Math.pow(10, input.decimals)}
                                                    size="large"
                                                    parser={(value) =>
                                                      parseFloat(
                                                        value?.replace(',', '.').replace(/[^\d\n,.]/, '') || '',
                                                      )
                                                    }
                                                    style={{ width: '100%' }}
                                                  />
                                                ) : input.type === 'integer' ? (
                                                  <InputNumber
                                                    type="number"
                                                    min={0}
                                                    step={1}
                                                    size="large"
                                                    parser={(value) =>
                                                      parseInt(value?.replace(',', '.').replace(/[^\d\n,.]/, '') || '')
                                                    }
                                                    style={{ width: '100%' }}
                                                  />
                                                ) : null}
                                              </Form.Item>
                                            ))}
                                          </>
                                        ) : null;
                                      }}
                                    </Form.Item>
                                  </Col>
                                </div>
                              </List.Item>
                            )}
                          />
                          <Button
                            type="dashed"
                            onClick={() => add({ readOnly: false })}
                            icon={<PlusOutlined />}
                            style={{ marginTop: 10, marginBottom: 25 }}
                          >
                            {t('GLOBAL.ADD_WAGE_COMPOSITION')}
                          </Button>
                        </>
                      );
                    }}
                  </Form.List>
                  <br />
                  <Button
                    type="primary"
                    onClick={() =>
                      newProfileHrContract
                        ? onSaveProfileHrContract(profileHrContract.id)
                        : onEditProfileHrContract(profileHrContract.id)
                    }
                  >
                    {newProfileHrContract ? t('general.save') : t('general.save-changes')}
                  </Button>
                </Collapse.Panel>
              );
            })}
          </Collapse>
        )}
        <div className={'footer'}>
          <Button type="primary" onClick={() => onAddProfileHrContract()}>
            <i className="icon-plus" /> {t('users.profile.hr-contracts.new-hr-contract')}
          </Button>
          {profileHrContracts?.pagination && (
            <Pagination
              current={page}
              onChange={(page) => onPageChange(page)}
              defaultPageSize={profileHrContracts.pagination.per_page}
              total={profileHrContracts.pagination.total}
              hideOnSinglePage
            />
          )}
        </div>
      </div>
      <DrawerDimona
        dimona={{
          user: {
            recordId: profile.data.id,
            displayName: profile.data.name,
          },
          startingDate: moment(
            form.getFieldValue(['profileHrContracts', dimonaDrawerSelectedContractId!, 'startDate']),
          ).unix(),
          endingDate: moment(
            form.getFieldValue(['profileHrContracts', dimonaDrawerSelectedContractId!, 'endDate']) ||
              form.getFieldValue(['profileHrContracts', dimonaDrawerSelectedContractId!, 'fireDate']),
          ).unix(),
        }}
        visible={dimonaDrawerSelectedContractId !== null}
        onSave={() => message.info(t('DIMONA.DIMONA_DECLARATION_IN_PROGRESS'))}
        onClose={() => setDimonaDrawerSelectedContractId(null)}
        allowUserChange={false}
        allowDailyPeriod={false}
      />
    </div>
  );
};

export default styled(HrContracts)`
  .ant-list-item {
    .ant-form-item {
      margin: 0;
    }
  }
  
  .footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 25px;
  }
`;

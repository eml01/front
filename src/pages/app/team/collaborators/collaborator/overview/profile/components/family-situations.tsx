import { client } from '@/ReactQueryProvider';
import { handleError } from '@/utils';
import { CaretRightOutlined } from '@ant-design/icons';
import {
  Alert,
  Button,
  Checkbox,
  Col,
  Collapse,
  DatePicker,
  Form,
  Input,
  InputNumber,
  message,
  Row,
  Select,
  Tooltip,
} from 'antd';
import { FormInstance } from 'antd/es/form/Form';
import moment from 'moment';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { createFamilySituation, deleteFamilySituation, editFamilySituation } from '../api';
import { V4GetProfileResponse, V4ProfileFamilySituation } from '../types/profile.types';
import { useCountries } from '@/hooks/use-countries';
import colors from '@/styles/colors';

interface Props {
  className?: string;
  profile: V4GetProfileResponse;
  socialSecretary: 'acerta' | 'attentia' | 'easy-pay';
  form: FormInstance<any>;
}

const FamilySituations: React.FC<Props> = ({ className, profile, form, socialSecretary }) => {
  const { t } = useTranslation();
  const { countries } = useCountries();
  const familySituationsWatch = Form.useWatch('familySituations', form);

  const [allFamilySituations, setAllFamilySituations] = useState<V4ProfileFamilySituation[]>([]);
  const [activeKey, setActiveKey] = useState<string[]>([]);

  const partnerCivilStates = socialSecretary === 'acerta' ? ['1', '8', '6'] : ['1', '3', '5'];

  const translationByMissingField: { [key: string]: string } = {
    validFrom: 'general.valid-from',
    civilState: 'general.family-situation.civil-state',
    weddingDate: 'general.family-situation.wedding-date',
    mergingGrossNetCalculation: 'general.family-situation.merge-gross-calculation',
    handicapped: 'general.family-situation.worker-handicapped',
    spouseHandicapped: 'general.family-situation.spouse-handicapped',
    spouseHasIncome: 'general.family-situation.spouse-income',
    partnerFirstName: 'general.family-situation.partner-first-name',
    partnerLastName: 'general.family-situation.partner-last-name',
    partnerBirthDate: 'general.family-situation.partner-birth-day',
    partnerIncome: 'general.family-situation.partner-income',
    childrenDependant: 'general.family-situation.number-children',
    childrenHandicapped: 'general.family-situation.number-handicapped-children',
    othersDependant: 'general.family-situation.number-other-dependents',
    othersHandicapped: 'general.family-situation.number-other-handicapped',
    elderlyDependant: 'general.family-situation.number-elderly-dependent',
    elderlyHandicapped: 'general.family-situation.number-elderly-handicapped',
    elderlyCare: 'general.family-situation.number-elderly-care',
  };

  useEffect(() => {
    if (!profile) return;
    setAllFamilySituations(profile.data.familySituations);

    if(socialSecretary === 'easy-pay') {
      setActiveKey([profile.data.familySituations?.[0]?.id]);
    }
  }, [profile, form]);

  const onAddFamilySituation = () => {
    const newFamilySituation = {
      id: `new-${Date.now()}`,
      validFrom: moment().format('YYYY-MM-DD'),
      weddingDate: null,
      civilState: null,
      validUntil: null,
      handicapped: false,
      spouseHandicapped: false,
      spouseHasIncome: false,
      childrenDependant: 0,
      childrenHandicapped: 0,
      othersDependant: 0,
      othersHandicapped: 0,
      elderlyHandicapped: 0,
      elderlyCare: 0,
      elderlyDependant: 0,
      partnerBirthDate: moment().format('YYYY-MM-DD'),
      spouseBirthday: moment().format('YYYY-MM-DD'),
    };

    setAllFamilySituations((prev) => [...prev, newFamilySituation] as any);

    form.setFieldsValue({
      familySituations: [
        ...(allFamilySituations || []).map((familySituation) => ({
          ...familySituation,
          validFrom: moment(familySituation.validFrom),
          partnerBirthDate: moment(familySituation.partnerBirthDate),
          spouseBirthday: moment(familySituation.spouseBirthday),
          weddingDate: moment(familySituation.weddingDate),
        })),
        {
          ...newFamilySituation,
          validFrom: moment(newFamilySituation.validFrom),
          partnerBirthDate: moment(newFamilySituation.partnerBirthDate),
          spouseBirthday: moment(newFamilySituation.spouseBirthday),
        },
      ],
    });
    setActiveKey([newFamilySituation.id]);
  };

  const onSaveFamilySituation = async (familySituationId: string, index: number) => {
    const { familySituations } = form.getFieldsValue();
    if (!profile) return;

    const familySituation = familySituations
      .filter((familySitatuation: any) => !!familySitatuation)
      .find((familySituation: any) => familySituation.id == familySituationId);
    if (!familySituation) return;

    if(!partnerCivilStates.includes(familySituation.civilState)) {
      familySituation['partnerBirthDate'] = null;
      familySituation['partnerFirstName'] = null;
      familySituation['partnerLastName'] = null;
      familySituation['partnerIncome'] = null;
      familySituation['spouseOccupation'] = null;
      familySituation['spouseGender'] = null;
      familySituation['spouseBirthday'] = null;
      familySituation['spouseNationality'] = null;
      familySituation['spouseHandicapped'] = false;
    }

    try {
      const res: any = await createFamilySituation(profile.data.id, {
        ...familySituation,
        validFrom: moment(familySituation.validFrom).format('YYYY-MM-DD'),
        partnerBirthDate: familySituation.partnerBirthDate
          ? moment(familySituation.partnerBirthDate).format('YYYY-MM-DD')
          : null,
        spouseBirthday: familySituation.spouseBirthday
          ? moment(familySituation.spouseBirthday).format('YYYY-MM-DD')
          : null,
        weddingDate: familySituation.weddingDate
          ? moment(familySituation.weddingDate).format('YYYY-MM-DD')
          : null,
      });
      const newFamilySituation = res.data.find((fs: any) => fs.validFrom === familySituation.validFrom.format('YYYY-MM-DD'));
      setActiveKey([newFamilySituation.id])
      setAllFamilySituations(allFamilySituations.map((f, i) => i === index ? newFamilySituation : f));
      resetFormAfterSuccessfulSubmit(familySituationId, index);
      message.success(t('users.profile.family-situations.family-situation-created'));
    } catch (error) {
      applyErrorsToForm(error, familySituationId, index);
    }

    client.invalidateQueries({ queryKey: ['get-profile', profile.data.id] });
  };

  const onEditFamilySituation = async (familySituationId: string, index: number) => {
    const { familySituations } = form.getFieldsValue();
    if (!profile) return;

    const familySituation = familySituations
      .filter((familySitatuation: any) => !!familySitatuation)
      .find((familySituation: any) => familySituation.id == familySituationId);
    if (!familySituation) return;

    if(!partnerCivilStates.includes(familySituation.civilState)) {
      familySituation['partnerFirstName'] = null;
      familySituation['partnerLastName'] = null;
      familySituation['partnerIncome'] = null;
      familySituation['spouseHandicapped'] = false;
      familySituation['mergingGrossNetCalculation'] = null;
    }

    try {
      const res: any = await editFamilySituation(profile.data.id, familySituationId, {
        ...familySituation,
        validFrom: moment(familySituation.validFrom).format('YYYY-MM-DD'),
        partnerBirthDate: familySituation.partnerBirthDate
          ? moment(familySituation.partnerBirthDate).format('YYYY-MM-DD')
          : null,
        spouseBirthday: familySituation.spouseBirthday
          ? moment(familySituation.spouseBirthday).format('YYYY-MM-DD')
          : null,
        weddingDate: familySituation.weddingDate
          ? moment(familySituation.weddingDate).format('YYYY-MM-DD')
          : null,
      });
      const newFamilySituation = res.data.find(
        (fs: any) => fs.validFrom === familySituation.validFrom.format('YYYY-MM-DD'),
      );
      setAllFamilySituations(allFamilySituations.map((f, i) => i === index ? newFamilySituation : f));
      resetFormAfterSuccessfulSubmit(familySituationId, index);
      message.success(t('users.profile.family-situations.family-situation-edited'));
    } catch (error) {
      applyErrorsToForm(error, familySituationId, index);
    }
  };

  const onDeleteFamilySituation = async (e: React.MouseEvent<HTMLElement, MouseEvent>, familySituationId: string) => {
    e.preventDefault();
    e.stopPropagation();

    if (!profile) return;

    const { familySituations } = form.getFieldsValue();
    const familySituation = familySituations.find((familySituation: any) => familySituation.id == familySituationId);
    if (!familySituation) return;

    if (familySituation.id.startsWith('new-')) {
      setAllFamilySituations((prev) => prev.filter((familySituation) => familySituation.id !== familySituationId));
      return;
    }

    try {
      await deleteFamilySituation(profile.data.id, familySituationId);
      message.success(t('users.profile.family-situations.family-situation-deleted'));
    } catch (error) {
      handleError(error);
    }

    client.invalidateQueries({ queryKey: ['get-profile', profile.data.id] });
  };
  
  const applyErrorsToForm = (error: any, familySituationId: string, index: number) => {
    const { familySituations } = form.getFieldsValue();
    const familySituation = familySituations
      .filter((familySituation: any) => !!familySituation)
      .find((familySituation: any) => familySituation.id == familySituationId);

    if(error.response.errors.hasOwnProperty('familySituationId')) {
      message.error(t(error.response.errors['familySituationId']));
    }

    if (!familySituation) {
      return;
    }

    form.setFields(
        Object.keys(familySituation).map((key) => ({
          name: ['familySituations', index, key],
          errors: error.response.errors[key] ? [error.response.errors[key]] : undefined,
        })),
    );
  }

  const resetFormAfterSuccessfulSubmit = (familySituationId: string, index: number) => {
    const { familySituations } = form.getFieldsValue();
    const familySituation = familySituations
      .filter((familySituation: any) => !!familySituation)
      .find((familySituation: any) => familySituation.id == familySituationId);

    if (!familySituation) {
      return;
    }

    form.setFields(Object.keys(familySituation).map((key) => ({
      name: ['familySituations', index, key],
      value: familySituation[key],
      errors: undefined,
    })));
  };

  return (
    <div className={className}>
      <span className={'title-wrapper'}>
        <h4>
          {t(
            socialSecretary === 'easy-pay'
              ? 'general.family-situation.family-situation'
              : 'general.family-situation.family-situations',
          )}
        </h4>
        {profile.data?.external?.missingExportRequirements?.includes('familySituation') && (
          <Tooltip title={t('users.profile.acerta.missing-family-situation')}>
            <i className={'icon-attention'} />
          </Tooltip>
        )}
      </span>
      <div className="content">
        {allFamilySituations.length > 0 && (
          <Collapse
            accordion
            activeKey={activeKey}
            expandIcon={({ isActive }) => <CaretRightOutlined rotate={isActive ? 90 : 0} />}
            onChange={(key) => setActiveKey(key as string[])}
          >
            {allFamilySituations.map((familySituation, i) => {
              const disabled = socialSecretary === 'acerta' ? i < allFamilySituations.length - 1 : false;
              const expired = familySituation.validUntil && socialSecretary !== 'acerta'
                ? moment(familySituation.validUntil).isBefore(moment())
                : false;
              const civilState = profile.meta.civilState.find(
                (civilState) => civilState.id == (familySituationsWatch?.[i] || familySituation).civilState,
              );
              const validFrom = moment(familySituationsWatch?.[i]?.validFrom || familySituation.validFrom).format(
                'YYYY-MM-DD',
              );
              const newFamilySituation = familySituation.id.startsWith('new-');
              const missingFields = familySituation.external?.missing
                ?.map((field) => t(translationByMissingField[field]) || null)
                ?.filter((f) => f);
              const headerTitle = `${civilState && civilState.label ? `${civilState.label} -` : ''} ${
                familySituation.validUntil
                  ? t('general.from-date-to-date', {
                      start: validFrom,
                      end: familySituation.validUntil,
                    })
                  : validFrom && socialSecretary !== 'easy-pay'
                  ? t('general.since-date', { date: validFrom })
                  : t('general.family-situation.new-family-situation')
              }`;

              return (
                <Collapse.Panel
                  header={socialSecretary !== 'easy-pay' ? headerTitle : civilState?.label}
                  key={familySituation.id}
                  className="site-collapse-custom-panel"
                  extra={
                    (familySituation.external && !familySituation.external.canDelete) ||
                    ['attentia', 'easy-pay'].includes(socialSecretary) ? undefined : (
                      <Button type="primary" danger onClick={(e) => onDeleteFamilySituation(e, familySituation.id)}>
                        <i className="icon-trash-empty" />
                      </Button>
                    )
                  }
                >
                  {familySituation.external?.shared &&
                    !!missingFields?.length &&
                    ['acerta', 'easy-pay'].includes(socialSecretary) && (
                      <Alert
                        showIcon
                        type="warning"
                        style={{ marginBottom: '10px' }}
                        message={
                          <span>
                            {t('users.profile.acerta.missing-fields')} <b>{missingFields.join(', ')}</b>
                          </span>
                        }
                      />
                    )}
                  <Form.Item name={['familySituations', i, 'id']} hidden />
                  <Row gutter={[20, 0]}>
                    <Col
                      lg={6}
                      md={12}
                      style={{
                        width: '100%',
                        display: socialSecretary !== 'easy-pay' ? 'flex' : 'none',
                      }}
                    >
                      <Form.Item label={t('general.valid-from')} name={['familySituations', i, 'validFrom']}>
                        <DatePicker size="large" style={{ width: '100%' }} disabled={expired || disabled} />
                      </Form.Item>
                    </Col>
                    <Col lg={6} md={12} style={{ width: '100%' }}>
                      <Form.Item
                        label={t('general.family-situation.civil-state')}
                        name={['familySituations', i, 'civilState']}
                      >
                        <Select size="large" disabled={expired || disabled}>
                          {profile.meta.civilState.map((civilState) => (
                            <Select.Option value={civilState.id}>{civilState.label}</Select.Option>
                          ))}
                        </Select>
                      </Form.Item>
                    </Col>
                    <Form.Item
                      noStyle
                      shouldUpdate={(prevValues, currentValues) =>
                        prevValues.familySituations?.[i]?.civilState !== currentValues.familySituations?.[i]?.civilState
                      }
                    >
                      {({ getFieldValue }) => {
                        const civilState = getFieldValue(['familySituations', i, 'civilState']);
                        return civilState == 1 || (socialSecretary === 'acerta' && partnerCivilStates.includes(civilState)) ? (
                          <Col lg={6} md={12} style={{ width: '100%' }}>
                            <Form.Item
                              label={t(
                                civilState == 8
                                  ? 'general.family-situation.civil-marriage-cohabitation-date'
                                  : 'general.family-situation.wedding-date',
                              )}
                              name={['familySituations', i, 'weddingDate']}
                            >
                              <DatePicker size="large" style={{ width: '100%' }} disabled={expired || disabled} />
                            </Form.Item>
                          </Col>
                        ) : null;
                      }}
                    </Form.Item>
                    <Form.Item
                      noStyle
                      shouldUpdate={(prevValues, currentValues) =>
                        prevValues.familySituations?.[i]?.civilState !== currentValues.familySituations?.[i]?.civilState
                      }
                    >
                      {({ getFieldValue }) => {
                        const civilState = getFieldValue(['familySituations', i, 'civilState']);
                        return partnerCivilStates.includes(civilState) ? (
                          <Col
                            lg={6}
                            md={12}
                            style={{ width: '100%', display: socialSecretary === 'acerta' ? 'block' : 'none' }}
                          >
                            <Form.Item
                              label={t('general.family-situation.merge-gross-calculation')}
                              name={['familySituations', i, 'mergingGrossNetCalculation']}
                            >
                              <Select size="large" disabled={expired || disabled} dropdownMatchSelectWidth={false}>
                                {profile.meta.mergingGrossNetCalculation?.map((m) => (
                                  <Select.Option value={m.id}>{m.label}</Select.Option>
                                ))}
                              </Select>
                            </Form.Item>
                          </Col>
                        ) : null;
                      }}
                    </Form.Item>
                  </Row>
                  <Row gutter={[20, 0]}>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item valuePropName="checked" name={['familySituations', i, 'handicapped']}>
                        <Checkbox disabled={expired || disabled}>{t('general.family-situation.worker-handicapped')}</Checkbox>
                      </Form.Item>
                    </Col>
                    <Form.Item
                      noStyle
                      shouldUpdate={(prevValues, currentValues) =>
                        prevValues.familySituations?.[i]?.civilState !== currentValues.familySituations?.[i]?.civilState
                      }
                    >
                      {({ getFieldValue }) => {
                        const civilState = getFieldValue(['familySituations', i, 'civilState']);
                        return (
                          <Col
                            lg={8}
                            md={12}
                            style={{
                              width: '100%',
                              display: (socialSecretary === 'easy-pay' ? ['1', '3', '8'] : partnerCivilStates).includes(
                                civilState,
                              )
                                ? 'flex'
                                : 'none',
                            }}
                          >
                            <Form.Item valuePropName="checked" name={['familySituations', i, 'spouseHandicapped']}>
                              <Checkbox disabled={expired || disabled}>{t('general.family-situation.spouse-handicapped')}</Checkbox>
                            </Form.Item>
                          </Col>
                        );
                      }}
                    </Form.Item>
                    <Col
                      lg={8}
                      md={12}
                      style={{ width: '100%', display: socialSecretary === 'attentia' ? 'block' : 'none' }}
                    >
                      <Form.Item valuePropName="checked" name={['familySituations', i, 'spouseHasIncome']}>
                        <Checkbox disabled={expired || disabled}>{t('general.family-situation.spouse-income')}</Checkbox>
                      </Form.Item>
                    </Col>
                  </Row>
                  <Form.Item
                    noStyle
                    shouldUpdate={(prevValues, currentValues) =>
                      prevValues.familySituations?.[i]?.civilState !== currentValues.familySituations?.[i]?.civilState
                    }
                  >
                    {({ getFieldValue }) => {
                      const civilState = getFieldValue(['familySituations', i, 'civilState']);
                      return (
                        <Row
                          gutter={[20, 0]}
                          style={{
                            display:
                              socialSecretary === 'easy-pay' && ['1', '3', '8'].includes(civilState) ? 'flex' : 'none',
                          }}
                        >
                          <Col lg={6} md={12} style={{ width: '100%' }}>
                            <Form.Item
                              label={t('general.family-situation.spouse-occupation')}
                              name={['familySituations', i, 'spouseOccupation']}
                            >
                              <Select size="large" disabled={expired || disabled} dropdownMatchSelectWidth={false}>
                                {profile.meta.spouseOccupation?.map((income) => (
                                  <Select.Option value={income.id}>{income.label}</Select.Option>
                                ))}
                              </Select>
                            </Form.Item>
                          </Col>
                          <Col lg={6} md={12} style={{ width: '100%' }}>
                            <Form.Item
                              label={t('general.family-situation.spouse-gender')}
                              name={['familySituations', i, 'spouseGender']}
                            >
                              <Select size="large" disabled={expired || disabled} dropdownMatchSelectWidth={false}>
                                {profile.meta.spouseGender?.map((income) => (
                                  <Select.Option value={income.id}>{income.label}</Select.Option>
                                ))}
                              </Select>
                            </Form.Item>
                          </Col>
                          <Col lg={6} md={12} style={{ width: '100%' }}>
                            <Form.Item
                              label={t('general.family-situation.spouse-birth-day')}
                              name={['familySituations', i, 'spouseBirthday']}
                            >
                              <DatePicker size="large" style={{ width: '100%' }} disabled={expired || disabled} />
                            </Form.Item>
                          </Col>
                        </Row>
                      );
                    }}
                  </Form.Item>
                  <Form.Item
                    noStyle
                    shouldUpdate={(prevValues, currentValues) =>
                      prevValues.familySituations?.[i]?.civilState !== currentValues.familySituations?.[i]?.civilState
                    }
                  >
                    {({ getFieldValue }) => {
                      const civilState = getFieldValue(['familySituations', i, 'civilState']);
                      return (
                        <Row
                          gutter={[20, 0]}
                          style={{
                            display:
                              socialSecretary === 'acerta' && partnerCivilStates.includes(civilState) ? 'flex' : 'none',
                          }}
                        >
                          <Col lg={6} md={12} style={{ width: '100%' }}>
                            <Form.Item
                              label={t('general.family-situation.partner-first-name')}
                              name={['familySituations', i, 'partnerFirstName']}
                            >
                              <Input
                                style={{ width: '100%' }}
                                size="large"
                                placeholder={t('general.family-situation.partner-first-name')}
                                disabled={expired || disabled}
                              />
                            </Form.Item>
                          </Col>
                          <Col lg={6} md={12} style={{ width: '100%' }}>
                            <Form.Item
                              label={t('general.family-situation.partner-last-name')}
                              name={['familySituations', i, 'partnerLastName']}
                            >
                              <Input
                                style={{ width: '100%' }}
                                size="large"
                                placeholder={t('general.family-situation.partner-last-name')}
                                disabled={expired || disabled}
                              />
                            </Form.Item>
                          </Col>
                          <Col lg={6} md={12} style={{ width: '100%' }}>
                            <Form.Item
                              label={t('general.family-situation.partner-birth-day')}
                              name={['familySituations', i, 'partnerBirthDate']}
                            >
                              <DatePicker size="large" style={{ width: '100%' }} disabled={expired || disabled} />
                            </Form.Item>
                          </Col>
                          <Col lg={6} md={12} style={{ width: '100%' }}>
                            <Form.Item
                              label={t('general.family-situation.partner-income')}
                              name={['familySituations', i, 'partnerIncome']}
                            >
                              <Select size="large" disabled={expired || disabled} dropdownMatchSelectWidth={false}>
                                {profile.meta.partnerIncome?.map((income) => (
                                  <Select.Option value={income.id}>{income.label}</Select.Option>
                                ))}
                              </Select>
                            </Form.Item>
                          </Col>
                        </Row>
                      );
                    }}
                  </Form.Item>
                  <Row gutter={[20, 0]}>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item
                        label={t('general.family-situation.number-children')}
                        name={['familySituations', i, 'childrenDependant']}
                      >
                        <InputNumber size="large" style={{ width: '100%' }} disabled={expired || disabled} />
                      </Form.Item>
                    </Col>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item
                        label={t('general.family-situation.number-handicapped-children')}
                        name={['familySituations', i, 'childrenHandicapped']}
                      >
                        <InputNumber size="large" style={{ width: '100%' }} disabled={expired || disabled} />
                      </Form.Item>
                    </Col>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item
                        label={t('general.family-situation.number-other-dependents')}
                        name={['familySituations', i, 'othersDependant']}
                      >
                        <InputNumber size="large" style={{ width: '100%' }} disabled={expired || disabled} />
                      </Form.Item>
                    </Col>
                  </Row>
                  <Row gutter={[20, 0]}>
                    <Col lg={6} md={12} style={{ width: '100%' }}>
                      <Form.Item
                        label={t('general.family-situation.number-other-handicapped')}
                        name={['familySituations', i, 'othersHandicapped']}
                      >
                        <InputNumber size="large" style={{ width: '100%' }} disabled={expired || disabled} />
                      </Form.Item>
                    </Col>
                    <Col lg={6} md={12} style={{ width: '100%' }}>
                      <Form.Item
                        label={t('general.family-situation.number-elderly-dependent')}
                        name={['familySituations', i, 'elderlyDependant']}
                      >
                        <InputNumber size="large" style={{ width: '100%' }} disabled={expired || disabled} />
                      </Form.Item>
                    </Col>
                    <Col lg={6} md={12} style={{ width: '100%' }}>
                      <Form.Item
                        label={t('general.family-situation.number-elderly-handicapped')}
                        name={['familySituations', i, 'elderlyHandicapped']}
                      >
                        <InputNumber size="large" style={{ width: '100%' }} disabled={expired || disabled} />
                      </Form.Item>
                    </Col>
                    <Col lg={6} md={12} style={{ width: '100%' }}>
                      <Form.Item
                        label={t('general.family-situation.number-elderly-care')}
                        name={['familySituations', i, 'elderlyCare']}
                      >
                        <InputNumber size="large" style={{ width: '100%' }} disabled={expired || disabled} />
                      </Form.Item>
                    </Col>
                  </Row>
                  {!(expired || disabled) && (
                    <Button
                      type="primary"
                      onClick={() =>
                        newFamilySituation
                          ? onSaveFamilySituation(familySituation.id, i)
                          : onEditFamilySituation(familySituation.id, i)
                      }
                    >
                      {newFamilySituation ? t('general.save') : t('general.save-changes')}
                    </Button>
                  )}
                </Collapse.Panel>
              );
            })}
          </Collapse>
        )}
        {socialSecretary !== 'easy-pay' && (
          <Button style={{ marginTop: 25 }} type="primary" onClick={onAddFamilySituation}>
            <i className="icon-plus" /> {t('general.family-situation.new-family-situation')}
          </Button>
        )}
      </div>
    </div>
  );
};

export default styled(FamilySituations)`
  .title-wrapper {
    display: flex;
    align-items: center;
    gap: 5px;
    margin: 10px 0 20px 0;

    i {
      color: ${colors.orange};
    }

    h4 {
      margin: 0 !important;
    }
  }
`;

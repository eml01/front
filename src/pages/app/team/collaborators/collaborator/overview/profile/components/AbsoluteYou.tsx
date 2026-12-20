import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { IPcCategory } from '@/types/hr/pc-category.model';
import { IUser } from '@/types/user.model';
import { getBase64, handleError } from '@/utils';
import { DeleteOutlined, DownOutlined, PlusOutlined, RightOutlined, UploadOutlined } from '@ant-design/icons';
import { Alert, Button, Checkbox, Form, Input, InputNumber, Radio, Select, Spin, Upload, message } from 'antd';
import { useForm } from 'antd/es/form/Form';
import { UploadFile } from 'antd/es/upload/interface';
import { RcFile } from 'antd/lib/upload';
import axios from 'axios';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import FormActions from '../../FormActions';
import HrField from './HrField';
import ModalError from './ModalError';

interface Props {
  className?: string;
  user?: IUser;
  // Incremented by the parent when the HR form is saved, so this tab silently
  // refetches and reflects the new status without a manual page refresh.
  reloadSignal?: number;
}

interface PcAssignment {
  pc_id?: string;
  employee_type?: string;
  category_id?: string;
  function_id?: string;
  is_default?: boolean;
  __expanded?: boolean; // UI only
}

interface PcData {
  categories: IPcCategory[];
  workerTypes: any[];
  loading: boolean;
}

const AbsoluteYou: React.FC<Props> = ({ className, user, reloadSignal }) => {
  const { i18n, t } = useTranslation();
  const {
    state: { activeDepartment, hrFields, loadingHrFields, loadingUserCategories, userCategories },
  } = useContext(AppContext);
  const [form] = useForm();
  const [loading, setLoading] = useState<boolean>(false);
  const [userData, setUserData] = useState<any>(null);
  const [loadingSyncAy, setLoadingSyncAy] = useState<boolean>(false);
  const [formHasChanged, setFormHasChanged] = useState<boolean>(false);
  const [filesListRecto, setFilesListRecto] = useState<UploadFile[]>([]);
  const [filesListVerso, setFilesListVerso] = useState<UploadFile[]>([]);
  const [idRecto, setIdRecto] = useState<RcFile | null>(null);
  const [idVerso, setIdVerso] = useState<RcFile | null>(null);
  const [modalErrorVisible, setModalErrorVisible] = useState<boolean>(false);
  const [errors, setErrors] = useState<any>({});
  // The account's available PCs and the collaborator's assignments (one block per PC).
  const [accountPcs, setAccountPcs] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<PcAssignment[]>([]);
  const [paramsLoaded, setParamsLoaded] = useState<boolean>(false);
  // Per-PC categories/worker types, prefetched for every account PC.
  const [pcDataCache, setPcDataCache] = useState<Record<string, PcData>>({});

  const locale = i18n.language || 'fr';
  // When the account exposes a single PC, the PC selector / default radio / add
  // button are pointless: show the fields flat without the committee chooser.
  const singlePc = accountPcs.length <= 1;

  useEffect(() => {
    if (!user) return;
    setParamsLoaded(false);
    getAccountPcs();
    getAyParams();
  }, [user]);

  // Seed one assignment block for collaborators that have none yet, defaulting to
  // the account's primary PC. Required for single-PC accounts where the PC selector
  // and the "add" button are hidden.
  useEffect(() => {
    if (!paramsLoaded || assignments.length > 0 || accountPcs.length === 0) return;
    const primary = accountPcs.find((p) => p.is_primary) || accountPcs[0];
    if (!primary) return;
    setAssignments([{ pc_id: String(primary.ay_id), is_default: true, __expanded: true }]);
    loadPcData(String(primary.ay_id));
  }, [paramsLoaded, assignments.length, accountPcs]);

  const getAccountPcs = () => {
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/ay/account-pc`, {
        params: { departmentId: activeDepartment?.id },
      })
      .then(({ data }) => {
        const pcs = data || [];
        setAccountPcs(pcs);
        pcs.forEach((pc: any) => loadPcData(String(pc.ay_id)));
      })
      .catch((error) => {
        handleError(error);
      });
  };

  const loadPcData = (pcId: string) => {
    if (!pcId) return;
    setPcDataCache((prev) => {
      if (prev[pcId]) return prev; // already loaded or loading
      return { ...prev, [pcId]: { categories: [], workerTypes: [], loading: true } };
    });
    Promise.all([
      axios.get(`${process.env.REACT_APP_API_URL}/v3/ay/pc-categories`, {
        params: { departmentId: activeDepartment?.id, pc_id: pcId },
      }),
      axios.get(`${process.env.REACT_APP_API_URL}/v3/ay/worker-type`, {
        params: { departmentId: activeDepartment?.id, pc_id: pcId },
      }),
    ])
      .then(([categoriesRes, workerTypesRes]) => {
        setPcDataCache((prev) => ({
          ...prev,
          [pcId]: { categories: categoriesRes.data || [], workerTypes: workerTypesRes.data || [], loading: false },
        }));
      })
      .catch((error) => {
        setPcDataCache((prev) => ({ ...prev, [pcId]: { categories: [], workerTypes: [], loading: false } }));
        handleError(error);
      });
  };

  // When the HR tab saves a status change, silently refetch so the displayed
  // status stays in sync. Guarded so we never clobber unsaved edits made here.
  useEffect(() => {
    if (!user || !reloadSignal || formHasChanged) return;
    getAyParams(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadSignal]);

  const getAyParams = (silent = false) => {
    if (!silent) {
      setLoading(true);
      onReset(true);
    }
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/ay/user/${user?.recordId}`, {
        params: { departmentId: activeDepartment?.id },
      })
      .then(({ data }) => {
        form.setFieldsValue({
          ...data.ay,
          id_recto_file: data.id_recto,
          id_verso_file: data.id_verso,
          ...data,
        });
        setUserData(data.ay);

        const pcs: PcAssignment[] = Array.isArray(data.pcs) && data.pcs.length > 0 ? data.pcs : [];
        setAssignments(pcs);
        setParamsLoaded(true);
        pcs.forEach((pc) => pc.pc_id && loadPcData(String(pc.pc_id)));

        if (data.id_recto) {
          setFilesListRecto([{ uid: '-1', name: data.id_recto, url: data.id_recto }]);
        } else {
          setFilesListRecto([]);
        }
        if (data.id_verso) {
          setFilesListVerso([{ uid: '-1', name: data.id_verso, url: data.id_verso }]);
        } else {
          setFilesListVerso([]);
        }
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  // --- assignment helpers ---
  const mutateAssignment = (index: number, patch: Partial<PcAssignment>) => {
    setAssignments((prev) => prev.map((a, i) => (i === index ? { ...a, ...patch } : a)));
    setFormHasChanged(true);
  };

  const onRowPcChange = (index: number, pcId: string) => {
    if (pcId) loadPcData(pcId);
    // changing the PC resets the dependent fields
    mutateAssignment(index, { pc_id: pcId, employee_type: undefined, category_id: undefined, function_id: undefined });
  };

  const onRowCategoryChange = (index: number, categoryId: string) => {
    mutateAssignment(index, { category_id: categoryId, function_id: undefined });
  };

  const setDefault = (index: number) => {
    setAssignments((prev) => prev.map((a, i) => ({ ...a, is_default: i === index })));
    setFormHasChanged(true);
  };

  const addAssignment = () => {
    setAssignments((prev) => [...prev, { is_default: prev.length === 0, __expanded: true }]);
    setFormHasChanged(true);
  };

  const toggleExpand = (index: number) => {
    setAssignments((prev) => prev.map((a, i) => (i === index ? { ...a, __expanded: !a.__expanded } : a)));
  };

  const removeAssignment = (index: number) => {
    setAssignments((prev) => {
      const next = prev.filter((_, i) => i !== index);
      // keep exactly one default
      if (next.length > 0 && !next.some((a) => a.is_default)) {
        next[0] = { ...next[0], is_default: true };
      }
      return next;
    });
    setFormHasChanged(true);
  };

  const validateAssignments = (): boolean => {
    if (assignments.length === 0) {
      message.error(t('USERS.AY_PC_FILL_ALL'));
      return false;
    }
    for (const a of assignments) {
      if (!a.pc_id || !a.employee_type || !a.category_id || !a.function_id) {
        message.error(t('USERS.AY_PC_FILL_ALL'));
        return false;
      }
    }
    if (!assignments.some((a) => a.is_default)) {
      message.error(t('USERS.AY_PC_FILL_ALL'));
      return false;
    }
    return true;
  };

  const onFinish = (values: any) => {
    if (!validateAssignments()) return;
    setLoading(true);
    axios
      .patch(
        `${process.env.REACT_APP_API_URL}/v3/ay/user/${user?.recordId}`,
        {
          ay: {
            ...values,
            pcs: assignments.map((a) => ({
              pc_id: a.pc_id,
              employee_type: a.employee_type,
              category_id: a.category_id,
              function_id: a.function_id,
              is_default: a.is_default,
            })),
            id_recto: undefined,
            id_recto_file: undefined,
            id_verso: undefined,
            id_verso_file: undefined,
          },
          id_recto: values.id_recto,
          id_verso: values.id_verso,
        },
        {
          params: { departmentId: activeDepartment?.id },
        },
      )
      .then(() => {
        message.success(t('USERS.AY_USERS_SYNCED'));
        setFormHasChanged(false);
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const onSync = () => {
    setLoadingSyncAy(true);
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/ay/sync-user`,
        {},
        {
          params: { departmentId: activeDepartment?.id, recordId: user?.recordId },
        },
      )
      .then(() => {
        message.success(t('USERS.AY_USERS_SYNCED'));
      })
      .catch((error) => {
        if (error && error.response && error.response && error.response.data.statusCode == 422) {
          setModalErrorVisible(true);
          setErrors(error.response.data.errors);
        } else {
          handleError(error);
        }
      })
      .finally(() => {
        setLoadingSyncAy(false);
      });
  };

  const beforeUpload = (file: RcFile, side: 'recto' | 'verso') => {
    if (side == 'recto') {
      setIdRecto(file);
      getBase64(file).then((base64) => {
        form.setFieldsValue({ id_recto: base64 });
      });
      setFilesListRecto([{ ...file, originFileObj: file }]);
    } else {
      setIdVerso(file);
      getBase64(file).then((base64) => {
        form.setFieldsValue({ id_verso: base64 });
      });
      setFilesListVerso([{ ...file, originFileObj: file }]);
    }
    return false;
  };

  const onClearFile = (side: 'recto' | 'verso') => {
    if (side == 'recto') {
      setIdRecto(null);
      setFilesListRecto([]);
    }
    if (side == 'verso') {
      setIdVerso(null);
      setFilesListVerso([]);
    }
  };

  const onReset = (full = false) => {
    setFormHasChanged(false);
    setIdRecto(null);
    setIdVerso(null);
    form.resetFields();
    if (userData && !full) {
      form.setFieldsValue(userData);
      if (userData && userData.id_recto) {
        setFilesListRecto([{ uid: '-1', name: userData.id_recto, url: userData.id_recto }]);
      }
      form.setFieldsValue(userData);
      if (userData && userData.id_verso) {
        setFilesListVerso([{ uid: '-1', name: userData.id_verso, url: userData.id_verso }]);
      }
    }
  };

  let previousField = '';

  return (
    <div className={className}>
      <Spin spinning={loadingHrFields || loading}>
        <Form
          className="container"
          layout="vertical"
          form={form}
          onFinish={onFinish}
          onValuesChange={() => setFormHasChanged(true)}
          style={{ paddingBottom: formHasChanged ? 50 : 0 }}
        >
          <h4>Ref. AbsoluteYOU : {form.getFieldValue('ay_id') || '----'}</h4>
          <div className="content">
            <div className="left">
              <div style={{ display: 'none' }}>
                <Form.Item label="ID" name={'ay_id'}>
                  <Input size="large" placeholder="ID" readOnly disabled />
                </Form.Item>
              </div>
              <Form.Item label={t('GLOBAL.USER_CATEGORY')} name={'user_type'}>
                <Select
                  style={{ width: '100%' }}
                  getPopupContainer={(trigger) => trigger}
                  allowClear={true}
                  loading={loadingUserCategories}
                  disabled={loadingUserCategories}
                  placeholder={t('FORMS.USER_CATEGORY_PLACEHOLDER')}
                  size="large"
                >
                  {userCategories
                    ?.filter((x) => x.active)
                    ?.map((userCategory) => (
                      <Select.Option key={`status_${userCategory.id}`} value={userCategory.id!}>
                        {userCategory.name}
                      </Select.Option>
                    ))}
                </Select>
              </Form.Item>

              {/* Single-PC account: render worker type / category / function as plain
                  grid cells (2x2 with the user status), no committee chooser. */}
              {singlePc &&
                (() => {
                  const a = assignments[0] || {};
                  const pcId = a.pc_id ? String(a.pc_id) : '';
                  const data = pcId ? pcDataCache[pcId] : undefined;
                  const activeCategory = data?.categories.find((c) => String(c.id) == String(a.category_id));
                  const notActivated = !!pcId && data && !data.loading && data.workerTypes.length === 0;
                  if (notActivated) {
                    return (
                      <Alert
                        type="warning"
                        showIcon
                        style={{ gridColumn: '1 / -1', marginBottom: 16 }}
                        message={t('USERS.AY_PC_NOT_ACTIVATED')}
                      />
                    );
                  }
                  return (
                    <>
                      <Form.Item label={t('GLOBAL.WORKER_TYPE')}>
                        <Select
                          style={{ width: '100%' }}
                          getPopupContainer={(trigger) => trigger}
                          allowClear
                          loading={data?.loading}
                          disabled={!pcId || data?.loading}
                          placeholder={t('GLOBAL.WORKER_TYPE')}
                          size="large"
                          value={a.employee_type}
                          onChange={(v) => mutateAssignment(0, { employee_type: v ? String(v) : undefined })}
                        >
                          {(data?.workerTypes || []).map((type) => (
                            <Select.Option key={`wt_single_${type.id}`} value={String(type.id)}>
                              {type[`name_${locale}`]}
                            </Select.Option>
                          ))}
                        </Select>
                      </Form.Item>
                      <Form.Item label={t('GLOBAL.JOB_CATEGORY')}>
                        <Select
                          style={{ width: '100%' }}
                          getPopupContainer={(trigger) => trigger}
                          showSearch
                          allowClear
                          disabled={!pcId || data?.loading}
                          filterOption={(input, option) =>
                            option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0
                          }
                          placeholder={t('GLOBAL.JOB_CATEGORY')}
                          size="large"
                          value={a.category_id}
                          onChange={(v) => onRowCategoryChange(0, v ? String(v) : '')}
                        >
                          {(data?.categories || []).map((category) => (
                            <Select.Option key={`cat_single_${category.id}`} value={String(category.id)}>
                              {(category as any)[`name_${locale}`]}
                            </Select.Option>
                          ))}
                        </Select>
                      </Form.Item>
                      <Form.Item label={t('GLOBAL.FUNCTION')}>
                        <Select
                          style={{ width: '100%' }}
                          getPopupContainer={(trigger) => trigger}
                          showSearch
                          allowClear
                          disabled={!activeCategory}
                          filterOption={(input, option) =>
                            option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0
                          }
                          placeholder={t('GLOBAL.FUNCTION')}
                          size="large"
                          value={a.function_id}
                          onChange={(v) => mutateAssignment(0, { function_id: v ? String(v) : undefined })}
                        >
                          {activeCategory &&
                            activeCategory.functions.map((fn) => (
                              <Select.Option key={`fn_single_${fn.id}`} value={String(fn.id)}>
                                {(fn as any)[`name_${locale}`]}
                              </Select.Option>
                            ))}
                        </Select>
                      </Form.Item>
                    </>
                  );
                })()}

              {/* Multi-PC account: one collapsible block per paritair committee. */}
              {!singlePc && (
              <div className="pc-assignments">
                {assignments.map((assignment, index) => {
                  const pcId = assignment.pc_id ? String(assignment.pc_id) : '';
                  const data = pcId ? pcDataCache[pcId] : undefined;
                  const notActivated = !!pcId && data && !data.loading && data.workerTypes.length === 0;
                  const activeCategory = data?.categories.find((c) => String(c.id) == String(assignment.category_id));
                  const cpNumber = accountPcs.find((p) => String(p.ay_id) === pcId)?.pc_number;
                  const activeFunction = activeCategory?.functions.find(
                    (f) => String(f.id) === String(assignment.function_id),
                  );
                  const functionName = activeFunction ? (activeFunction as any)[`name_${locale}`] : '';
                  const summary = [cpNumber, functionName].filter(Boolean).join(' · ');
                  return (
                    <div
                      className={`pc-block${singlePc ? ' flat' : ''}${assignment.__expanded ? ' expanded' : ''}`}
                      key={`pc-${index}`}
                    >
                      {!singlePc && (
                        <div className="pc-block-summary" onClick={() => toggleExpand(index)}>
                          <span className="caret">{assignment.__expanded ? <DownOutlined /> : <RightOutlined />}</span>
                          <span className="summary-text">{summary || t('GLOBAL.PARITAIR_COMMITTEE')}</span>
                          {assignment.is_default && <span className="default-badge">{t('GLOBAL.DEFAULT')}</span>}
                          {assignments.length > 1 && (
                            <Button
                              type="text"
                              danger
                              size="small"
                              className="remove-pc"
                              icon={<DeleteOutlined />}
                              onClick={(e) => {
                                e.stopPropagation();
                                removeAssignment(index);
                              }}
                            />
                          )}
                        </div>
                      )}

                      {(singlePc || assignment.__expanded) && (
                        <div className="pc-block-body">
                          {!singlePc && (
                            <Radio checked={!!assignment.is_default} onChange={() => setDefault(index)}>
                              {t('GLOBAL.DEFAULT')}
                            </Radio>
                          )}
                          {!singlePc && (
                            <div className="pc-field">
                              <label>{t('GLOBAL.PARITAIR_COMMITTEE')}</label>
                              <Select
                                style={{ width: '100%' }}
                                getPopupContainer={(trigger) => trigger}
                                showSearch
                                optionFilterProp="children"
                                filterOption={(input, option) =>
                                  option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0
                                }
                                placeholder={t('GLOBAL.PARITAIR_COMMITTEE')}
                                size="large"
                                value={assignment.pc_id}
                                onChange={(v) => onRowPcChange(index, v ? String(v) : '')}
                              >
                                {accountPcs.map((pc) => (
                                  <Select.Option key={`pc_${index}_${pc.ay_id}`} value={String(pc.ay_id)}>
                                    {`${pc.pc_number} - ${pc[`name_${locale}`] || pc.name_fr}`}
                                  </Select.Option>
                                ))}
                              </Select>
                            </div>
                          )}

                          {notActivated ? (
                            <Alert
                              type="warning"
                              showIcon
                              style={{ marginTop: 12 }}
                              message={t('USERS.AY_PC_NOT_ACTIVATED')}
                            />
                          ) : (
                            <>
                              <div className="pc-field">
                                <label>{t('GLOBAL.WORKER_TYPE')}</label>
                                <Select
                                  style={{ width: '100%' }}
                                  getPopupContainer={(trigger) => trigger}
                                  allowClear
                                  loading={data?.loading}
                                  disabled={!pcId || data?.loading}
                                  placeholder={t('GLOBAL.WORKER_TYPE')}
                                  size="large"
                                  value={assignment.employee_type}
                                  onChange={(v) => mutateAssignment(index, { employee_type: v ? String(v) : undefined })}
                                >
                                  {(data?.workerTypes || []).map((type) => (
                                    <Select.Option key={`wt_${index}_${type.id}`} value={String(type.id)}>
                                      {type[`name_${locale}`]}
                                    </Select.Option>
                                  ))}
                                </Select>
                              </div>
                              <div className="pc-field">
                                <label>{t('GLOBAL.JOB_CATEGORY')}</label>
                                <Select
                                  style={{ width: '100%' }}
                                  getPopupContainer={(trigger) => trigger}
                                  showSearch
                                  allowClear
                                  disabled={!pcId || data?.loading}
                                  filterOption={(input, option) =>
                                    option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0
                                  }
                                  placeholder={t('GLOBAL.JOB_CATEGORY')}
                                  size="large"
                                  value={assignment.category_id}
                                  onChange={(v) => onRowCategoryChange(index, v ? String(v) : '')}
                                >
                                  {(data?.categories || []).map((category) => (
                                    <Select.Option key={`cat_${index}_${category.id}`} value={String(category.id)}>
                                      {(category as any)[`name_${locale}`]}
                                    </Select.Option>
                                  ))}
                                </Select>
                              </div>
                              <div className="pc-field">
                                <label>{t('GLOBAL.FUNCTION')}</label>
                                <Select
                                  style={{ width: '100%' }}
                                  getPopupContainer={(trigger) => trigger}
                                  showSearch
                                  allowClear
                                  disabled={!activeCategory}
                                  filterOption={(input, option) =>
                                    option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0
                                  }
                                  placeholder={t('GLOBAL.FUNCTION')}
                                  size="large"
                                  value={assignment.function_id}
                                  onChange={(v) => mutateAssignment(index, { function_id: v ? String(v) : undefined })}
                                >
                                  {activeCategory &&
                                    activeCategory.functions.map((fn) => (
                                      <Select.Option key={`fn_${index}_${fn.id}`} value={String(fn.id)}>
                                        {(fn as any)[`name_${locale}`]}
                                      </Select.Option>
                                    ))}
                                </Select>
                              </div>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}

                <Button type="dashed" block icon={<PlusOutlined />} onClick={addAssignment} style={{ marginBottom: 16 }}>
                  {t('GLOBAL.AY_ADD_PC')}
                </Button>
              </div>
              )}

              <Form.Item name="manual_wage" valuePropName="checked">
                <Checkbox>{t('GLOBAL.AY_MANUAL_WAGE')}</Checkbox>
              </Form.Item>

              <Form.Item
                shouldUpdate={(prevValues, currentValues) => prevValues.manual_wage !== currentValues.manual_wage}
              >
                {({ getFieldValue }) =>
                  getFieldValue('manual_wage') && (
                    <Form.Item label={t('GLOBAL.HOURLY_WAGE')} name="hourly_wage" rules={[{ required: true }]}>
                      <InputNumber
                        size="large"
                        min={0}
                        max={1000}
                        step={0.01}
                        placeholder={t('GLOBAL.HOURLY_WAGE')}
                        style={{ width: '100%' }}
                      />
                    </Form.Item>
                  )
                }
              </Form.Item>

              {hrFields.map((field, index) => {
                previousField = hrFields[index - 1] ? hrFields[index - 1].name : '';
                if (previousField == 'dependent_spouse') {
                  previousField = 'dependent_children';
                  return (
                    <>
                      <Form.Item
                        label={t('GLOBAL.DEPENDENT_CHILDREN')}
                        name={'dependent_children'}
                        rules={[{ required: true }]}
                      >
                        <InputNumber
                          size="large"
                          placeholder={t('GLOBAL.DEPENDENT_CHILDREN')}
                          style={{ width: '100%' }}
                        />
                      </Form.Item>
                      <HrField className="field" field={field} />
                    </>
                  );
                }
                return <HrField className="field" field={field} />;
              })}
            </div>
            <div className="right">
              <div className="identity-card">
                <Form.Item className="id-hidden" name="id_recto">
                  <Input hidden />
                </Form.Item>
                <Form.Item label={t('GLOBAL.IDENTITY_CARD_FRONT')} name="id_recto_file" rules={[{ required: true }]}>
                  <Upload
                    beforeUpload={(file: RcFile) => beforeUpload(file, 'recto')}
                    listType="picture-card"
                    accept="image/png, image/jpeg, image/jpg"
                    maxCount={1}
                    onRemove={() => onClearFile('recto')}
                    fileList={filesListRecto}
                    multiple={false}
                  >
                    {!idRecto && filesListRecto.length < 1 && <UploadOutlined />}
                  </Upload>
                </Form.Item>
                <Form.Item className="id-hidden" name="id_verso">
                  <Input hidden />
                </Form.Item>
                <Form.Item label={t('GLOBAL.IDENTITY_CARD_BACK')} name="id_verso_file" rules={[{ required: true }]}>
                  <Upload
                    beforeUpload={(file: RcFile) => beforeUpload(file, 'verso')}
                    listType="picture-card"
                    accept="image/png, image/jpeg, image/jpg"
                    maxCount={1}
                    onRemove={() => onClearFile('verso')}
                    fileList={filesListVerso}
                    multiple={false}
                  >
                    {!idVerso && filesListVerso.length < 1 && <UploadOutlined />}
                  </Upload>
                </Form.Item>
              </div>
              <Button
                size="large"
                htmlType="button"
                loading={loadingSyncAy}
                type="primary"
                className="sync-button"
                onClick={onSync}
              >
                {t('GLOBAL.SYNC_TO_AY')}
              </Button>
            </div>
          </div>
          <FormActions saving={loading} onReset={onReset} active={formHasChanged} />
        </Form>
      </Spin>
      <ModalError errors={errors} setErrors={setErrors} visible={modalErrorVisible} setVisible={setModalErrorVisible} />
    </div>
  );
};

export default styled(AbsoluteYou)`
  .container {
    display: flex;
    flex-direction: column;

    .manual_wage {
      .ant-form-item-control {
        justify-content: center;
      }
    }

    .content {
      display: flex;
      align-items: flex-start;
      gap: 25px;

      .left {
        flex: 1;
        display: grid;
        grid-template-columns: 48% 48%;
        grid-column-gap: 25px;
      }

      .pc-assignments {
        grid-column: 1 / -1;
      }

      .pc-block {
        border: 1px solid #e8e8e8;
        border-radius: 8px;
        margin-bottom: 12px;

        &.expanded {
          border-color: ${colors.ayBrand};
        }

        &.flat {
          border: none;
          border-radius: 0;
          margin-bottom: 0;

          .pc-block-body {
            padding: 0;
          }
        }

        .pc-block-summary {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 12px 16px;
          cursor: pointer;
          user-select: none;

          .caret {
            color: #8c8c8c;
            display: inline-flex;
          }

          .summary-text {
            flex: 1;
            font-weight: 500;
          }

          .default-badge {
            background: ${colors.ayBrand};
            color: #fff;
            border-radius: 10px;
            padding: 1px 8px;
            font-size: 11px;
            text-transform: uppercase;
          }

          .remove-pc {
            flex: 0 0 auto;
          }
        }

        .pc-block-body {
          padding: 0 16px 16px;

          .ant-radio-wrapper {
            margin-bottom: 12px;
          }
        }

        .pc-field {
          margin-bottom: 12px;

          label {
            display: block;
            margin-bottom: 4px;
          }
        }
      }

      .right {
        .identity-card {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;

          div {
            max-width: 200px;
          }
        }

        .id-hidden {
          display: none;
        }

        .sync-button {
          background-color: ${colors.ayBrand};
          border-color: ${colors.ayBrand};
          width: 100%;
          text-transform: uppercase;
        }

        .ant-upload-picture-card-wrapper {
          width: 150px;
          max-width: 150px;

          .ant-upload-list-picture-card-container,
          .ant-upload-select {
            width: 100%;
          }
        }
      }
    }
  }
`;

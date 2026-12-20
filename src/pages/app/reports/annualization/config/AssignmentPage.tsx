import AppContext from '@/pages/app/context';
import { IAnnualizationAssignment, IAnnualizationConfig } from '@/types/annualization.model';
import { handleError } from '@/utils';
import {
  DeleteOutlined,
  EditOutlined,
  InfoCircleOutlined,
  PauseCircleOutlined,
  PlayCircleOutlined,
  StopOutlined,
} from '@ant-design/icons';
import {
  Button,
  Checkbox,
  DatePicker,
  Divider,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Radio,
  Select,
  Space,
  Spin,
  Table,
  Tag,
  Tooltip,
  message,
} from 'antd';
import axios from 'axios';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useParams } from 'react-router-dom';
import styled from 'styled-components';

interface Props {
  className?: string;
}

interface DepartmentUser {
  recordId: string;
  id: string;
  displayName: string;
  userCategory?: string;
  userCategoryName?: string;
  active?: boolean;
}

interface UserCategory {
  id: string;
  name: string;
}

const AssignmentPage: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation();
  const history = useHistory();
  const { configId } = useParams() as { configId: string };
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);

  const [config, setConfig] = useState<IAnnualizationConfig | null>(null);
  const [assignments, setAssignments] = useState<IAnnualizationAssignment[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);
  const [selectedRowKeys, setSelectedRowKeys] = useState<string[]>([]);
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [availableUsers, setAvailableUsers] = useState<DepartmentUser[]>([]);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [addingUsers, setAddingUsers] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userCategories, setUserCategories] = useState<UserCategory[]>([]);
  const [modalSearch, setModalSearch] = useState('');
  const [modalActiveFilter, setModalActiveFilter] = useState<'active' | 'inactive'>('active');
  const [addForm] = Form.useForm();
  const [editBalanceForm] = Form.useForm();
  const [editBalanceModal, setEditBalanceModal] = useState<{
    visible: boolean;
    assignment: IAnnualizationAssignment | null;
  }>({ visible: false, assignment: null });
  const [savingBalance, setSavingBalance] = useState(false);

  const watchedInitialBalance = Form.useWatch('initialBalanceHours', addForm);

  useEffect(() => {
    fetchData();
  }, [configId, activeDepartmentId, statusFilter]);

  const fetchData = async () => {
    if (!activeDepartmentId || !configId) return;
    setLoading(true);
    try {
      const [configRes, assignmentsRes] = await Promise.all([
        axios.get(`${process.env.REACT_APP_API_URL}/v3/annualization/configs/${configId}`, {
          params: { departmentId: activeDepartmentId },
        }),
        axios.get(`${process.env.REACT_APP_API_URL}/v3/annualization/configs/${configId}/assignments`, {
          params: { departmentId: activeDepartmentId, limit: 10000, ...(statusFilter ? { status: statusFilter } : {}) },
        }),
      ]);
      const configData = configRes.data?.data || configRes.data;
      setConfig(configData);
      const rawAssign = assignmentsRes.data?.data || assignmentsRes.data;
      setAssignments(Array.isArray(rawAssign) ? rawAssign : []);
      setSelectedRowKeys([]);
    } catch (error) {
      handleError(error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableUsers = async () => {
    if (!activeDepartmentId) return;
    setLoadingUsers(true);
    try {
      const { data } = await axios.get(`${process.env.REACT_APP_API_URL}/v3/annualization/employees`, {
        params: { departmentId: activeDepartmentId },
      });
      const rawUsers = data?.data || [];
      const users = Array.isArray(rawUsers) ? rawUsers : [];
      // Extract unique categories from users
      const catNames = [...new Set(users.map((u: any) => u.category).filter(Boolean))];
      setUserCategories(catNames.map((name: string, i: number) => ({ id: String(i), name })));
      // Filter out users already assigned
      const assignedRecordIds = new Set(assignments.map((a) => a.employee?.recordId).filter(Boolean));
      const available = users.filter((u: any) => !assignedRecordIds.has(u.recordId));
      setAvailableUsers(
        available.map((u: any) => ({
          recordId: u.recordId,
          id: u.recordId,
          displayName: `${u.firstName || ''} ${u.lastName || ''}`.trim() || `User ${u.recordId}`,
          userCategory: u.category,
          userCategoryName: u.category,
          active: u.active !== false,
        })),
      );
    } catch (error) {
      handleError(error);
    } finally {
      setLoadingUsers(false);
    }
  };

  const onOpenAddModal = () => {
    setAddModalVisible(true);
    setSelectedUserIds([]);
    setModalSearch('');
    setModalActiveFilter('active');
    addForm.resetFields();
    fetchAvailableUsers();
  };

  const onAddEmployees = async () => {
    if (selectedUserIds.length === 0) return;
    setAddingUsers(true);
    try {
      const values = addForm.getFieldsValue();
      const assignmentsPayload = selectedUserIds.map((recordId) => ({
        record_id: recordId,
        contract_weekly_hours: values.contractWeeklyHours || config?.weeklyLow || 35,
        effective_from: values.effectiveFrom
          ? values.effectiveFrom.format('YYYY-MM-DD')
          : config?.periodStart || moment().format('YYYY-MM-DD'),
        initial_balance_hours: values.initialBalanceHours || 0,
        initial_balance_reason: values.initialBalanceReason || null,
      }));

      await axios.post(`${process.env.REACT_APP_API_URL}/v3/annualization/configs/${configId}/assignments`, {
        departmentId: activeDepartmentId,
        assignments: assignmentsPayload,
      });

      message.success(t('ANNUALIZATION.ASSIGNMENT.SAVED'));
      setAddModalVisible(false);
      setSelectedUserIds([]);
      fetchData();
    } catch (error) {
      handleError(error);
    } finally {
      setAddingUsers(false);
    }
  };

  const onBulkRemove = () => {
    Promise.all(
      selectedRowKeys.map((id) =>
        axios.delete(`${process.env.REACT_APP_API_URL}/v3/annualization/configs/${configId}/assignments/${id}`, {
          data: { departmentId: activeDepartmentId },
        }),
      ),
    )
      .then(() => {
        message.success(t('ANNUALIZATION.ASSIGNMENT.REMOVED'));
        setSelectedRowKeys([]);
        fetchData();
      })
      .catch((error) => {
        handleError(error);
      });
  };

  const onRemoveAssignment = (assignmentId: string) => {
    axios
      .delete(`${process.env.REACT_APP_API_URL}/v3/annualization/configs/${configId}/assignments/${assignmentId}`, {
        data: { departmentId: activeDepartmentId },
      })
      .then(() => {
        message.success(t('ANNUALIZATION.ASSIGNMENT.REMOVED'));
        fetchData();
      })
      .catch((error) => {
        handleError(error);
      });
  };

  const onUpdateStatus = (assignmentId: string, status: string) => {
    axios
      .patch(`${process.env.REACT_APP_API_URL}/v3/annualization/configs/${configId}/assignments/${assignmentId}`, {
        departmentId: activeDepartmentId,
        status,
      })
      .then(() => {
        message.success(t('ANNUALIZATION.ASSIGNMENT.STATUS_UPDATED'));
        fetchData();
      })
      .catch((error) => {
        handleError(error);
      });
  };

  const onOpenEditBalance = (assignment: IAnnualizationAssignment) => {
    editBalanceForm.setFieldsValue({
      initialBalanceHours: assignment.initialBalanceHours || 0,
      initialBalanceReason: assignment.initialBalanceReason || '',
    });
    setEditBalanceModal({ visible: true, assignment });
  };

  const onSaveBalance = () => {
    const assignment = editBalanceModal.assignment;
    if (!assignment) return;

    const values = editBalanceForm.getFieldsValue();
    const newBalance = values.initialBalanceHours || 0;
    const hasCounters = !!assignment.latestDelta;
    const balanceChanged = newBalance !== (assignment.initialBalanceHours || 0);

    const doSave = () => {
      setSavingBalance(true);
      axios
        .patch(`${process.env.REACT_APP_API_URL}/v3/annualization/configs/${configId}/assignments/${assignment.id}`, {
          departmentId: activeDepartmentId,
          status: assignment.status,
          initial_balance_hours: newBalance,
          initial_balance_reason: values.initialBalanceReason || null,
        })
        .then(() => {
          message.success(t('ANNUALIZATION.ASSIGNMENT.SAVED'));
          setEditBalanceModal({ visible: false, assignment: null });
          fetchData();
        })
        .catch((error) => {
          handleError(error);
        })
        .finally(() => {
          setSavingBalance(false);
        });
    };

    if (hasCounters && balanceChanged) {
      Modal.confirm({
        title: t('ANNUALIZATION.ASSIGNMENT.RECALCULATE_CONFIRM_TITLE'),
        content: t('ANNUALIZATION.ASSIGNMENT.RECALCULATE_CONFIRM_MESSAGE'),
        okText: t('ANNUALIZATION.ASSIGNMENT.RECALCULATE_CONFIRM_OK'),
        cancelText: t('GLOBAL.CANCEL'),
        onOk: doSave,
      });
    } else {
      doSave();
    }
  };

  // Helper to get employee name
  const getEmployeeName = (a: IAnnualizationAssignment) => {
    if (a.employee) {
      return `${a.employee.firstName || ''} ${a.employee.lastName || ''}`.trim();
    }
    return '';
  };

  const filteredModalUsers = availableUsers.filter((u) => {
    const matchesSearch = u.displayName.toLowerCase().includes(modalSearch.toLowerCase());
    const matchesActive = modalActiveFilter === 'active' ? u.active !== false : u.active === false;
    return matchesSearch && matchesActive;
  });

  const filteredAssignments = assignments.filter((a) => {
    const name = getEmployeeName(a);
    return name.toLowerCase().includes(search.toLowerCase());
  });

  const columns = [
    {
      title: <Tooltip title={t('ANNUALIZATION.ASSIGNMENT.NAME_TOOLTIP')}>{t('GLOBAL.NAME')}</Tooltip>,
      key: 'employeeName',
      render: (_: any, record: IAnnualizationAssignment) => getEmployeeName(record),
      sorter: (a: IAnnualizationAssignment, b: IAnnualizationAssignment) =>
        getEmployeeName(a).localeCompare(getEmployeeName(b)),
    },
    {
      title: <Tooltip title={t('ANNUALIZATION.ASSIGNMENT.STATUS_TOOLTIP')}>{t('GLOBAL.STATUS')}</Tooltip>,
      dataIndex: 'status',
      key: 'status',
      render: (value: string) => (
        <Tag color={(value || '').toUpperCase() === 'ACTIVE' ? 'green' : 'default'}>
          {t(`ANNUALIZATION.STATUS.${(value || 'ACTIVE').toUpperCase()}`)}
        </Tag>
      ),
    },
    {
      title: (
        <Tooltip title={t('ANNUALIZATION.ASSIGNMENT.CONTRACT_HOURS_TOOLTIP')}>
          {t('ANNUALIZATION.ASSIGNMENT.CONTRACT_HOURS')}
        </Tooltip>
      ),
      dataIndex: 'contractWeeklyHours',
      key: 'contractWeeklyHours',
      render: (value: number) => (value != null ? `${value}h/sem` : '-'),
    },
    {
      title: t('ANNUALIZATION.ASSIGNMENT.INITIAL_BALANCE'),
      dataIndex: 'initialBalanceHours',
      key: 'initialBalanceHours',
      render: (value: number, record: IAnnualizationAssignment) => {
        if (!value || value === 0) return <span style={{ color: '#bfbfbf' }}>-</span>;
        const color = value > 0 ? '#52c41a' : '#fa8c16';
        const text = value > 0 ? `+${value}h` : `${value}h`;
        return (
          <Tooltip title={record.initialBalanceReason || ''}>
            <span style={{ color }}>{text}</span>
          </Tooltip>
        );
      },
    },
    {
      title: (
        <Tooltip title={t('ANNUALIZATION.ASSIGNMENT.EFFECTIVE_FROM_TOOLTIP')}>
          {t('ANNUALIZATION.ASSIGNMENT.EFFECTIVE_FROM')}
        </Tooltip>
      ),
      dataIndex: 'effectiveFrom',
      key: 'effectiveFrom',
      render: (value: string) => (value ? moment(value).format('DD/MM/YYYY') : '-'),
    },
    {
      title: t('GLOBAL.ACTIONS'),
      key: 'actions',
      render: (_: any, record: IAnnualizationAssignment) => {
        const status = (record.status || '').toLowerCase();
        return (
          <Space size="middle">
            <Tooltip title={t('ANNUALIZATION.ASSIGNMENT.EDIT_BALANCE')}>
              <EditOutlined
                style={{ color: '#1890ff', fontSize: 16, cursor: 'pointer' }}
                onClick={() => onOpenEditBalance(record)}
              />
            </Tooltip>
            {status !== 'closed' && (
              <Popconfirm
                title={t('ANNUALIZATION.ASSIGNMENT.CONFIRM_CLOSE')}
                onConfirm={() => onUpdateStatus(record.id, 'closed')}
                okText={t('GLOBAL.YES')}
                cancelText={t('GLOBAL.NO')}
              >
                <Tooltip title={t('ANNUALIZATION.STATUS.CLOSED')}>
                  <StopOutlined style={{ color: '#ff4d4f', fontSize: 16, cursor: 'pointer' }} />
                </Tooltip>
              </Popconfirm>
            )}
            {status !== 'suspended' && (
              <Popconfirm
                title={t('ANNUALIZATION.ASSIGNMENT.CONFIRM_SUSPEND')}
                onConfirm={() => onUpdateStatus(record.id, 'suspended')}
                okText={t('GLOBAL.YES')}
                cancelText={t('GLOBAL.NO')}
              >
                <Tooltip title={t('ANNUALIZATION.STATUS.SUSPENDED')}>
                  <PauseCircleOutlined style={{ color: '#faad14', fontSize: 16, cursor: 'pointer' }} />
                </Tooltip>
              </Popconfirm>
            )}
            {status !== 'active' && (
              <Popconfirm
                title={t('ANNUALIZATION.ASSIGNMENT.CONFIRM_REACTIVATE')}
                onConfirm={() => onUpdateStatus(record.id, 'active')}
                okText={t('GLOBAL.YES')}
                cancelText={t('GLOBAL.NO')}
              >
                <Tooltip title={t('ANNUALIZATION.STATUS.ACTIVE')}>
                  <PlayCircleOutlined style={{ color: '#52c41a', fontSize: 16, cursor: 'pointer' }} />
                </Tooltip>
              </Popconfirm>
            )}
            <Popconfirm
              title={t('ANNUALIZATION.ASSIGNMENT.CONFIRM_DELETE')}
              onConfirm={() => onRemoveAssignment(record.id)}
              okText={t('GLOBAL.YES')}
              cancelText={t('GLOBAL.NO')}
            >
              <Tooltip title={t('GLOBAL.DELETE')}>
                <DeleteOutlined style={{ color: '#ff4d4f', fontSize: 16, cursor: 'pointer' }} />
              </Tooltip>
            </Popconfirm>
          </Space>
        );
      },
    },
  ];

  return (
    <div className={className}>
      <div className="header">
        <div>
          <h2>{t('ANNUALIZATION.ASSIGNMENT.TITLE')}</h2>
          {config && <span className="config-name">{config.name}</span>}
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <Button onClick={() => history.goBack()}>{t('GLOBAL.BACK')}</Button>
          <Button type="primary" onClick={onOpenAddModal}>
            {t('ANNUALIZATION.ASSIGNMENT.ADD_EMPLOYEES')}
          </Button>
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
        <Input
          placeholder={t('GLOBAL.SEARCH')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          allowClear
          style={{ maxWidth: 300 }}
        />
        <Select
          placeholder={t('GLOBAL.STATUS')}
          value={statusFilter}
          onChange={(value) => setStatusFilter(value)}
          allowClear
          style={{ minWidth: 150 }}
        >
          <Select.Option value="active">{t('ANNUALIZATION.STATUS.ACTIVE')}</Select.Option>
          <Select.Option value="closed">{t('ANNUALIZATION.STATUS.CLOSED')}</Select.Option>
          <Select.Option value="suspended">{t('ANNUALIZATION.STATUS.SUSPENDED')}</Select.Option>
        </Select>
        <span style={{ color: 'rgba(0,0,0,0.45)', fontSize: 13 }}>
          {t('ANNUALIZATION.ASSIGNMENT.EMPLOYEE_COUNT', { count: assignments.length })}
        </span>
      </div>
      {selectedRowKeys.length > 0 && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '8px 16px',
            marginBottom: 16,
            background: '#fff1f0',
            borderRadius: 4,
          }}
        >
          <span>{t('ANNUALIZATION.CLOSURE.SELECTED', { count: selectedRowKeys.length })}</span>
          <Popconfirm
            title={t('ANNUALIZATION.ASSIGNMENT.CONFIRM_DELETE')}
            onConfirm={onBulkRemove}
            okText={t('GLOBAL.YES')}
            cancelText={t('GLOBAL.NO')}
          >
            <Button danger>{t('GLOBAL.DELETE')}</Button>
          </Popconfirm>
        </div>
      )}
      <Spin spinning={loading}>
        <Table
          dataSource={filteredAssignments}
          columns={columns}
          rowKey="id"
          pagination={false}
          locale={{ emptyText: t('GLOBAL.NO_DATA') }}
          rowSelection={{
            selectedRowKeys,
            onChange: (keys) => setSelectedRowKeys(keys as string[]),
          }}
        />
      </Spin>

      <Modal
        title={t('ANNUALIZATION.ASSIGNMENT.ADD_EMPLOYEES')}
        visible={addModalVisible}
        onOk={onAddEmployees}
        onCancel={() => setAddModalVisible(false)}
        confirmLoading={addingUsers}
        okText={`${t('GLOBAL.ADD')} (${selectedUserIds.length})`}
        cancelText={t('GLOBAL.CANCEL')}
        okButtonProps={{ disabled: selectedUserIds.length === 0 }}
        width={700}
      >
        <Spin spinning={loadingUsers}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <Input
              placeholder={t('GLOBAL.SEARCH')}
              value={modalSearch}
              onChange={(e) => setModalSearch(e.target.value)}
              allowClear
              style={{ flex: 1 }}
            />
            <Button
              size="small"
              onClick={() => {
                const filteredIds = filteredModalUsers.map((u) => u.recordId);
                const allSelected = filteredIds.every((id) => selectedUserIds.includes(id));
                if (allSelected) {
                  setSelectedUserIds(selectedUserIds.filter((id) => !filteredIds.includes(id)));
                } else {
                  setSelectedUserIds([...new Set([...selectedUserIds, ...filteredIds])]);
                }
              }}
            >
              {filteredModalUsers.length > 0 && filteredModalUsers.every((u) => selectedUserIds.includes(u.recordId))
                ? t('GLOBAL.DESELECT_ALL')
                : t('GLOBAL.SELECT_ALL')}
            </Button>
          </div>
          <Radio.Group
            value={modalActiveFilter}
            onChange={(e) => setModalActiveFilter(e.target.value)}
            size="small"
            style={{ marginBottom: 12 }}
          >
            <Radio.Button value="active">{t('GLOBAL.ACTIVE_USERS')}</Radio.Button>
            <Radio.Button value="inactive">{t('GLOBAL.INACTIVE_USERS')}</Radio.Button>
          </Radio.Group>
          {userCategories.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 12 }}>
              {userCategories.map((cat) => {
                const catUsers = availableUsers.filter((u) => u.userCategory === cat.name);
                if (catUsers.length === 0) return null;
                const catIds = catUsers.map((u) => u.recordId);
                const allCatSelected = catIds.every((id) => selectedUserIds.includes(id));
                return (
                  <Tag
                    key={cat.id}
                    color={allCatSelected ? 'blue' : 'default'}
                    style={{ cursor: 'pointer', marginRight: 0 }}
                    onClick={() => {
                      if (allCatSelected) {
                        setSelectedUserIds(selectedUserIds.filter((id) => !catIds.includes(id)));
                      } else {
                        setSelectedUserIds([...new Set([...selectedUserIds, ...catIds])]);
                      }
                    }}
                  >
                    <Checkbox checked={allCatSelected} style={{ marginRight: 4 }} />
                    {cat.name} ({catUsers.length})
                  </Tag>
                );
              })}
            </div>
          )}
          <Table
            dataSource={filteredModalUsers}
            rowKey="recordId"
            size="small"
            pagination={false}
            scroll={{ y: 300 }}
            onRow={(record: DepartmentUser) => ({
              style: record.active === false ? { backgroundColor: '#fff1f0' } : {},
            })}
            rowSelection={{
              type: 'checkbox',
              selectedRowKeys: selectedUserIds,
              onChange: (keys) => setSelectedUserIds(keys as string[]),
            }}
            columns={[
              {
                title: t('GLOBAL.NAME'),
                dataIndex: 'displayName',
                key: 'displayName',
                sorter: (a: DepartmentUser, b: DepartmentUser) => a.displayName.localeCompare(b.displayName),
              },
              {
                title: t('GLOBAL.CATEGORY'),
                dataIndex: 'userCategoryName',
                key: 'userCategoryName',
                render: (value: string) => value || '-',
              },
            ]}
            locale={{ emptyText: t('GLOBAL.NO_DATA') }}
          />
          <Form form={addForm} layout="vertical" style={{ marginTop: 16 }}>
            <Form.Item
              name="contractWeeklyHours"
              label={t('ANNUALIZATION.ASSIGNMENT.CONTRACT_HOURS')}
              initialValue={config?.weeklyLow || 35}
            >
              <InputNumber style={{ width: '100%' }} min={0} step={0.5} />
            </Form.Item>
            <Form.Item name="effectiveFrom" label={t('ANNUALIZATION.ASSIGNMENT.EFFECTIVE_FROM')}>
              <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
            </Form.Item>
            <Divider style={{ borderColor: '#E0E0E0', margin: '16px 0 12px' }} />
            <div style={{ marginBottom: 12 }}>
              <div style={{ fontWeight: 600 }}>{t('ANNUALIZATION.ASSIGNMENT.INITIAL_BALANCE_SECTION')}</div>
              <div style={{ color: '#757575', fontSize: 13 }}>{t('ANNUALIZATION.ASSIGNMENT.INITIAL_BALANCE_HELP')}</div>
            </div>
            <Form.Item
              name="initialBalanceHours"
              label={
                <span>
                  {t('ANNUALIZATION.ASSIGNMENT.INITIAL_BALANCE_LABEL')}{' '}
                  <Tooltip title={t('ANNUALIZATION.ASSIGNMENT.INITIAL_BALANCE_TOOLTIP')}>
                    <InfoCircleOutlined style={{ color: 'rgba(0,0,0,0.45)' }} />
                  </Tooltip>
                </span>
              }
              initialValue={0}
            >
              <InputNumber style={{ width: '100%' }} step={0.5} min={-999.99} max={999.99} placeholder="0.00" />
            </Form.Item>
            {watchedInitialBalance != null && watchedInitialBalance !== 0 && (
              <div style={{ marginTop: -8, marginBottom: 12 }}>
                {watchedInitialBalance > 0 ? (
                  <Tag color="green">
                    {t('ANNUALIZATION.ASSIGNMENT.INITIAL_BALANCE_POSITIVE', { hours: watchedInitialBalance })}
                  </Tag>
                ) : (
                  <Tag color="orange">
                    {t('ANNUALIZATION.ASSIGNMENT.INITIAL_BALANCE_NEGATIVE', { hours: Math.abs(watchedInitialBalance) })}
                  </Tag>
                )}
              </div>
            )}
            {watchedInitialBalance != null && watchedInitialBalance !== 0 && (
              <Form.Item name="initialBalanceReason" label={t('ANNUALIZATION.ASSIGNMENT.INITIAL_BALANCE_REASON')}>
                <Input maxLength={255} placeholder={t('ANNUALIZATION.ASSIGNMENT.INITIAL_BALANCE_REASON_PLACEHOLDER')} />
              </Form.Item>
            )}
          </Form>
        </Spin>
      </Modal>

      <Modal
        title={t('ANNUALIZATION.ASSIGNMENT.EDIT_BALANCE_TITLE')}
        visible={editBalanceModal.visible}
        onOk={onSaveBalance}
        onCancel={() => setEditBalanceModal({ visible: false, assignment: null })}
        confirmLoading={savingBalance}
        okText={t('GLOBAL.SAVE')}
        cancelText={t('GLOBAL.CANCEL')}
        width={480}
      >
        <Form form={editBalanceForm} layout="vertical">
          <Form.Item
            name="initialBalanceHours"
            label={
              <span>
                {t('ANNUALIZATION.ASSIGNMENT.INITIAL_BALANCE_LABEL')}{' '}
                <Tooltip title={t('ANNUALIZATION.ASSIGNMENT.INITIAL_BALANCE_TOOLTIP')}>
                  <InfoCircleOutlined style={{ color: 'rgba(0,0,0,0.45)' }} />
                </Tooltip>
              </span>
            }
          >
            <InputNumber style={{ width: '100%' }} step={0.5} min={-999.99} max={999.99} placeholder="0.00" />
          </Form.Item>
          <Form.Item name="initialBalanceReason" label={t('ANNUALIZATION.ASSIGNMENT.INITIAL_BALANCE_REASON')}>
            <Input maxLength={255} placeholder={t('ANNUALIZATION.ASSIGNMENT.INITIAL_BALANCE_REASON_PLACEHOLDER')} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default styled(AssignmentPage)`
  padding: 25px;

  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;

    h2 {
      margin: 0;
    }

    .config-name {
      color: rgba(0, 0, 0, 0.45);
    }
  }
`;

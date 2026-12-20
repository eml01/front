import ContainerView from '@/layouts/ContainerView';
import TableView from '@/layouts/TableView';
import AppContext from '@/pages/app/context';
import { Button, Form, Input, InputNumber, message, Select, Spin } from 'antd';
import { Store } from 'antd/es/form/interface';
import Axios from 'axios';
import React, { useContext, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

const { Option } = Select;
const { TextArea } = Input;

interface Props {
  className?: string;
}

const AppSuperAdminUsersBatchUsers: React.FC<Props> = ({ className }) => {
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);
  const { t } = useTranslation(undefined, { useSuspense: true });
  const [form] = Form.useForm();
  const [loadingAccounts, setLoadingAccounts] = useState<boolean>(false);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<string | null>(null);
  const [data, setData] = useState<IData | null>();
  const [loadingUsers, setLoadingUsers] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const refContainer = useRef<HTMLElement>(null);

  useEffect(() => {
    let mounted = true;
    const cancelTokenSource = Axios.CancelToken.source();
    setLoadingAccounts(true);
    setAccounts([]);
    Axios.get(`${process.env.REACT_APP_API_URL}/v3/admin/accounts`, {
      cancelToken: cancelTokenSource.token,
    })
      .then(({ data }) => {
        if (mounted) {
          setAccounts(data);
          setLoadingAccounts(false);
        }
      })
      .catch((error) => {
        if (Axios.isCancel(error)) {
          console.error(error);
        }
        if (mounted) {
          setLoadingAccounts(false);
        }
      });
    return () => {
      mounted = false;
      cancelTokenSource.cancel();
    };
  }, []);

  useEffect(() => {
    setData(null);

    if (!selectedDepartmentId) {
      return;
    }

    let mounted = true;
    const cancelTokenSource = Axios.CancelToken.source();
    setLoadingUsers(true);

    Axios.get(`${process.env.REACT_APP_API_URL}/v3/super-admin/users`, {
      cancelToken: cancelTokenSource.token,
      params: {
        departmentId: selectedDepartmentId,
      },
    })
      .then(({ data }) => {
        if (mounted) {
          form.setFieldsValue({
            users: data.users?.reduce(
              (a: any, b: any) => ({
                ...a,
                [b.id]: {
                  ...b,
                },
              }),
              {},
            ),
          });

          setData(data);
          setLoadingUsers(false);
        }
      })
      .catch((error) => {
        if (!Axios.isCancel(error)) {
          if (mounted) {
            setLoadingUsers(false);
            message.error(t('GLOBAL.AN_ERROR_OCCURRED'));
          }
        }
      });
    return () => {
      mounted = false;
      cancelTokenSource.cancel();
    };
  }, [selectedDepartmentId]);

  const onValuesChange = (changedValues: Store, values: Store) => {
    if (changedValues.hasOwnProperty('accountId')) {
      form.setFieldsValue({
        departmentId: null,
      });
    } else if (changedValues.hasOwnProperty('departmentId')) {
      setSelectedDepartmentId(changedValues.departmentId);
    }
  };

  const onFinish = (values: any) => {
    setIsSaving(true);
    Axios.patch(
      `${process.env.REACT_APP_API_URL}/v3/super-admin/users`,
      {
        ...values,
      },
      {
        params: {
          departmentId: activeDepartmentId,
        },
      },
    )
      .then(() => {
        message.success('Success');
        setIsSaving(false);
      })
      .catch((error) => {
        console.log(error);
        setIsSaving(false);
        message.error('An error occurred');
      });
  };

  return (
    <ContainerView>
      <TableView className={className}>
        <header>
          <h2>Batch users</h2>
        </header>
        <Form
          form={form}
          onFinish={onFinish}
          onValuesChange={onValuesChange}
          layout="vertical"
          style={{ paddingTop: 0 }}
        >
          <Form.Item style={{ marginBottom: 0 }}>
            <Form.Item
              name="accountId"
              label="Account"
              style={{ display: 'inline-block', width: 250, marginRight: '10px' }}
              rules={[{ required: true }]}
            >
              <Select
                size="large"
                clearIcon
                getPopupContainer={(trigger) => trigger}
                showSearch
                placeholder="Choisir un account"
                optionFilterProp="children"
                loading={loadingAccounts}
                filterOption={(input, option) => option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
              >
                {[...new Map(accounts?.map((item) => [item['accountId'], item])).values()]?.map((account) => {
                  const { accountId, accountName } = account;
                  return (
                    <Option key={`account_${accountId}`} value={`${accountId}`}>
                      {accountName}
                    </Option>
                  );
                })}
              </Select>
            </Form.Item>
            <Form.Item
              style={{ marginBottom: 0, display: 'inline-block' }}
              shouldUpdate={(prevValues, curValues) => prevValues.accountId !== curValues.accountId}
            >
              {() => {
                const accountId = form.getFieldValue('accountId');
                return (
                  <Form.Item
                    name="departmentId"
                    label="Département"
                    style={{ display: 'inline-block', width: 250 }}
                    rules={[{ required: true }]}
                  >
                    <Select
                      size="large"
                      clearIcon
                      getPopupContainer={(trigger) => trigger}
                      showSearch
                      placeholder="Choisir un département"
                      optionFilterProp="children"
                      loading={loadingAccounts}
                      filterOption={(input, option) => option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
                    >
                      {accounts
                        ?.filter((account) => account.accountId == accountId)
                        .map((account) => {
                          const { departmentId, departmentName } = account;
                          return (
                            <Option key={`department_${departmentId}`} value={`${departmentId}`}>
                              {departmentName}
                            </Option>
                          );
                        })}
                    </Select>
                  </Form.Item>
                );
              }}
            </Form.Item>
          </Form.Item>
          {activeDepartmentId && (
            <React.Fragment>
              {loadingUsers ? (
                <Spin spinning={true} />
              ) : (
                <React.Fragment>
                  <table className="table">
                    <thead className="ant-table-thead">
                      <tr className="ant-table-column-title">
                        <th>
                          <span className="ant-table-column-title">{t('GLOBAL.NAME')}</span>
                        </th>
                        <th>
                          <span className="ant-table-column-title">{t('GLOBAL.EMAIL')}</span>
                        </th>
                        <th>
                          <span className="ant-table-column-title">{t('GLOBAL.USER_CATEGORY')}</span>
                        </th>
                        <th>
                          <span className="ant-table-column-title">{t('GLOBAL.SECTIONS')}</span>
                        </th>
                        <th>
                          <span className="ant-table-column-title">{t('GLOBAL.SKILLS')}</span>
                        </th>
                        <th>
                          <span className="ant-table-column-title">H/Sem</span>
                        </th>
                        <th>
                          <span className="ant-table-column-title">Salaire de base</span>
                        </th>
                        <th>
                          <span className="ant-table-column-title">SS</span>
                        </th>
                        <th>
                          <span className="ant-table-column-title">N°SS</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="ant-table-tbody">
                      {data?.users?.map((user) => {
                        return (
                          <tr key={user.id} className="ant-table-row">
                            <td className="ant-table-cell">{user.displayName}</td>
                            <td className="ant-table-cell">{user.email}</td>
                            <td className="ant-table-cell">
                              <Form.Item name={['users', user.id, 'category']} noStyle>
                                <Select
                                  clearIcon
                                  allowClear
                                  getPopupContainer={(trigger) => trigger}
                                  showSearch
                                  optionFilterProp="children"
                                  loading={loadingUsers}
                                  filterOption={(input, option) =>
                                    option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0
                                  }
                                  style={{ minWidth: 120 }}
                                >
                                  {data?.categories?.map((category: any) => (
                                    <Option value={category.id!} key={`category_${category.id}`}>
                                      {category.name}
                                    </Option>
                                  ))}
                                </Select>
                              </Form.Item>
                            </td>
                            <td className="ant-table-cell">
                              <Form.Item name={['users', user.id, 'sections']} noStyle>
                                <Select
                                  mode="multiple"
                                  maxTagCount={1}
                                  maxTagTextLength={5}
                                  clearIcon
                                  getPopupContainer={(trigger) => trigger}
                                  showSearch
                                  optionFilterProp="children"
                                  loading={loadingUsers}
                                  filterOption={(input, option) =>
                                    option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0
                                  }
                                  style={{ minWidth: 150 }}
                                >
                                  {data?.sections?.map((section: any) => (
                                    <Option value={section.id!} key={`section_${section.id}`}>
                                      {section.name}
                                    </Option>
                                  ))}
                                </Select>
                              </Form.Item>
                            </td>
                            <td className="ant-table-cell">
                              <Form.Item name={['users', user.id, 'skills']} noStyle>
                                <Select
                                  mode="multiple"
                                  maxTagCount={1}
                                  maxTagTextLength={5}
                                  clearIcon
                                  getPopupContainer={(trigger) => trigger}
                                  showSearch
                                  optionFilterProp="children"
                                  loading={loadingUsers}
                                  style={{ minWidth: 150 }}
                                  filterOption={(input, option) =>
                                    option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0
                                  }
                                >
                                  {data?.skills?.map((skill: any) => (
                                    <Option value={skill.id!} key={`skill_${skill.id}`}>
                                      {skill.name}
                                    </Option>
                                  ))}
                                </Select>
                              </Form.Item>
                            </td>
                            <td className="ant-table-cell">
                              <Form.Item name={['users', user.id, 'weekHours']} noStyle>
                                <InputNumber
                                  type="number"
                                  min={0}
                                  step="any"
                                  parser={(value) => {
                                    return parseFloat(value?.replace(',', '.').replace(/[^\d\n,.]/, '') || '');
                                  }}
                                />
                              </Form.Item>
                            </td>
                            <td className="ant-table-cell">
                              <Form.Item name={['users', user.id, 'baseSalary']} noStyle>
                                <InputNumber
                                  type="number"
                                  min={0}
                                  step="any"
                                  parser={(value) => {
                                    return parseFloat(value?.replace(',', '.').replace(/[^\d\n,.]/, '') || '');
                                  }}
                                />
                              </Form.Item>
                            </td>
                            <td className="ant-table-cell">
                              {!!data?.hrPartners?.length && !user?.hasHrPartner && (
                                <Form.Item name={['users', user.id, 'hrPartner']} noStyle>
                                  <Select
                                    clearIcon
                                    allowClear
                                    getPopupContainer={(trigger) => trigger}
                                    showSearch
                                    optionFilterProp="children"
                                    loading={loadingUsers}
                                    filterOption={(input, option) =>
                                      option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0
                                    }
                                    style={{ minWidth: 120 }}
                                  >
                                    {data?.hrPartners?.map((hrPartner: any) => (
                                      <Option value={hrPartner.id!} key={`hrPartner_${hrPartner.id}`}>
                                        {hrPartner.name}
                                      </Option>
                                    ))}
                                  </Select>
                                </Form.Item>
                              )}
                            </td>
                            <td className="ant-table-cell">
                              <Form.Item name={['users', user.id, 'hrPartnerContract']} noStyle>
                                <Input />
                              </Form.Item>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  <Button loading={isSaving} size="large" type="primary" style={{ marginTop: 10 }} htmlType="submit">
                    {t('GLOBAL.VALIDATE')}
                  </Button>
                </React.Fragment>
              )}
            </React.Fragment>
          )}
        </Form>
      </TableView>
    </ContainerView>
  );
};

export default styled(AppSuperAdminUsersBatchUsers)`
  position: relative;

  form  {
    padding: 20px;
    position: relative;
  }

  .table {
    table-layout: auto;
    width: 100%;
    td {
      &:nth-child(2)  {
        width: 200px;
      }
    }
  }
`;

interface IData {
  hrPartners: IField[];
  categories: IField[];
  skills: IField[];
  sections: IField[];
  users: User[];
}

interface User {
  id: string;
  displayName: string;
  email: string;
  category: string;
  skills: string[];
  weekHours: number;
  baseSalary: number;
  leaveExtraLegal: number;
  leaveLegal: number;
  leaveCompensatory: number;
  hasHrPartner: boolean;
}

interface IField {
  id: string;
  name: string;
}

import ContainerView from '@/layouts/ContainerView';
import TableView from '@/layouts/TableView';
import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { IField } from '@/types/field.model';
import { Button, Form, Input, List, message, Modal, Select, Spin } from 'antd';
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

const AppSuperAdminUsersImportPage: React.FC<Props> = ({ className }) => {
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);
  const { t } = useTranslation();
  const [form] = Form.useForm();
  const [loadingAccounts, setLoadingAccounts] = useState<boolean>(false);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<string | null>(null);
  const [userFields, setUserFields] = useState<IField[]>([]);
  const [loadingUserFields, setLoadingUserFields] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [showErrorModal, setShowErrorModal] = useState<boolean>(false);
  const [errors, setErrors] = useState<string[]>([]);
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
    if (!selectedDepartmentId) {
      return;
    }
    let mounted = true;
    const cancelTokenSource = Axios.CancelToken.source();
    setLoadingUserFields(true);
    setUserFields([]);
    Axios.get(`${process.env.REACT_APP_API_URL}/v3/super-admin/user-fields`, {
      cancelToken: cancelTokenSource.token,
      params: {
        departmentId: selectedDepartmentId,
      },
    })
      .then(({ data }) => {
        if (mounted) {
          setUserFields(data?.filter((x: IField) => x.display == true && x.resourceType !== '200'));
          setLoadingUserFields(false);
        }
      })
      .catch((error) => {
        if (Axios.isCancel(error)) {
          console.error(error);
        }
        if (mounted) {
          setLoadingUserFields(false);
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
    Axios.post(`${process.env.REACT_APP_API_URL}/v3/super-admin/import-users`, {
      ...values,
    })
      .then(({ data }) => {
        if (data.errors && data.errors.length > 0) {
          setShowErrorModal(true);
          setErrors(data.errors);
        }
        message.success(data.inserted);
        setIsSaving(false);
        form.resetFields();
      })
      .catch((error) => {
        setIsSaving(false);
        message.error(error);
      });
  };

  const onErrorsOk = () => {
    setShowErrorModal(false);
    setErrors([]);
  };

  const onErrorsCancel = () => {
    setShowErrorModal(false);
    setErrors([]);
  };

  return (
    <ContainerView>
      <Modal
        forceRender={true}
        maskClosable={false}
        destroyOnClose={true}
        visible={showErrorModal}
        className={'modal-danger'}
        title={t('SUPER_ADMIN.ERROR_IMPORTING')}
        onOk={onErrorsOk}
        onCancel={onErrorsCancel}
        footer={[
          <Button key="back" onClick={onErrorsCancel}>
            {t('GLOBAL.OK')}
          </Button>,
        ]}
      >
        <List
          dataSource={errors}
          renderItem={(item) => (
            <List.Item>
              <p>{item}</p>
            </List.Item>
          )}
        />
      </Modal>
      <TableView className={className}>
        <header>
          <h2>Importer des utilisateurs</h2>
        </header>
        <Form form={form} onFinish={onFinish} onValuesChange={onValuesChange} layout="vertical" size="large">
          <Form.Item style={{ marginBottom: 0 }}>
            <Form.Item
              name="accountId"
              label="Account"
              style={{ display: 'inline-block', width: 250, marginRight: '10px' }}
              rules={[{ required: true }]}
            >
              <Select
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
          <Form.Item name="data" label="Copier/Coller depuis XLS">
            <TextArea />
          </Form.Item>
          <Form.Item
            style={{ marginBottom: 0, display: 'inline-block', position: 'relative', maxWidth: '100%' }}
            shouldUpdate={(prevValues, curValues) => prevValues.data !== curValues.data}
          >
            {() => {
              const departmentId = form.getFieldValue('departmentId');
              const firstLine = (form.getFieldValue('data') || '').split('\n')?.[0] || '';
              const values = firstLine.split('\t');

              if (departmentId) {
                return (
                  <Spin spinning={loadingUserFields}>
                    <div ref={refContainer as any} className="table-container">
                      <table>
                        <thead>
                          <tr>
                            {userFields?.map((userField) => (
                              <th key={`th_${userField.id}`}>{userField.name}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            {userFields.map((userField) => (
                              <td key={`td_${userField.id}`}>
                                <Form.Item
                                  name={['userFields', `${userField.id}`]}
                                  rules={[{ required: userField.mandatory, message: undefined }]}
                                >
                                  <Select
                                    getPopupContainer={(trigger) => refContainer.current as any}
                                    placeholder="Choisir un champ"
                                  >
                                    <Option value="">Aucun</Option>
                                    {values.map((value: string, i: string) => {
                                      return (
                                        <Option key={`value_${value}_${i}`} value={`${value}`}>
                                          {value}
                                        </Option>
                                      );
                                    })}
                                  </Select>
                                </Form.Item>
                              </td>
                            ))}
                          </tr>
                        </tbody>
                      </table>
                    </div>
                    <Form.Item>
                      <Button loading={isSaving} type="primary" htmlType="submit" style={{ marginRight: '10px' }}>
                        Importer
                      </Button>
                    </Form.Item>
                  </Spin>
                );
              }
            }}
          </Form.Item>
        </Form>
      </TableView>
    </ContainerView>
  );
};

export default styled(AppSuperAdminUsersImportPage)`
  position: relative;
  form {
    padding: 20px;
    position: relative;
  }
  .table-container {
    overflow: auto;
    width: 100%;
    table {
      margin-bottom: 10px;
      th,
      td {
        padding: 5px 10px;
        min-width: 200px;
        border: 1px solid ${colors.grey};
        .ant-form-item-explain.ant-form-item-explain-error {
          display: none;
        }
      }
      .ant-row.ant-form-item {
        margin-bottom: 0;
      }
    }
  }
`;

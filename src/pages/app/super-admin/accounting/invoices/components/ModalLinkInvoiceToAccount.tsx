import AppContext from '@/pages/app/context';
import { IAccount } from '@/types/account.model';
import { handleError } from '@/utils';
import { Form, message, Modal, Select } from 'antd';
import { useForm } from 'antd/es/form/Form';
import axios from 'axios';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

interface Props {
  className?: string;
  invoiceToLinkToAccount: string;
  setInvoiceToLinkToAccount: (value: React.SetStateAction<string>) => void;
  onSuccess: () => void;
}

const ModalLinkInvoiceToAccount: React.FC<Props> = ({
  className,
  invoiceToLinkToAccount,
  setInvoiceToLinkToAccount,
  onSuccess,
}) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
    dispatch,
  } = useContext(AppContext);
  const [form] = useForm();
  const [accounts, setAccounts] = useState<IAccount[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingAccounts, setLoadingAccounts] = useState(false);

  useEffect(() => {
    getAccounts();
  }, []);

  const getAccounts = () => {
    setLoadingAccounts(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/admin/accounts`)
      .then(({ data }) => {
        const uniqueAccounts = data.reduce((acc: IAccount[], current: IAccount) => {
          const x = acc.find((item) => item.accountId === current.accountId);
          if (!x) {
            acc.push(current);
          }
          return acc;
        }, []);

        setAccounts(uniqueAccounts.sort((a: IAccount, b: IAccount) => Number(a.accountId) - Number(b.accountId)));
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoadingAccounts(false);
      });
  };

  const onCancel = () => {
    setInvoiceToLinkToAccount('');
  };

  const onSave = (values: any) => {
    setLoading(true);
    Modal.confirm({
      title: 'Attention',
      closable: true,
      content: `Are you sure you want to link invoice #${invoiceToLinkToAccount} to account ${values.account_id}`,
      onOk: () => {
        onFinish(values);
      },
    });
  };

  const onFinish = (values: any) => {
    setLoading(true);
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/invoices/external/${invoiceToLinkToAccount}/link-account`,
        {
          ...values,
        },
        {
          params: {
            departmentId: activeDepartmentId,
          },
        },
      )
      .then(({ data }) => {
        message.success(`External invoice ${invoiceToLinkToAccount} has been linked to account ${values.account_id}`);
        setInvoiceToLinkToAccount('');
        onSuccess();
        form.resetFields();
      })
      .catch((err) => {
        handleError(err);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  return (
    <Modal
      className={className}
      title={`Link external invoice ${invoiceToLinkToAccount} to a Shyfter account`}
      onCancel={onCancel}
      maskClosable
      visible={invoiceToLinkToAccount !== ''}
      onOk={() => form.submit()}
      confirmLoading={loading}
      okText="Link external invoice"
      cancelButtonProps={{ danger: true }}
    >
      <Form form={form} layout="vertical" onFinish={onSave}>
        <Form.Item name="linked_account_id" label="Account" rules={[{ required: true }]}>
          <Select
            allowClear={true}
            showSearch
            optionFilterProp="children"
            placeholder="Account"
            filterOption={(input, option) => option!.title.toLowerCase().indexOf(input.toLowerCase()) >= 0}
            size="large"
            loading={loadingAccounts}
            disabled={loadingAccounts}
          >
            {accounts.map((account) => (
              <Select.Option key={account.accountId} value={account.accountId} title={account.accountName}>
                {account.accountId} - {account.accountName}
              </Select.Option>
            ))}
          </Select>
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default styled(ModalLinkInvoiceToAccount)``;

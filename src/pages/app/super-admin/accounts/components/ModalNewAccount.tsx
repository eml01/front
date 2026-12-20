import React, { useEffect } from 'react';
import styled from 'styled-components';
import { Modal, Form, Select, Button } from 'antd';
import { IAccount } from '@/types/account.model';
import colors from '@/styles/colors';
import { useHistory } from 'react-router-dom';

interface Props {
  className?: string;
  accounts: IAccount[];
  visible: boolean;
  onClose: () => void;
}

const { Option } = Select;

const ModalNewAccount: React.FC<Props> = ({ visible, accounts, onClose }) => {
  const [form] = Form.useForm();
  const history = useHistory();

  useEffect(() => {
    form.resetFields();
  }, [visible]);

  const onFinish = (values: any) => {
    history.push(`${values.accountId}/new`);
    onClose();
  };

  return (
    <Modal
      forceRender={true}
      maskClosable={false}
      destroyOnClose={true}
      visible={visible}
      onOk={() => form.submit()}
      onCancel={() => onClose()}
      title="Création d'un nouveau département"
      footer={[
        <Button key="back" onClick={onClose}>
          Annuler
        </Button>,
        <Button key="submit" type="primary" onClick={() => form.submit()}>
          Créer
        </Button>,
      ]}
    >
      <Form layout="vertical" form={form} onFinish={onFinish} size="large">
        <Form.Item name="accountId" label="Compte" rules={[{ required: true, message: '' }]}>
          <Select
            clearIcon
            getPopupContainer={(trigger) => trigger}
            showSearch
            placeholder="Choisir un compte existant ou en créer un nouveau"
            optionFilterProp="children"
            filterOption={(input, option) => option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
          >
            <Option value="new" style={{ color: colors.red }}>
              Nouveau compte
            </Option>
            {accounts
              .filter((account, index, self) => index === self.findIndex((x) => x.accountId === account.accountId))
              .map((account) => {
                const { accountId, accountName } = account;
                return (
                  <Option key={`account_${accountId}`} value={`${accountId}`}>
                    {accountName}
                  </Option>
                );
              })}
          </Select>
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default styled(ModalNewAccount)``;

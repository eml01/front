import AppContext from '@/pages/app/context';
import { IAccountingInvoice } from '@/types/super-admin/accounting/index.model';
import { handleError } from '@/utils';
import { DatePicker, Form, InputNumber, Modal, Select } from 'antd';
import { useForm } from 'antd/es/form/Form';
import axios from 'axios';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

interface Props {
  className?: string;
  invoiceDetails?: IAccountingInvoice;
  modalRegisterPaymentVisible: boolean;
  setModalRegisterPaymentVisible: React.Dispatch<React.SetStateAction<boolean>>;
  getInvoiceDetails: () => void;
}

const ModalRegisterPayment: React.FC<Props> = ({
  className,
  invoiceDetails,
  modalRegisterPaymentVisible,
  setModalRegisterPaymentVisible,
  getInvoiceDetails,
}) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId, activeDepartment },
    dispatch,
  } = useContext(AppContext);
  const [form] = useForm();
  const params = new URLSearchParams(window.location.search);
  const external = params.get('external');

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!invoiceDetails) return;
    form.setFieldsValue({
      date: moment(),
      payment_method: invoiceDetails.payment_type,
      amount: (Math.ceil(invoiceDetails.total) / 100).toFixed(2),
    });
  }, [invoiceDetails]);

  const onCancel = () => {
    setModalRegisterPaymentVisible(false);
  };

  const onSave = (values: any) => {
    Modal.confirm({
      title: 'Attention',
      closable: true,
      content: `Are you sure you want to register this payment for invoice #${invoiceDetails?.invoice_id}?`,
      onOk: () => {
        onFinish(values);
      },
    });
  };

  const onFinish = (values: any) => {
    setLoading(true);
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/invoices${external ? '/external' : ''}/${
          invoiceDetails?.id
        }/register-payment`,
        {
          ...values,
          date: moment(values.date).format('YYYY-MM-DD HH:mm:ss'),
        },
        {
          params: {
            departmentId: activeDepartmentId,
          },
        },
      )
      .then(({ data }) => {
        getInvoiceDetails();
        setModalRegisterPaymentVisible(false);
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
      title={`Register payment for invoice ${invoiceDetails?.invoice_id}`}
      onCancel={onCancel}
      maskClosable
      visible={modalRegisterPaymentVisible}
      onOk={() => form.submit()}
      confirmLoading={loading}
      okText="Register payment"
      cancelButtonProps={{ danger: true }}
    >
      <Form form={form} layout="vertical" onFinish={onSave}>
        <Form.Item name="date" label="Payment date" rules={[{ required: true }]}>
          <DatePicker style={{ width: '100%' }} size="large" format="L" />
        </Form.Item>
        <Form.Item name="payment_method" label="Payment method" rules={[{ required: true }]}>
          <Select
            allowClear={true}
            showSearch
            optionFilterProp="children"
            placeholder="Payment method"
            filterOption={(input, option) => option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
            dropdownMatchSelectWidth={false}
            size="large"
          >
            <Select.Option key="card" value="card">
              CARD
            </Select.Option>
            <Select.Option key="sepa_debit" value="sepa_debit">
              SEPA
            </Select.Option>
            <Select.Option key="bank" value="bank">
              BANK
            </Select.Option>
            <Select.Option key="credit_note" value="credit_note">
              FROM CREDIT NOTE
            </Select.Option>
          </Select>
        </Form.Item>
        <Form.Item name="amount" label="Amount" rules={[{ required: true }]}>
          <InputNumber
            placeholder="Payment amount"
            type="number"
            min={0}
            style={{ width: '100%' }}
            step="0.01"
            size="large"
            parser={(value) => {
              return parseFloat(value?.replace(',', '.').replace(/[^\d\n,.]/, '') || '');
            }}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default styled(ModalRegisterPayment)``;

import AppContext from '@/pages/app/context';
import { IAccountingInvoice } from '@/types/super-admin/accounting/index.model';
import { handleError } from '@/utils';
import { DatePicker, Form, Input, Modal, Select } from 'antd';
import { useForm } from 'antd/es/form/Form';
import axios from 'axios';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

interface Props {
  className?: string;
  invoiceDetails?: IAccountingInvoice;
  modalUpdateStatusVisible: boolean;
  status: string;
  setModalUpdateStatusVisible: React.Dispatch<React.SetStateAction<boolean>>;
  setStatus: React.Dispatch<React.SetStateAction<string>>;
  getInvoiceDetails: () => void;
}

const ModalUpdateStatus: React.FC<Props> = ({
  className,
  invoiceDetails,
  modalUpdateStatusVisible,
  status,
  setModalUpdateStatusVisible,
  setStatus,
  getInvoiceDetails,
}) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
    dispatch,
  } = useContext(AppContext);
  const [form] = useForm();

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!invoiceDetails) return;
    form.setFieldsValue({
      date: moment(),
      payment_method: invoiceDetails.payment_type,
      amount: invoiceDetails.total / 100,
    });
  }, [invoiceDetails]);

  const onCancel = () => {
    setModalUpdateStatusVisible(false);
    setStatus(invoiceDetails ? invoiceDetails.status : '');
  };

  const onSave = (values: any) => {
    Modal.confirm({
      title: 'Attention',
      closable: true,
      content: `Are you sure you want to change the status from ${invoiceDetails?.status} to ${status}`,
      onOk: () => {
        onFinish(values);
      },
    });
  };

  const onFinish = (values: any) => {
    if (!invoiceDetails) return;
    setLoading(true);
    if (status == 'unpaid' || status == 'void' || status == 'dispute' || status == 'payment_due') {
      axios
        .patch(
          `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/invoices${
            invoiceDetails.customer_id ? '' : '/external'
          }/${invoiceDetails?.id}/status`,
          {
            status,
            ...values,
          },
          {
            params: {
              departmentId: activeDepartmentId,
            },
          },
        )
        .then(({ data }) => {
          getInvoiceDetails();
          setModalUpdateStatusVisible(false);
        })
        .catch((err) => {
          handleError(err);
        })
        .finally(() => {
          setLoading(false);
        });
    } else {
      axios
        .post(
          `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/invoices${
            invoiceDetails.customer_id ? '' : '/external'
          }/${invoiceDetails?.id}/register-payment`,
          {
            ...values,
            date: moment(values.date).format('YYYY-MM-DD HH:mm:ss'),
            amount: invoiceDetails.total / 100,
          },
          {
            params: {
              departmentId: activeDepartmentId,
            },
          },
        )
        .then(({ data }) => {
          getInvoiceDetails();
          setModalUpdateStatusVisible(false);
        })
        .catch((err) => {
          handleError(err);
        })
        .finally(() => {
          setLoading(false);
        });
    }
  };

  return (
    <Modal
      className={className}
      title={`Update status for invoice #${invoiceDetails?.invoice_id} to ${status}`}
      onCancel={onCancel}
      maskClosable
      visible={modalUpdateStatusVisible}
      onOk={() => form.submit()}
      confirmLoading={loading}
      okText="Update status"
      cancelButtonProps={{ danger: true }}
    >
      <Form form={form} layout="vertical" onFinish={onSave}>
        {status == 'unpaid' || status == 'void' || status == 'dispute' || status == 'payment_due' ? (
          <Form.Item name="comment" label="Comment">
            <Input.TextArea rows={5} />
          </Form.Item>
        ) : (
          <>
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
          </>
        )}
      </Form>
    </Modal>
  );
};

export default styled(ModalUpdateStatus)``;

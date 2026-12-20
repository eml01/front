import AppContext from '@/pages/app/context';
import { IAccountingInvoice } from '@/types/super-admin/accounting/index.model';
import { handleError } from '@/utils';
import { Checkbox, DatePicker, Form, Input, Modal, Select } from 'antd';
import { useForm } from 'antd/es/form/Form';
import axios from 'axios';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCountries } from '@/hooks/use-countries';
import styled from 'styled-components';

interface Props {
  className?: string;
  invoiceDetails?: IAccountingInvoice;
  modalUpdateCompanyDetailsVisible: boolean;
  setModalUpdateCompanyDetailsVisible: React.Dispatch<React.SetStateAction<boolean>>;
  getInvoiceDetails: () => void;
}

const ModalUpdateCompanyDetails: React.FC<Props> = ({
  className,
  invoiceDetails,
  modalUpdateCompanyDetailsVisible,
  setModalUpdateCompanyDetailsVisible,
  getInvoiceDetails,
}) => {
  const { i18n, t } = useTranslation();
  const {
    state: { activeDepartmentId, activeDepartment },
    dispatch,
  } = useContext(AppContext);
  const [form] = useForm();
  const params = new URLSearchParams(window.location.search);

  const [apply21, setApply21] = useState<boolean>(false);
  const [na, setNa] = useState<boolean>(false);
  const { countries } = useCountries();

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!invoiceDetails) return;
    form.setFieldsValue({
      ...invoiceDetails,
      date: moment(invoiceDetails.date),
      due_date: moment(invoiceDetails.due_date),
    });
    if (invoiceDetails.apply_21) {
      setApply21(true);
    }
    if (invoiceDetails.na) {
      setNa(true);
    }
  }, [invoiceDetails]);

  const onCancel = () => {
    setModalUpdateCompanyDetailsVisible(false);
  };

  const onSave = (values: any) => {
    Modal.confirm({
      title: 'Attention',
      closable: true,
      content: `Are you sure you want to update company details for invoice #${invoiceDetails?.invoice_id}?`,
      onOk: () => {
        onFinish(values);
      },
    });
  };

  const onFinish = (values: any) => {
    setLoading(true);
    axios
      .patch(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/invoices/external/${invoiceDetails?.id}/company`,
        {
          ...values,
          date: moment(values.date).format('YYYY-MM-DD HH:mm:ss'),
          due_date: moment(values.due_date).format('YYYY-MM-DD HH:mm:ss'),
        },
        {
          params: {
            departmentId: activeDepartmentId,
          },
        },
      )
      .then(({ data }) => {
        getInvoiceDetails();
        setModalUpdateCompanyDetailsVisible(false);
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
      title={`Update company details for invoice #${invoiceDetails?.invoice_id}`}
      onCancel={onCancel}
      maskClosable
      visible={modalUpdateCompanyDetailsVisible}
      onOk={() => form.submit()}
      confirmLoading={loading}
      okText="Update company details"
      cancelButtonProps={{ danger: true }}
      width={750}
    >
      <Form form={form} layout="vertical" onFinish={onSave}>
        <div className="one-line">
          <Form.Item name="email" className="flex-1" label="Email" rules={[{ required: true }]}>
            <Input placeholder="email" size="large" />
          </Form.Item>
          <Form.Item name="company" className="flex-1" label="Company" rules={[{ required: true }]}>
            <Input size="large" placeholder="Company" />
          </Form.Item>
        </div>
        <Form.Item name="country" className="flex-1" label="Country" rules={[{ required: true }]}>
          <Select
            showSearch
            filterOption={(input, option) => {
              const label = option!.label! as string;
              return label.toLowerCase().indexOf(input.toLowerCase()) >= 0;
            }}
            size="large"
            placeholder="Country"
          >
            {countries?.map((country) => {
              return (
                <Select.Option value={country.code} key={country.code} label={country.label}>
                  <div className="demo-option-label-item">
                    <span role="img" aria-label={country.label}>
                      {country.emoji}{' '}
                    </span>
                    {country.label}
                  </div>
                </Select.Option>
              );
            })}
          </Select>
        </Form.Item>
        <div className="one-line">
          <Form.Item name="vat" className="flex-1" label="VAT (without country)" rules={[{ required: !na }]}>
            <Input size="large" placeholder="VAT" />
          </Form.Item>
          <div>
            <Form.Item name="apply_21" valuePropName="checked" className="m-0">
              <Checkbox checked={apply21} onChange={(e) => setApply21(e.target.checked)}>
                21%
              </Checkbox>
            </Form.Item>
            <Form.Item name="na" valuePropName="checked" className="m-0">
              <Checkbox
                checked={na}
                onChange={(e) => {
                  setNa(e.target.checked);
                  form.setFieldsValue({ apply_21: e.target.checked, vat: '' });
                  setApply21(e.target.checked);
                }}
              >
                NA
              </Checkbox>
            </Form.Item>
          </div>
        </div>
        <div className="one-line">
          <Form.Item name="last_name" className="flex-1" label="Last name" rules={[{ required: true }]}>
            <Input size="large" placeholder="Last name" />
          </Form.Item>
          <Form.Item name="first_name" className="flex-1" label="First name" rules={[{ required: true }]}>
            <Input size="large" placeholder="Last name" />
          </Form.Item>
        </div>
        <Form.Item name="language" className="flex-1" label="Language" rules={[{ required: true }]}>
          <Select
            allowClear={true}
            showSearch
            optionFilterProp="children"
            placeholder="Language"
            filterOption={(input, option) => option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
            dropdownMatchSelectWidth={false}
            size="large"
          >
            <Select.Option key="fr" value="fr">
              French
            </Select.Option>
            <Select.Option key="nl" value="nl">
              Dutch
            </Select.Option>
            <Select.Option key="en" value="en">
              English
            </Select.Option>
            <Select.Option key="es" value="es">
              Spanish
            </Select.Option>
          </Select>
        </Form.Item>
        <Form.Item name="address" label="Address" className="flex-1" rules={[{ required: true }]}>
          <Input size="large" placeholder="Address" />
        </Form.Item>
        <div className="one-line">
          <Form.Item name="zip" className="flex-1" label="Zip" rules={[{ required: true }]}>
            <Input size="large" placeholder="Zip" />
          </Form.Item>
          <Form.Item name="city" className="flex-1" label="City" rules={[{ required: true }]}>
            <Input size="large" placeholder="City" />
          </Form.Item>
        </div>
        <div className="one-line">
          <Form.Item name="date" label="Date" style={{ flex: 1 }} rules={[{ required: true }]}>
            <DatePicker size="large" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="due_date" label="Due date" style={{ flex: 1 }} rules={[{ required: true }]}>
            <DatePicker size="large" style={{ width: '100%' }} />
          </Form.Item>
        </div>
      </Form>
    </Modal>
  );
};

export default styled(ModalUpdateCompanyDetails)`
  .one-line {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .m-0 {
    margin: 0 !important;
  }
`;

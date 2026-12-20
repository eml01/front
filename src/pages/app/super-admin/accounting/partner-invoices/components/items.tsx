import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { IAccountingInvoice, IAccountingInvoiceItem } from '@/types/super-admin/accounting/index.model';
import { formatPrice, handleError } from '@/utils';
import { MenuOutlined } from '@ant-design/icons';
import { Button, Form, Input, InputNumber, List, message, Popconfirm } from 'antd';
import axios from 'axios';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import { arrayMove, SortableContainer, SortableElement, SortableHandle } from 'react-sortable-hoc';
import styled from 'styled-components';
import Actions from './actions';

const DragHandle = SortableHandle(() => <MenuOutlined style={{ cursor: 'pointer', paddingRight: 10 }} />);

const SortableItem = SortableElement(({ item, onRemove }: any) => (
  <List.Item
    actions={[
      <Popconfirm
        title="Are you sure you want to delete this row?"
        okText="Yes"
        cancelText="No"
        onConfirm={() => onRemove(item.id)}
      >
        <Button danger size="large">
          Remove
        </Button>
      </Popconfirm>,
    ]}
  >
    <DragHandle />
    <Form.Item
      name={[`items.${item.id}.description`]}
      rules={[{ required: true, message: 'Description is required' }]}
      style={{ flex: 1, margin: 0 }}
    >
      <Input placeholder="Description" size="large" />
    </Form.Item>
    <Form.Item
      name={[`items.${item.id}.sub_total`]}
      rules={[{ required: true, message: 'Price is required' }]}
      style={{ width: 150, marginLeft: 10, marginBottom: 0 }}
    >
      <InputNumber min={0} placeholder="Price" style={{ width: '100%' }} size="large" />
    </Form.Item>
  </List.Item>
));

const SortableList = SortableContainer(({ items, onRemove }: any) => (
  <List>
    <h3>Invoice elements</h3>
    {items.map((item: IAccountingInvoiceItem, index: number) => (
      <SortableItem key={item.id} index={index} item={item} onRemove={onRemove} />
    ))}
  </List>
));

interface Props {
  className?: string;
  invoiceDetails?: IAccountingInvoice;
  setInvoiceDetails?: React.Dispatch<React.SetStateAction<IAccountingInvoice | undefined>>;
  items: IAccountingInvoiceItem[];
  setItems: React.Dispatch<React.SetStateAction<IAccountingInvoiceItem[]>>;
  getInvoiceDetails?: () => void;
}

const PartnerInvoiceItems: React.FC<Props> = ({
  className,
  invoiceDetails,
  setInvoiceDetails,
  items,
  setItems,
  getInvoiceDetails,
}) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartment },
  } = useContext(AppContext);
  const [form] = Form.useForm();
  const history = useHistory();

  const [loadingSave, setLoadingSave] = useState<boolean>(false);
  const [formHasChanged, setFormHasChanged] = useState<boolean>(false);

  useEffect(() => {
    if (!invoiceDetails) return;
    form.setFieldsValue({ ...invoiceDetails });
  }, [invoiceDetails]);

  useEffect(() => {
    if (!invoiceDetails) return;
    form.setFieldsValue({
      invoice_note: invoiceDetails ? invoiceDetails.invoice_note : '',
    });
    setItems(invoiceDetails.items);
  }, [invoiceDetails]);

  useEffect(() => {
    form.setFieldsValue(createInitialValues(items));
  }, [items, form]);

  const createInitialValues = (items: IAccountingInvoiceItem[]) => {
    const initialValues: any = {};
    items.forEach((item) => {
      initialValues[`items.${item.id}.description`] = item.description;
      initialValues[`items.${item.id}.sub_total`] = item.sub_total;
    });
    return initialValues;
  };

  const updateItemsStateFromForm = (values: any) => {
    const updatedItems = items.map((item) => ({
      ...item,
      description: values[`items.${item.id}.description`],
      sub_total: values[`items.${item.id}.sub_total`],
    }));
    setItems(updatedItems);
  };

  const onValuesChange = (changedValues: any, allValues: any) => {
    updateItemsStateFromForm(allValues);
    setFormHasChanged(true);
  };

  const onSortEnd = ({ oldIndex, newIndex }: any) => {
    const newItems = arrayMove(items, oldIndex, newIndex);
    setItems(newItems);
    form.setFieldsValue(createInitialValues(newItems));
    setFormHasChanged(true);
  };

  const onRemove = (id: string) => {
    const newItems = items.filter((item) => item.id !== id);
    setItems(newItems);
    form.setFieldsValue(createInitialValues(newItems));
    setFormHasChanged(true);
  };

  const onAdd = () => {
    const newItem: IAccountingInvoiceItem = {
      id: `${Date.now()}`,
      description: '',
      sub_total: 0,
    };
    const newItems = [...items, newItem];
    setItems(newItems);
    form.setFieldsValue(createInitialValues(newItems));
    setFormHasChanged(true);
  };

  const onSave = (values: any) => {
    onFinish(values);
  };

  const onFinish = (values: any) => {
    if (!invoiceDetails) return;
    setLoadingSave(true);
    const formattedItems = items.map((item) => ({
      ...item,
      description: values[`items.${item.id}.description`],
      sub_total: values[`items.${item.id}.sub_total`],
    }));

    axios
      .patch(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/partner-invoices/${invoiceDetails.id}`,
        {
          items: formattedItems,
          invoice_note: values.invoice_note == '' ? null : values.invoice_note,
        },
        {
          params: {
            departmentId: activeDepartment?.id,
          },
        },
      )
      .then(({ data }) => {
        window.open(`${data.path}`, '_blank');
        message.success('Partner invoice updated successfully');
        axios
          .get(
            `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/partner-invoices/${invoiceDetails.id}`,
            {
              params: {
                departmentId: activeDepartment?.id,
              },
            },
          )
          .then(({ data }) => {
            if (setInvoiceDetails) {
              setInvoiceDetails(data.invoice);
            }
            setLoadingSave(false);
            setFormHasChanged(false);
          })
          .catch((error) => {
            handleError(error);
          });
      })
      .catch((err) => {
        handleError(err);
      });
  };

  const onReset = () => {
    setFormHasChanged(false);
    form.resetFields();
    if (invoiceDetails) {
      setItems(invoiceDetails.items);
      form.setFieldsValue({ invoice_note: invoiceDetails ? invoiceDetails.invoice_note : '' });
    }
  };

  const totalHt = items.reduce((value, item) => {
    return (value += item.sub_total);
  }, 0);

  const tax = invoiceDetails
    ? invoiceDetails.should_apply_tax
      ? 21
      : 0
    : 21;

  const total = tax > 0 ? totalHt + (totalHt * tax) / 100 : totalHt;

  return (
    <Form className={className} form={form} layout="vertical" onFinish={onSave} onValuesChange={onValuesChange}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 50 }}>
        {invoiceDetails && (
          <div style={{ display: 'flex', flexDirection: 'column', fontSize: 16 }}>
            <Button
              type="ghost"
              onClick={() => {
                if (!invoiceDetails.customer_id) return;
                history.push(`/app/super-admin/accounting/customers/${invoiceDetails.customer_id}`);
              }}
              style={{ alignSelf: 'flex-start', marginBottom: 5 }}
            >
              {invoiceDetails.company}
            </Button>
            <span>{invoiceDetails.address}</span>
            <span>
              {invoiceDetails.city} {invoiceDetails.zip}, {invoiceDetails.country}
            </span>
            <span>
              {invoiceDetails.first_name} {invoiceDetails.last_name} - {invoiceDetails.email}
            </span>
            <span>
              VAT:{' '}
              {invoiceDetails.na
                ? 'NA (21%)'
                : `${invoiceDetails.country}${invoiceDetails.vat}${invoiceDetails.apply_21 ? ' (21%)' : ''}`}
            </span>
          </div>
        )}
        {invoiceDetails && (
          <div style={{ display: 'flex', flexDirection: 'column', fontSize: 16 }}>
            <span>Invoice date: {moment(invoiceDetails.date).format('L HH:mm:ss')}</span>
            <span>
              Invoice paid on:{' '}
              {invoiceDetails.payment_date ? (
                moment(invoiceDetails.payment_date).format('L HH:mm:ss')
              ) : (
                <span style={{ color: colors.red, fontWeight: 'bold' }}>UNPAID</span>
              )}
            </span>
          </div>
        )}
        <Form.Item name="invoice_note" label="Notes" style={{ flex: 1 }}>
          <Input.TextArea rows={7} />
        </Form.Item>
      </div>
      <SortableList items={items} onSortEnd={onSortEnd} useDragHandle onRemove={onRemove} />
      <Button type="dashed" onClick={onAdd} style={{ marginTop: 16 }} size="large">
        Add Row
      </Button>
      <div className="sum">
        <div className="box">
          <div className="row">
            <span>Total HT</span>
            <span>{formatPrice(totalHt, activeDepartment)}</span>
          </div>
          <div className="row">
            <span>TVA {tax}%</span>
            <span>{formatPrice(totalHt * (tax / 100), activeDepartment)}</span>
          </div>
        </div>
        <div className="box">
          <div className="row">
            <span className="bold">Total</span>
            <span>{formatPrice(total, activeDepartment)}</span>
          </div>
        </div>
      </div>
      <Actions active={formHasChanged} onReset={onReset} saving={loadingSave} />
    </Form>
  );
};

export default styled(PartnerInvoiceItems)`
  .sum {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: 25px;
    font-size: 16px;
    align-items: flex-end;

    .box {
      display: flex;
      flex-direction: column;
      width: 400px;
      border-bottom: 1px solid #ccc;
      padding-bottom: 5px;
      gap: 10px;

      .row {
        display: grid;
        grid-template-columns: 2fr 1fr;
        text-align: right;
      }
    }
  }

  .one-line {
    display: flex;
    align-items: center;
    gap: 10px;
  }
`;

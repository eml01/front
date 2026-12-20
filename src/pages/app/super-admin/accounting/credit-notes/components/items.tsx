import AppContext from '@/pages/app/context';
import { IAccountingCreditNote, IAccountingInvoiceItem } from '@/types/super-admin/accounting/index.model';
import { formatPrice, handleError } from '@/utils';
import { MenuOutlined } from '@ant-design/icons';
import { Button, Form, Input, InputNumber, List, message, Modal, Popconfirm, Table, Tabs } from 'antd';
import { useForm } from 'antd/es/form/Form';
import axios from 'axios';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import { arrayMove, SortableContainer, SortableElement, SortableHandle } from 'react-sortable-hoc';
import styled from 'styled-components';
import { usePayments } from '../../invoices/hooks/use-payments';
import { usePeppolLogs } from '../../invoices/hooks/use-peppol-logs';
import Actions from './actions';

interface Props {
  className?: string;
  creditNote: IAccountingCreditNote;
  onSave?: () => void;
}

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
    <h3>Credit note elements</h3>
    {items.map((item: IAccountingInvoiceItem, index: number) => (
      <SortableItem key={item.id} index={index} item={item} onRemove={onRemove} />
    ))}
  </List>
));

const ModalUpdateCreditNote: React.FC<Props> = ({ className, creditNote }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId, activeDepartment },
    dispatch,
  } = useContext(AppContext);
  const [form] = useForm();
  const history = useHistory();

  const { columns } = usePayments();
  const { columns: peppolLogsColumns } = usePeppolLogs();

  const [items, setItems] = useState<IAccountingInvoiceItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [formHasChanged, setFormHasChanged] = useState<boolean>(false);

  useEffect(() => {
    if (!creditNote) {
      if (items.length == 0) {
        onAdd();
      }
      return;
    }
    form.setFieldsValue({
      invoice_note: creditNote ? creditNote.internal_comment : '',
    });
    setItems(creditNote.items);
  }, [creditNote]);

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

  const updateItemsStateFromForm = (values: any) => {
    const updatedItems = items.map((item) => ({
      ...item,
      description: values[`items.${item.id}.description`],
      sub_total: values[`items.${item.id}.sub_total`],
    }));
    setItems(updatedItems);
    setFormHasChanged(true);
  };

  const onValuesChange = (changedValues: any, allValues: any) => {
    updateItemsStateFromForm(allValues);
    setFormHasChanged(true);
  };

  const onSave = (values: any) => {
    Modal.confirm({
      title: 'Attention',
      closable: true,
      content: (
        <div>
          <p>Do you want to send this credit note to the customer?</p>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10 }}>
            <Button
              type="primary"
              danger
              onClick={() => {
                onFinish(values, false);
                Modal.destroyAll();
              }}
            >
              No
            </Button>
            <Button
              type="primary"
              onClick={() => {
                onFinish(values, true);
                Modal.destroyAll();
              }}
            >
              Yes
            </Button>
          </div>
        </div>
      ),
      okButtonProps: { hidden: true },
      cancelButtonProps: { hidden: true },
    });
  };

  const onFinish = (values: any, send_credit_note: boolean) => {
    setLoading(true);

    const formattedItems = items.map((item) => ({
      ...item,
      description: values[`items.${item.id}.description`],
      sub_total: values[`items.${item.id}.sub_total`] * 100,
    }));

    axios
      .patch(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/credit-notes/${creditNote.id}`,
        {
          notes: values.notes,
          items: formattedItems,
          send_credit_note,
        },
        {
          params: {
            departmentId: activeDepartmentId,
          },
        },
      )
      .then(({ data }) => {
        window.open(data.path, '_blank');
        message.success(`Credit note ${creditNote.credit_note_id} updated`);
        setFormHasChanged(false);
      })
      .catch((err) => {
        handleError(err);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const onReset = () => {
    setFormHasChanged(false);
    form.resetFields();
    if (creditNote) {
      setItems(creditNote.items);
      form.setFieldsValue({ invoice_note: creditNote ? creditNote.internal_comment : '' });
    }
  };

  const totalHt = items.reduce((value, item) => {
    return (value += item.sub_total);
  }, 0);

  const tax = creditNote.should_apply_tax ? 21 : 0;

  return (
    <Form className={className} form={form} layout="vertical" onFinish={onSave} onValuesChange={onValuesChange}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 50 }}>
        {creditNote && (
          <div style={{ display: 'flex', flexDirection: 'column', fontSize: 16 }}>
            <Button
              type="ghost"
              onClick={() => {
                history.push(`/app/super-admin/accounting/customers/${creditNote?.customer_id}`);
              }}
              style={{ alignSelf: 'flex-start', marginBottom: 5 }}
            >
              {creditNote?.company}
            </Button>
            <span>{creditNote.address}</span>
            <span>
              {creditNote.city} {creditNote.zip}, {creditNote.country}
            </span>
            <span>
              {creditNote.first_name} {creditNote.last_name} - {creditNote.email}
            </span>
            <span>
              VAT: {creditNote.country}
              {creditNote.vat}
            </span>
          </div>
        )}
        <Form.Item name="notes" label="Notes" style={{ flex: 1 }}>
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
            <span>TVA {creditNote.should_apply_tax ? 21 : 0}%</span>
            <span>{formatPrice(totalHt * (tax / 100), activeDepartment)}</span>
          </div>
        </div>
        <div className="box">
          <div className="row">
            <span className="bold">Total</span>
            <span>{formatPrice(totalHt + totalHt * (tax / 100), activeDepartment)}</span>
          </div>
        </div>
      </div>
      {creditNote && (
        <Tabs defaultActiveKey="payments" type="card" size="large">
          <Tabs.TabPane tab="Payments" key="payments">
            <Table dataSource={creditNote.payments || []} columns={columns} />
          </Tabs.TabPane>
          <Tabs.TabPane tab="Peppol" key="peppol">
            <Table dataSource={creditNote.peppolLogs || []} columns={peppolLogsColumns} />
          </Tabs.TabPane>
        </Tabs>
      )}
      <Actions active={formHasChanged} onReset={onReset} saving={loading} />
    </Form>
  );
};

export default styled(ModalUpdateCreditNote)`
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
`;

import AppContext from '@/pages/app/context';
import { IAccountingInvoice, IAccountingInvoiceItem } from '@/types/super-admin/accounting/index.model';
import { formatPrice, handleError } from '@/utils';
import { MenuOutlined } from '@ant-design/icons';
import { Button, Checkbox, Form, Input, InputNumber, List, message, Modal, Popconfirm } from 'antd';
import { useForm } from 'antd/es/form/Form';
import axios from 'axios';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { arrayMove, SortableContainer, SortableElement, SortableHandle } from 'react-sortable-hoc';
import styled from 'styled-components';

interface Props {
  className?: string;
  invoiceDetails: IAccountingInvoice | undefined;
  modalCreateCreditNoteVisible: boolean;
  setModalCreateCreditNoteVisible: React.Dispatch<React.SetStateAction<boolean>>;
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

const ModalCreateCreditNote: React.FC<Props> = ({
  className,
  invoiceDetails,
  modalCreateCreditNoteVisible,
  setModalCreateCreditNoteVisible,
}) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId, activeDepartment },
    dispatch,
  } = useContext(AppContext);
  const [form] = useForm();

  const [items, setItems] = useState<IAccountingInvoiceItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [autoRefund, setAutoRefund] = useState(false);

  useEffect(() => {
    setItems([
      {
        description: `${t('SUPER_ADMIN.ACCOUNTING.CREDIT_NOTE_DEFAULT_DESCRIPTION', {
          invoice_id: invoiceDetails?.invoice_id,
          lng: invoiceDetails?.language,
        })}`,
        sub_total: invoiceDetails ? invoiceDetails.sub_total / 100 : 0,
      },
    ]);
  }, [modalCreateCreditNoteVisible]);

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

  const onCancel = () => {
    setModalCreateCreditNoteVisible(false);
  };

  const onSortEnd = ({ oldIndex, newIndex }: any) => {
    const newItems = arrayMove(items, oldIndex, newIndex);
    setItems(newItems);
    form.setFieldsValue(createInitialValues(newItems));
  };

  const onRemove = (id: string) => {
    const newItems = items.filter((item) => item.id !== id);
    setItems(newItems);
    form.setFieldsValue(createInitialValues(newItems));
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
      .post(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/invoices/${invoiceDetails?.id}/credit-note`,
        {
          ...values,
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
        message.success(`Credit note for invoice ${invoiceDetails?.invoice_id} created`);
        form.resetFields();
      })
      .catch((err) => {
        handleError(err);
      })
      .finally(() => {
        setLoading(false);
        setModalCreateCreditNoteVisible(false);
      });
  };

  const totalHt = items.reduce((value, item) => {
    return (value += item.sub_total);
  }, 0);

  const tax = invoiceDetails?.apply_21 ? 21 : invoiceDetails?.should_apply_tax ? 21 : 0;

  return (
    <Modal
      className={className}
      title="Create credit note"
      onCancel={onCancel}
      maskClosable
      visible={modalCreateCreditNoteVisible}
      onOk={() => form.submit()}
      width={1000}
      confirmLoading={loading}
      okText="Create"
      cancelButtonProps={{ danger: true }}
    >
      <Form form={form} layout="vertical" onFinish={onSave} onValuesChange={onValuesChange}>
        <SortableList items={items} onSortEnd={onSortEnd} useDragHandle onRemove={onRemove} />
        <Button type="dashed" onClick={onAdd} style={{ margin: '16px 0' }}>
          Add Row
        </Button>
        <Form.Item name="notes" label="Notes">
          <Input.TextArea rows={5} />
        </Form.Item>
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
              <span>{formatPrice(totalHt + totalHt * (tax / 100), activeDepartment)}</span>
            </div>
          </div>
          <Form.Item name="auto_refund" valuePropName="checked" style={{ margin: 0 }}>
            <Checkbox style={{ fontSize: 16 }}>Auto refund</Checkbox>
          </Form.Item>
        </div>
      </Form>
    </Modal>
  );
};

export default styled(ModalCreateCreditNote)`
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

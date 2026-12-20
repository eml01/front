import AppContext from '@/pages/app/context';
import {
  IAccountingCustomer,
  IAccountingQuote,
  IAccountingQuoteItem,
} from '@/types/super-admin/accounting/index.model';
import { formatPrice, handleError } from '@/utils';
import { MenuOutlined } from '@ant-design/icons';
import { Button, Checkbox, DatePicker, Form, Input, InputNumber, List, Modal, Popconfirm, Select, Spin } from 'antd';
import axios from 'axios';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import { arrayMove, SortableContainer, SortableElement, SortableHandle } from 'react-sortable-hoc';
import styled from 'styled-components';
import { useCountries } from '@/hooks/use-countries';
import { useQuote } from '../hooks/use-quote';
import { useQuoteItemOptions } from '../new/hooks/use-quote-item-options';
import Actions from './actions';

const DragHandle = SortableHandle(() => <MenuOutlined style={{ cursor: 'pointer', paddingRight: 10 }} />);

const SortableItem = SortableElement(({ item, onRemove, quoteItemOptions, items, setItems, form }: any) => {
  const [type, setType] = useState('default');

  useEffect(() => {
    if (item && item.custom) {
      setType('custom');
    }
  }, [item]);

  const onChange = (option: any, item: any) => {
    const id = option.key.split('.')[0];
    const price = option.key.split('.')[1];
    setItems(items.map((el: any) => (el.id == item.id ? { ...el, sub_total: Number(price) / 100 } : el)));
    form.setFieldsValue({
      items: {
        [item.id]: {
          sub_total: price ? Number(price) / 100 : 0,
          custom: type == 'custom',
        },
      },
    });
  };

  const onSwapType = () => {
    setType(type == 'default' ? 'custom' : 'default');
  };

  return (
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
      <Button type="ghost" size="large" style={{ marginRight: 10 }} onClick={onSwapType}>
        {type == 'default' ? 'Default' : 'Custom'}
      </Button>
      <Form.Item
        name={['items', item.id, 'description']}
        rules={[{ required: true, message: 'Description is required' }]}
        style={{ flex: 1, margin: 0 }}
      >
        {type == 'default' ? (
          <Select
            size="large"
            placeholder="Description"
            allowClear
            onChange={(value, option) => onChange(option, item)}
          >
            {quoteItemOptions.map((option: any) => (
              <Select.Option key={`${option.id}.${option.price}`} value={option.description}>
                {option.description}
              </Select.Option>
            ))}
          </Select>
        ) : (
          <Input size="large" placeholder="Description" allowClear />
        )}
      </Form.Item>
      <Form.Item
        name={['items', item.id, 'sub_total']}
        rules={[{ required: true, message: 'Price is required' }]}
        style={{ width: 150, marginLeft: 10, marginBottom: 0 }}
      >
        <InputNumber placeholder="Price" style={{ width: '100%' }} size="large" />
      </Form.Item>
    </List.Item>
  );
});

const SortableList = SortableContainer(({ items, onRemove, quoteItemOptions, setItems, form }: any) => (
  <List>
    <h3>Quote elements</h3>
    {items.map((item: IAccountingQuoteItem, index: number) => (
      <SortableItem
        key={item.id}
        index={index}
        item={item}
        onRemove={onRemove}
        quoteItemOptions={quoteItemOptions}
        items={items}
        setItems={setItems}
        form={form}
      />
    ))}
  </List>
));

interface Props {
  className?: string;
  items: IAccountingQuoteItem[];
  setItems: React.Dispatch<React.SetStateAction<IAccountingQuoteItem[]>>;
  setQuote: React.Dispatch<React.SetStateAction<IAccountingQuote | null>>;
  customers: IAccountingCustomer[];
}

const QuoteItems: React.FC<Props> = ({ className, items, setItems, setQuote }) => {
  const { t, i18n } = useTranslation();
  const {
    state: { activeDepartment },
  } = useContext(AppContext);
  const [form] = Form.useForm();
  const { quoteId } = useParams<any>();

  const { quote, loadingQuote } = useQuote(quoteId);
  const { quoteItemOptions } = useQuoteItemOptions();

  const [apply21, setApply21] = useState<boolean>(false);
  const [na, setNa] = useState<boolean>(false);
  const [loadingSave, setLoadingSave] = useState<boolean>(false);
  const [formHasChanged, setFormHasChanged] = useState<boolean>(false);
  const { countries } = useCountries();

  useEffect(() => {
    form.setFieldsValue({ date: moment(), due_date: moment().add(7, 'days'), ...quote });
    if (quote) {
      if (quote.apply_21) {
        setApply21(true);
      }
      if (quote.na) {
        setNa(true);
      }
      form.setFieldsValue({
        ...quote,
        date: moment(quote.date),
        due_date: moment(quote.due_date),
      });
    }
  }, [quote]);

  useEffect(() => {
    if (!quote) {
      if (items.length == 0) {
        onAdd();
      }
      return;
    }
    setItems(quote.items);
    for (let i = 0; i < quote.items.length; i++) {
      const element = quote.items[i];
      form.setFieldsValue({
        items: {
          [`${element.id}`]: {
            description: element.description,
            sub_total: element.sub_total,
          },
        },
      });
    }
  }, [quote]);

  useEffect(() => {
    form.setFieldsValue(createInitialValues(items));
  }, [items, form]);

  const createInitialValues = (items: IAccountingQuoteItem[]) => {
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
      description: values.items[`${item.id}`].description,
      sub_total: values.items[`${item.id}`].sub_total,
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
    const newItem: IAccountingQuoteItem = {
      id: `${Date.now()}`,
      description: '',
      sub_total: 0,
    };
    const newItems = [...items, newItem];
    setItems(newItems);
    form.setFieldsValue(createInitialValues(newItems));
    setFormHasChanged(true);
  };

  const onFinish = (values: any) => {
    setLoadingSave(true);
    const formattedItems = items.map((item) => ({
      ...item,
      description: values.items[`${item.id}`].description,
      sub_total: values.items[`${item.id}`].sub_total,
    }));

    if (values.vat && !/^[a-zA-Z0-9]+$/.test(values.vat)) {
      Modal.error({
        className: 'modal-danger',
        title: 'STOP!',
        content: 'The VAT number must never contain any special characters!',
      });
      setLoadingSave(false);
      return;
    }

    if (quote) {
      axios
        .patch(
          `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/quotes/${quote.id}`,
          {
            ...quote,
            ...values,
            date: moment(values.date).format('YYYY-MM-DD HH:mm:ss'),
            due_date: moment(values.due_date).format('YYYY-MM-DD HH:mm:ss'),
            apply_21: apply21,
            items: formattedItems,
            na,
          },
          {
            params: {
              departmentId: activeDepartment?.id,
            },
          },
        )
        .then(({ data }) => {
          setQuote(data.quote);
        })
        .catch((err) => {
          handleError(err);
        });
    } else {
      let params = {
        date: moment(values.date).format('YYYY-MM-DD HH:mm:ss'),
        due_date: moment(values.due_date).format('YYYY-MM-DD HH:mm:ss'),
        items: formattedItems,
      };

      axios
        .post(
          `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/quotes`,
          {
            ...params,
            ...{
              address: values.address,
              city: values.city,
              company: values.company,
              country: values.country,
              email: values.email,
              invoice_email: values.invoice_email,
              first_name: values.first_name,
              last_name: values.last_name,
              language: values.language,
              vat: values.vat,
              zip: values.zip,
              apply_21: apply21,
              na,
            },
          },
          {
            params: {
              departmentId: activeDepartment?.id,
            },
          },
        )
        .then(({ data }) => {
          setFormHasChanged(false);
          setQuote(data.quote);
        })
        .catch((err) => {
          handleError(err);
        })
        .finally(() => {
          setLoadingSave(false);
        });
    }
  };

  const onReset = () => {
    setFormHasChanged(false);
    form.resetFields();
    if (quote) {
      setItems(quote!.items);
    }
  };

  const totalHt = items.reduce((value, item) => {
    const price = item.sub_total;
    return (value += price);
  }, 0);

  const tax = apply21 ? 21 : 0;

  const total = tax > 0 ? totalHt + (totalHt * tax) / 100 : totalHt;

  return (
    <>
      {quoteId && loadingQuote ? (
        <Spin spinning={true} />
      ) : (
        <Form className={className} form={form} layout="vertical" onFinish={onFinish} onValuesChange={onValuesChange}>
          <div>
            <div className="one-line">
              <Form.Item name="email" className="flex-1" label="Account email" rules={[{ required: true }]}>
                <Input size="large" placeholder="Account email" />
              </Form.Item>
              <Form.Item name="invoice_email" className="flex-1" label="Invoice email">
                <Input size="large" placeholder="Invoice email" />
              </Form.Item>
              <Form.Item name="company" className="flex-1" label="Company" rules={[{ required: true }]}>
                <Input size="large" placeholder="Company" />
              </Form.Item>
              <div className="one-line flex-1">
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
                <div style={{ position: 'relative' }}>
                  <Form.Item name="vat" className="flex-1" label="VAT (without country)" rules={[{ required: !na }]}>
                    <Input size="large" placeholder="VAT" />
                  </Form.Item>
                  <div style={{ position: 'absolute', bottom: -30, display: 'flex', alignItems: 'center' }}>
                    <Form.Item name="apply_21" valuePropName="checked">
                      <Checkbox checked={apply21} onChange={(e) => setApply21(e.target.checked)}>
                        21%
                      </Checkbox>
                    </Form.Item>
                    <Form.Item name="na" valuePropName="checked">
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
              </div>
            </div>
            <div className="one-line">
              <Form.Item name="last_name" className="flex-1" label="Last name" rules={[{ required: true }]}>
                <Input size="large" placeholder="Last name" />
              </Form.Item>
              <Form.Item name="first_name" className="flex-1" label="First name" rules={[{ required: true }]}>
                <Input size="large" placeholder="Last name" />
              </Form.Item>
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
            </div>
            <div className="one-line">
              <Form.Item name="address" label="Address" className="flex-1" rules={[{ required: true }]}>
                <Input size="large" placeholder="Address" />
              </Form.Item>
              <Form.Item name="zip" className="flex-1" label="Zip" rules={[{ required: true }]}>
                <Input size="large" placeholder="Zip" />
              </Form.Item>
              <Form.Item name="city" className="flex-1" label="City" rules={[{ required: true }]}>
                <Input size="large" placeholder="City" />
              </Form.Item>
            </div>
            <div className="one-line">
              <Form.Item name="date" label="Date" style={{ flex: 1 }}>
                <DatePicker size="large" style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item name="due_date" label="Due date" style={{ flex: 1 }}>
                <DatePicker size="large" style={{ width: '100%' }} />
              </Form.Item>
            </div>
          </div>

          <SortableList
            items={items}
            onSortEnd={onSortEnd}
            useDragHandle
            onRemove={onRemove}
            quoteItemOptions={quoteItemOptions}
            setItems={setItems}
            form={form}
          />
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
      )}
    </>
  );
};

export default styled(QuoteItems)`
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

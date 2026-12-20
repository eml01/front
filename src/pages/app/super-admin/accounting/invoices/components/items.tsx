import AuthContext from '@/context';
import { useCountries } from '@/hooks/use-countries';
import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import {
  IAccountingAccount,
  IAccountingCustomer,
  IAccountingInvoice,
  IAccountingInvoiceItem,
} from '@/types/super-admin/accounting/index.model';
import { formatPrice, handleError, SUPER_ADMIN_ACCOUNTING_ALLOWED_EMAILS } from '@/utils';
import { MenuOutlined } from '@ant-design/icons';
import {
  Button,
  Checkbox,
  DatePicker,
  Form,
  Input,
  InputNumber,
  List,
  message,
  Modal,
  Popconfirm,
  Select,
  Table,
  Tabs,
} from 'antd';
import axios from 'axios';
import { debounce } from 'lodash';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useLocation } from 'react-router-dom';
import { arrayMove, SortableContainer, SortableElement, SortableHandle } from 'react-sortable-hoc';
import styled from 'styled-components';
import { useEvents } from '../hooks/use-events';
import { usePayments } from '../hooks/use-payments';
import { usePeppolLogs } from '../hooks/use-peppol-logs';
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
  customers: IAccountingCustomer[];
  getInvoiceDetails?: () => void;
}

const InvoiceItems: React.FC<Props> = ({
  className,
  invoiceDetails,
  setInvoiceDetails,
  items,
  setItems,
  getInvoiceDetails,
}) => {
  const { t, i18n } = useTranslation();
  const {
    state: { activeDepartment },
  } = useContext(AppContext);
  const {
    state: { userDetails, impersonate },
  } = useContext(AuthContext);
  const [form] = Form.useForm();
  const { search } = useLocation();
  const history = useHistory();
  const params = new URLSearchParams(search);
  const accountIdParam = params.get('accountId');
  const external = params.get('external');

  const { columns } = usePayments();
  const { columns: invoiceEventsColumns } = useEvents();
  const { columns: peppolLogsColumns } = usePeppolLogs();

  const [account, setAccount] = useState<IAccountingAccount | null>(null);
  const [accounts, setAccounts] = useState<IAccountingAccount[]>([]);
  const [loadingAccounts, setLoadingAccounts] = useState<boolean>(false);

  const [apply21, setApply21] = useState<boolean>(false);
  const [na, setNa] = useState<boolean>(false);
  const [sendReminderLoading, setSendReminderLoading] = useState<boolean>(false);
  const [sendFormalNoticeLoading, setSendFormalNoticeLoading] = useState<boolean>(false);
  const [loadingSave, setLoadingSave] = useState<boolean>(false);
  const [formHasChanged, setFormHasChanged] = useState<boolean>(false);
  const [externalCustomer, setExternalCustomer] = useState<boolean>(false);
  const { countries } = useCountries();

  useEffect(() => {
    if (external == 'true') {
      setExternalCustomer(true);
    }
  }, [external]);

  useEffect(() => {
    getAccounts();
  }, []);

  const getAccounts = () => {
    setLoadingAccounts(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/accounts`, {
        params: {
          departmentId: activeDepartment?.id,
        },
      })
      .then(({ data }) => {
        setAccounts(data.accounts);
      })
      .catch((err) => {
        handleError(err);
      })
      .finally(() => {
        setLoadingAccounts(false);
      });
  };

  useEffect(() => {
    form.setFieldsValue({ account_id: accountIdParam, date: moment(), due_date: moment(), ...invoiceDetails });
    if (accountIdParam) {
      const acc = accounts.find((account) => account.id == accountIdParam);
      if (acc) {
        setAccount(acc);
      }
    }
    if (invoiceDetails) {
      const acc = accounts.find((account) => account.id == invoiceDetails.account_id);
      if (acc) {
        setAccount(acc);
      }
      if (invoiceDetails.apply_21) {
        setApply21(true);
      }
      if (invoiceDetails.na) {
        setNa(true);
      }
      form.setFieldsValue({ ...invoiceDetails });
    }
  }, [accountIdParam, invoiceDetails, accounts]);

  useEffect(() => {
    if (!invoiceDetails) {
      if (items.length == 0) {
        onAdd();
      }
      return;
    }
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
    if (!SUPER_ADMIN_ACCOUNTING_ALLOWED_EMAILS.includes(userDetails!.email)) {
      onFinish(values, false);
      return;
    }
    Modal.confirm({
      title: 'Attention',
      closable: true,
      content: (
        <div>
          <p>Do you want to send this invoice to the customer?</p>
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

  const onFinish = (values: any, send_invoice: boolean) => {
    setLoadingSave(true);
    const formattedItems = items.map((item) => ({
      ...item,
      description: values[`items.${item.id}.description`],
      sub_total: values[`items.${item.id}.sub_total`],
    }));

    if (invoiceDetails) {
      axios
        .patch(
          `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/invoices${
            external == 'true' ? '/external' : ''
          }/${invoiceDetails.id}`,
          {
            apply_21: apply21,
            items: formattedItems,
            invoice_note: values.invoice_note == '' ? null : values.invoice_note,
            send_invoice,
            na,
          },
          {
            params: {
              departmentId: activeDepartment?.id,
            },
          },
        )
        .then(({ data }) => {
          window.open(`${data.path}`, '_blank');
          if (external == 'true') {
            message.success('External invoice updated successfully');
          } else {
            message.success('Invoice updated successfully');
          }
          axios
            .get(
              `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/invoices${
                external == 'true' ? '/external' : ''
              }/${invoiceDetails?.id}`,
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
    } else {
      let params = {
        account_id: values.account_id,
        date: moment(values.date).format('YYYY-MM-DD HH:mm:ss'),
        due_date: moment(values.due_date).format('YYYY-MM-DD HH:mm:ss'),
        invoice_type: values.invoice_type,
        items: formattedItems,
        invoice_note: values.invoice_note == '' ? null : values.invoice_note,
        send_invoice,
      };

      axios
        .post(
          `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/invoices${externalCustomer ? '/external' : ''}`,
          {
            ...params,
            ...{
              address: values.address,
              city: values.city,
              company: values.company,
              country: values.country,
              email: values.email,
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
          window.open(`${data.path}`, '_blank');
          history.push(`/app/super-admin/accounting/invoices/${data.id}${externalCustomer ? '?external=true' : ''}`);
          setFormHasChanged(false);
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
    if (invoiceDetails) {
      setItems(invoiceDetails!.items);
      form.setFieldsValue({ invoice_note: invoiceDetails ? invoiceDetails.invoice_note : '' });
    }
    form.setFieldsValue({ account_id: accountIdParam, date: moment(), due_date: moment() });
    if (accountIdParam) {
      const acc = accounts.find((account) => account.id == accountIdParam);
      if (acc) {
        setAccount(acc);
      }
    }
  };

  const onSendReminder = () => {
    setSendReminderLoading(true);
    if (!invoiceDetails) return;
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/invoices/${invoiceDetails.id}/send-reminder`,
        {},
        {
          params: {
            departmentId: activeDepartment?.id,
          },
        },
      )
      .then(({ data }) => {
        message.success(`Reminder for invoice ${invoiceDetails.invoice_id} sent to the customer`);
        if (getInvoiceDetails) {
          getInvoiceDetails();
        }
      })
      .catch((err) => {
        handleError(err);
      })
      .finally(() => {
        setSendReminderLoading(false);
      });
  };

  const onSendFormalNotice = () => {
    setSendFormalNoticeLoading(true);
    if (!invoiceDetails) return;
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/invoices/${invoiceDetails.id}/send-formal-notice`,
        {},
        {
          params: {
            departmentId: activeDepartment?.id,
          },
        },
      )
      .then(({ data }) => {
        message.success(`Formal notice for invoice ${invoiceDetails.invoice_id} sent to the customer`);
      })
      .catch((err) => {
        handleError(err);
      })
      .finally(() => {
        setSendFormalNoticeLoading(false);
      });
  };

  const totalHt = items.reduce((value, item) => {
    return (value += item.sub_total);
  }, 0);

  const tax = externalCustomer
    ? apply21
      ? 21
      : 0
    : invoiceDetails
    ? invoiceDetails.should_apply_tax
      ? 21
      : 0
    : account
    ? account.should_apply_tax
      ? 21
      : 0
    : 21;

  const total = tax > 0 ? totalHt + (totalHt * tax) / 100 : totalHt;

  const handleSearch = debounce(async (searchTerm) => {
    const acc = accounts.find((account) => account.id == searchTerm);
    if (acc) {
      setAccount(acc);
    }
  }, 300);

  return (
    <Form className={className} form={form} layout="vertical" onFinish={onSave} onValuesChange={onValuesChange}>
      {!invoiceDetails && (
        <>
          <Button
            size="large"
            type="ghost"
            onClick={() => setExternalCustomer(!externalCustomer)}
            style={{ marginBottom: 25 }}
          >
            Create invoice for {externalCustomer ? 'a Shyfter customer' : 'an external customer'}
          </Button>
          {!externalCustomer ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 15 }}>
              <Form.Item name="account_id" label="Customer" rules={[{ required: true }]} style={{ flex: 1 }}>
                <Select
                  allowClear={true}
                  showSearch
                  optionFilterProp="title"
                  placeholder="Customer"
                  filterOption={(input, option) => option!.title.toLowerCase().indexOf(input.toLowerCase()) >= 0}
                  size="large"
                  loading={loadingAccounts}
                  disabled={loadingAccounts}
                  onChange={handleSearch}
                >
                  {accounts.map((account) => (
                    <Select.Option key={account.id} value={account.id} title={`${account.id} - ${account.company}`}>
                      {account.id} - {account.company}
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
              <Form.Item name="date" label="Date" style={{ flex: 1 }}>
                <DatePicker size="large" style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item name="due_date" label="Due date" style={{ flex: 1 }}>
                <DatePicker size="large" style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item name="invoice_type" label="Invoice type" rules={[{ required: true }]} style={{ flex: 1 }}>
                <Select
                  allowClear={true}
                  showSearch
                  optionFilterProp="children"
                  placeholder="Invoice type"
                  filterOption={(input, option) => option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
                  dropdownMatchSelectWidth={false}
                  size="large"
                >
                  <Select.Option key="recurring" value="recurring">
                    Recurring
                  </Select.Option>
                  <Select.Option key="service/onboarding" value="service/onboarding">
                    Service / Onboarding
                  </Select.Option>
                  <Select.Option key="onetime" value="onetime">
                    One-time
                  </Select.Option>
                  <Select.Option key="other" value="other">
                    Other
                  </Select.Option>
                </Select>
              </Form.Item>
            </div>
          ) : (
            <div>
              <div className="one-line">
                <Form.Item name="email" className="flex-1" label="Email" rules={[{ required: true }]}>
                  <Input size="large" placeholder="Email" />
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
                <Form.Item name="invoice_type" label="Invoice type" style={{ flex: 1 }}>
                  <Select
                    allowClear={true}
                    showSearch
                    optionFilterProp="children"
                    placeholder="Invoice type"
                    filterOption={(input, option) => option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
                    dropdownMatchSelectWidth={false}
                    size="large"
                    defaultValue="service/onboarding"
                  >
                    <Select.Option key="service/onboarding" value="service/onboarding">
                      Service / Onboarding
                    </Select.Option>
                    <Select.Option key="onetime" value="onetime">
                      One-time
                    </Select.Option>
                    <Select.Option key="other" value="other">
                      Other
                    </Select.Option>
                  </Select>
                </Form.Item>
              </div>
            </div>
          )}
        </>
      )}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 50 }}>
        {invoiceDetails && (
          <div style={{ display: 'flex', flexDirection: 'column', fontSize: 16 }}>
            <Button
              type="ghost"
              onClick={() => {
                if (!invoiceDetails.customer_id) {
                  return;
                }
                history.push(`/app/super-admin/accounting/customers/${invoiceDetails?.customer_id}`);
              }}
              style={{ alignSelf: 'flex-start', marginBottom: 5 }}
            >
              {invoiceDetails?.company}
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
            {!external && (
              <>
                <span>
                  First reminder sent on:{' '}
                  {invoiceDetails.reminder_sent_at
                    ? moment(invoiceDetails.reminder_sent_at).format('L HH:mm:ss')
                    : 'NEVER'}
                </span>
                <span>
                  Second reminder sent on:{' '}
                  {invoiceDetails.next_reminder_sent_at
                    ? moment(invoiceDetails.next_reminder_sent_at).format('L HH:mm:ss')
                    : 'NEVER'}
                </span>
                <span>
                  Last reminder sent on:{' '}
                  {invoiceDetails.last_reminder_sent_at
                    ? moment(invoiceDetails.last_reminder_sent_at).format('L HH:mm:ss')
                    : 'NEVER'}
                </span>
                <span>
                  Formal notice sent on:{' '}
                  {invoiceDetails.formal_notice_sent_at
                    ? moment(invoiceDetails.formal_notice_sent_at).format('L HH:mm:ss')
                    : 'NEVER'}
                </span>
              </>
            )}
            {invoiceDetails.status == 'payment_due' && !external && (
              <Popconfirm
                title="Are you sure you want to send a reminder to the customer?"
                okText="Yes"
                cancelText="No"
                onConfirm={onSendReminder}
                disabled={!!invoiceDetails.last_reminder_sent_at}
              >
                <Button
                  type="ghost"
                  style={{ marginTop: 10, width: '100%' }}
                  size="large"
                  loading={sendReminderLoading}
                  disabled={!!invoiceDetails.last_reminder_sent_at}
                >
                  {invoiceDetails.next_reminder_sent_at
                    ? 'Send last reminder'
                    : invoiceDetails.reminder_sent_at
                    ? 'Send second reminder'
                    : 'Send reminder'}
                </Button>
              </Popconfirm>
            )}
            {invoiceDetails.status == 'payment_due' && !external && (
              <Popconfirm
                title="Are you sure you want to send a formal notice to the customer?"
                okText="Yes"
                cancelText="No"
                onConfirm={onSendFormalNotice}
              >
                <Button type="ghost" danger style={{ marginTop: 10 }} size="large" loading={sendFormalNoticeLoading}>
                  Send formal notice
                </Button>
              </Popconfirm>
            )}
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
      {invoiceDetails && (
        <Tabs defaultActiveKey="payments" type="card" size="large">
          <Tabs.TabPane tab="Payments" key="payments">
            <Table dataSource={invoiceDetails.payments} columns={columns} />
          </Tabs.TabPane>
          <Tabs.TabPane tab="Logs" key="logs">
            <Table dataSource={invoiceDetails.events} columns={invoiceEventsColumns} />
          </Tabs.TabPane>
          <Tabs.TabPane tab="Peppol" key="peppol">
            <Table dataSource={invoiceDetails.peppolLogs || []} columns={peppolLogsColumns} />
          </Tabs.TabPane>
        </Tabs>
      )}
      <Actions active={formHasChanged} onReset={onReset} saving={loadingSave} />
    </Form>
  );
};

export default styled(InvoiceItems)`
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

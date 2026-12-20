import Icon from '@/components/icon/Icon';
import { useCountries } from '@/hooks/use-countries';
import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { ACCOUNT_TYPES_FINANCES, ACCOUNT_TYPES_ONBOARDING, ACCOUNT_TYPES_OTHERS } from '@/types/account.model';
import { IAccountingCustomerDetails } from '@/types/super-admin/accounting/index.model';
import { handleError } from '@/utils';
import {
  Button,
  Checkbox,
  Collapse,
  Form,
  FormInstance,
  Input,
  message,
  Modal,
  Popconfirm,
  Select,
  Tooltip,
} from 'antd';
import axios from 'axios';
import moment from 'moment';
import React, { useContext, useState } from 'react';
import { useTranslation } from 'react-i18next';
import PhoneInput from 'react-phone-input-2';
import styled from 'styled-components';
import Amex from './amex';
import Bank from './bank';
import Mastercard from './mastercard';
import Sepa from './sepa';
import Visa from './visa';

interface Props {
  className?: string;
  customerDetails: IAccountingCustomerDetails | null;
  form: FormInstance<any>;
  onRefetchCustomer?: () => void;
}

const Left: React.FC<Props> = ({ className, customerDetails, form, onRefetchCustomer }) => {
  const { t, i18n } = useTranslation();
  const {
    state: { activeDepartmentId },
    dispatch,
  } = useContext(AppContext);

  const [sendUpdateLoading, setSendUpdateLoading] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [paymentMethodToDelete, setPaymentMethodToDelete] = useState<{ base_id: string; label: string } | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const { countries } = useCountries();

  const paymentMethodIconButtonStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '5px 12px',
    minWidth: 32,
    minHeight: 32,
  };

  const onOpenDeleteModal = (
    e: React.MouseEvent<HTMLElement, MouseEvent>,
    pm: { base_id: string; card_last4?: string; bank_last4?: string },
  ) => {
    e.stopPropagation();
    setPaymentMethodToDelete({
      base_id: pm.base_id,
      label: `•••• ${pm.card_last4 || pm.bank_last4 || pm.base_id}`,
    });
    setDeleteModalVisible(true);
  };

  const onConfirmDeletePaymentMethod = () => {
    if (!paymentMethodToDelete || !customerDetails?.customer.id) return;
    setDeleteLoading(true);
    axios
      .delete(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/customers/${customerDetails.customer.id}/payment-method/${paymentMethodToDelete.base_id}`,
        {
          params: {
            departmentId: activeDepartmentId,
          },
        },
      )
      .then(() => {
        message.success('Payment method deleted');
        setDeleteModalVisible(false);
        setPaymentMethodToDelete(null);
        onRefetchCustomer?.();
      })
      .catch((err) => {
        handleError(err);
      })
      .finally(() => {
        setDeleteLoading(false);
      });
  };

  const onMarkDefaultPaymentMethod = (e: React.MouseEvent<HTMLElement, MouseEvent>, paymentMethodId: string) => {
    e.stopPropagation();
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/customers/${customerDetails?.customer.id}/default-payment-method/${paymentMethodId}`,
        {},
        {
          params: {
            departmentId: activeDepartmentId,
          },
        },
      )
      .then(({ data }) => {
        message.success('Default payment method changed');
      })
      .catch((err) => {
        handleError(err);
      });
  };

  const onSendEmailToUpdatePaymentMethod = (e: React.MouseEvent<HTMLElement, MouseEvent>) => {
    e.stopPropagation();
    setSendUpdateLoading(true);
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/customers/${customerDetails?.customer.id}/send-payment-method-update-request`,
        {},
        {
          params: {
            departmentId: activeDepartmentId,
          },
        },
      )
      .then(({ data }) => {
        message.success('Update payment method request sent to the customer');
      })
      .catch((err) => {
        handleError(err);
      })
      .finally(() => {
        setSendUpdateLoading(false);
      });
  };

  const onRequestPaymentMethod = () => {
    setSendUpdateLoading(true);
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/customers/${customerDetails?.customer.id}/add-payment-method`,
        {},
        {
          params: {
            departmentId: activeDepartmentId,
          },
        },
      )
      .then(({ data }) => {
        message.success('Add payment method request sent to the customer');
      })
      .catch((err) => {
        handleError(err);
      })
      .finally(() => {
        setSendUpdateLoading(false);
      });
  };

  const onVatBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const vatNumber = e.target.value?.trim();
    const countryCode = form.getFieldValue('country');

    if (!countryCode || !vatNumber) return;

    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/operations/check-vat`, {
        params: {
          countryCode,
          vatNumber,
        },
      })
      .then(({ data }) => {
        const { company_name, company_address, valid, vat_number, format_valid } = data ?? {};

        if (!valid || !format_valid) {
          Modal.error({
            className: 'modal-danger',
            title: 'Attention',
            content: 'The VAT number is invalid!',
            okText: 'Ok',
            closable: true,
            maskClosable: true,
          });
          form.setFieldsValue({ vat_validated: false });
          return;
        }

        const updates: Record<string, unknown> = {
          vat_validated: true,
        };
        if (company_name) {
          updates.company = company_name;
        }
        if (vat_number) {
          updates.vat = vat_number.replace(countryCode, '').trim();
        }
        if (company_address) {
          const [address = '', rest = ''] = company_address.replace(/↵/g, '\n').split(/\n/gi);
          const trimmedRest = rest.trim();
          const spaceIndex = trimmedRest.indexOf(' ');
          const zip = spaceIndex > 0 ? trimmedRest.slice(0, spaceIndex) : trimmedRest;
          const city = spaceIndex > 0 ? trimmedRest.slice(spaceIndex + 1) : '';
          updates.address = address.trim();
          if (zip) updates.zip = zip;
          if (city) updates.city = city;
        }
        form.setFieldsValue(updates);
      })
      .catch((error) => {
        handleError(error);
      });
  };

  return (
    <div className={className}>
      <div className="one-line">
        <Form.Item name="country" className="flex-1" label="Country" rules={[{ required: true }]}>
          <Select
            showSearch
            filterOption={(input, option) => {
              const label = option!.label! as string;
              return label.toLowerCase().indexOf(input.toLowerCase()) >= 0;
            }}
            size="large"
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
        <Form.Item className="flex-2">
          <Form.Item name="vat" label="VAT (without country)" style={{ marginBottom: 0 }}>
            <Input size="large" onBlur={onVatBlur} />
          </Form.Item>
          <Form.Item name="vat_validated" style={{ margin: 0 }} valuePropName="checked">
            <Checkbox>Valid VAT</Checkbox>
          </Form.Item>
        </Form.Item>
      </div>
      <Form.Item name="peppol_id" label="Peppol ID">
        <Input size="large" />
      </Form.Item>
      <Form.Item name="company" label="Company" rules={[{ required: true }]}>
        <Input size="large" />
      </Form.Item>
      <Form.Item name="address" label="Address" rules={[{ required: true }]}>
        <Input size="large" />
      </Form.Item>
      <div className="one-line">
        <Form.Item name="zip" className="flex-1" label="Zip" rules={[{ required: true }]}>
          <Input size="large" />
        </Form.Item>
        <Form.Item name="city" className="flex-2" label="City" rules={[{ required: true }]}>
          <Input size="large" />
        </Form.Item>
      </div>
      <div className="one-line">
        <Form.Item name="last_name" className="flex-1" label="Last name" rules={[{ required: true }]}>
          <Input size="large" />
        </Form.Item>
        <Form.Item name="first_name" className="flex-1" label="First name" rules={[{ required: true }]}>
          <Input size="large" />
        </Form.Item>
      </div>
      <div className="one-line">
        <Form.Item name="email" className="flex-1" label="Email" rules={[{ required: true }]}>
          <Input size="large" />
        </Form.Item>
        <Form.Item name="phone" className="flex-1" label="Phone" rules={[{ required: true }]}>
          <PhoneInput
            containerClass="ant-form-item-control-input-content"
            inputClass="ant-input"
            inputStyle={{ width: '100%', background: '#f7f8fb', height: 40 }}
          />
        </Form.Item>
      </div>
      <h3>Billing information (optional)</h3>
      <div className="one-line">
        <Form.Item name="invoice_last_name" className="flex-1" label="Last name">
          <Input size="large" />
        </Form.Item>
        <Form.Item name="invoice_first_name" className="flex-1" label="First name">
          <Input size="large" />
        </Form.Item>
      </div>
      <div className="one-line">
        <Form.Item name="invoice_email" className="flex-1" label="Email">
          <Input size="large" />
        </Form.Item>
        <Form.Item name="invoice_phone" className="flex-1" label="Phone">
          <PhoneInput
            containerClass="ant-form-item-control-input-content"
            inputClass="ant-input"
            inputStyle={{ width: '100%', background: '#f7f8fb', height: 40 }}
          />
        </Form.Item>
      </div>
      <Form.Item name="account_type" label="Account type" rules={[{ required: true }]}>
        <Select placeholder="Payment type" size="large">
          <Select.OptGroup key="Onboarding">
            {ACCOUNT_TYPES_ONBOARDING.map((ACCOUNT_TYPE) => {
              const { text, value } = ACCOUNT_TYPE;
              return (
                <Select.Option key={value} value={value}>
                  {text}
                </Select.Option>
              );
            })}
          </Select.OptGroup>
          <Select.OptGroup key="Others">
            {ACCOUNT_TYPES_OTHERS.map((ACCOUNT_TYPE) => {
              const { text, value } = ACCOUNT_TYPE;
              return (
                <Select.Option key={value} value={value}>
                  {text}
                </Select.Option>
              );
            })}
            {ACCOUNT_TYPES_FINANCES.map((ACCOUNT_TYPE) => {
              const { text, value } = ACCOUNT_TYPE;
              return (
                <Select.Option key={value} value={value}>
                  {text}
                </Select.Option>
              );
            })}
          </Select.OptGroup>
        </Select>
      </Form.Item>
      <Form.Item name="language" label="Language" rules={[{ required: true }]}>
        <Select size="large" placeholder="Language">
          <Select.Option key="en" value="en">
            English
          </Select.Option>
          <Select.Option key="fr" value="fr">
            French
          </Select.Option>
          <Select.Option key="nl" value="nl">
            Dutch
          </Select.Option>
          <Select.Option key="es" value="es">
            Spanish
          </Select.Option>
        </Select>
      </Form.Item>
      <h4>Payment methods</h4>
      {customerDetails?.payment_methods && customerDetails.payment_methods.length > 0 ? (
        <Collapse accordion>
          {customerDetails?.payment_methods.map((pm) => (
            <Collapse.Panel
              header={
                <div
                  style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'space-between', flex: 1 }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {pm.method_type == 'sepa_debit' ? (
                        <Sepa />
                      ) : pm.card_brand == 'visa' ? (
                        <Visa />
                      ) : pm.card_brand == 'amex' ? (
                        <Amex />
                      ) : pm.card_brand == 'mastercard' ? (
                        <Mastercard />
                      ) : (
                        <Bank />
                      )}
                      <span>•••• {pm.card_last4 || pm.bank_last4}</span>
                    </div>
                    {pm.default && (
                      <Tooltip title="Default">
                        <span
                          style={{
                            padding: '4px 8px',
                            borderRadius: 8,
                            backgroundColor: colors.blueLightPastel,
                            color: colors.blue,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Icon icon={['fas', 'star']} width={12} height={12} />
                        </span>
                      </Tooltip>
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Tooltip title="Default">
                      <Button
                        type="ghost"
                        icon={<Icon icon={['fas', 'star']} width={12} height={12} />}
                        onClick={(e) => onMarkDefaultPaymentMethod(e, pm.base_id)}
                        loading={sendUpdateLoading}
                        style={paymentMethodIconButtonStyle}
                      />
                    </Tooltip>
                    <Tooltip title="Send email to update">
                      <Button
                        type="ghost"
                        icon={<Icon icon={['fas', 'paper-plane']} width={12} height={12} />}
                        onClick={onSendEmailToUpdatePaymentMethod}
                        loading={sendUpdateLoading}
                        style={paymentMethodIconButtonStyle}
                      />
                    </Tooltip>
                    <Tooltip title="Delete">
                      <Button
                        type="primary"
                        danger
                        icon={<Icon icon={['fas', 'trash-can']} width={12} height={12} />}
                        onClick={(e) => onOpenDeleteModal(e, pm)}
                        style={paymentMethodIconButtonStyle}
                      />
                    </Tooltip>
                  </div>
                </div>
              }
              key={pm.id}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                  <span>ID</span>
                  <span>Number</span>
                  <span>Expires</span>
                  <span>Type</span>
                  <span>Country</span>
                  <span>Card funding</span>
                  <span>Bank code</span>
                  <span>Branch code</span>
                  <span>Created at</span>
                  <span>Updated at</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                  <span>{pm.id}</span>
                  <span>•••• {pm.card_last4 || pm.bank_last4}</span>
                  <span>
                    {pm.card_exp_month}/{pm.card_exp_year}
                  </span>
                  <span>{pm.method_type || '-'}</span>
                  <span>{pm.card_country || pm.bank_country || '-'}</span>
                  <span>{pm.card_funding || '-'}</span>
                  <span>{pm.bank_code || '-'}</span>
                  <span>{pm.branch_code || '-'}</span>
                  <span>{pm.created_at ? moment(pm.created_at).format('L HH:mm:ss') : '-'}</span>
                  <span>{pm.updated_at ? moment(pm.updated_at).format('L HH:mm:ss') : '-'}</span>
                </div>
              </div>
              {pm.method_type == 'sepa_debit' && (
                <Tooltip title={pm.mandate_url ? undefined : 'No mandate stored yet'}>
                  <Button
                    size="small"
                    type="ghost"
                    icon={<Icon icon={['fas', 'arrow-up-right-from-square']} width={12} height={12} />}
                    href={pm.mandate_url || undefined}
                    target="_blank"
                    rel="noopener noreferrer"
                    disabled={!pm.mandate_url}
                    style={{ marginTop: 10 }}
                  >
                    View mandate
                    {pm.mandate_status && pm.mandate_status != 'active' ? ` (${pm.mandate_status})` : ''}
                  </Button>
                </Tooltip>
              )}
            </Collapse.Panel>
          ))}
        </Collapse>
      ) : (
        <div
          style={{
            borderTop: '1px solid #efefef',
            paddingTop: 10,
            display: 'flex',
            flexDirection: 'column',
            color: colors.red,
          }}
        >
          <span>No payment methods for this user</span>
          {!customerDetails?.customer.stripe_customer_id && (
            <span>This customer is not registered on Stripe, probably using BANK_TRANSFER</span>
          )}
          <Popconfirm
            title="Are you sure you want to send a payment method request to the customer?"
            okText="Yes"
            cancelText="No"
            onConfirm={(e) => {
              e?.stopPropagation();
              onRequestPaymentMethod();
            }}
            onCancel={(e) => e?.stopPropagation()}
          >
            <Button size="large" type="ghost" style={{ marginTop: 5 }}>
              Request payment method
            </Button>
          </Popconfirm>
        </div>
      )}
      <Modal
        className="modal-danger"
        title="Delete payment method"
        centered
        visible={deleteModalVisible}
        onOk={onConfirmDeletePaymentMethod}
        onCancel={() => {
          setDeleteModalVisible(false);
          setPaymentMethodToDelete(null);
        }}
        confirmLoading={deleteLoading}
        okText="Delete"
        okButtonProps={{ danger: true }}
      >
        <p>
          Are you sure you want to delete the payment method {paymentMethodToDelete?.label}? This will set it as deleted
          and it will no longer appear in the list.
        </p>
      </Modal>
    </div>
  );
};

export default styled(Left)`
  .one-line {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .flex-1 {
    flex: 1;
  }

  .flex-2 {
    flex: 2;
  }
`;

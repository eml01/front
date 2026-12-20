import ActionsDropdown from '@/pages/app/components/ActionsDropdown';
import ActionsDropdownItem from '@/pages/app/components/ActionsDropdownItem';
import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { IAccountingInvoice } from '@/types/super-admin/accounting/index.model';
import { handleError } from '@/utils';
import { Button, message, Modal, Select, Tooltip } from 'antd';
import { SelectValue } from 'antd/es/select';
import axios from 'axios';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import ModalLinkInvoiceToAccount from '../../components/ModalLinkInvoiceToAccount';
import ModalCreateCreditNote from './ModalCreateCreditNote';
import ModalRegisterPayment from './ModalRegisterPayment';
import ModalUpdateCompanyDetails from './ModalUpdateCompanyDetails';
import ModalUpdateStatus from './ModalUpdateStatus';

interface Props {
  className?: string;
  invoiceDetails: IAccountingInvoice | undefined;
  getInvoiceDetails: () => void;
}

const Header: React.FC<Props> = ({ className, invoiceDetails, getInvoiceDetails }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
    dispatch,
  } = useContext(AppContext);
  const history = useHistory();
  const params = new URLSearchParams(window.location.search);
  const external = params.get('external');

  const [modalCreateCreditNoteVisible, setModalCreateCreditNoteVisible] = useState(false);
  const [modalRegisterPaymentVisible, setModalRegisterPaymentVisible] = useState(false);
  const [modalUpdateStatusVisible, setModalUpdateStatusVisible] = useState(false);
  const [modalUpdateCompanyDetailsVisible, setModalUpdateCompanyDetailsVisible] = useState(false);
  const [invoiceToLink, setInvoiceToLink] = useState('');
  const [loadingSend, setLoadingSend] = useState(false);
  const [loadingDoublePayment, setLoadingDoublePayment] = useState(false);
  const [status, setStatus] = useState<string>('');

  useEffect(() => {
    if (!invoiceDetails) return;
    setStatus(invoiceDetails.status);
  }, [invoiceDetails]);

  const onSendInvoice = () => {
    setLoadingSend(true);
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/invoices${external ? '/external' : ''}/${
          invoiceDetails?.id
        }/send`,
        {},
        {
          params: {
            departmentId: activeDepartmentId,
          },
        },
      )
      .then(({ data }) => {
        message.success(`Invoice ${invoiceDetails?.invoice_id} sent to the customer`);
      })
      .catch((err) => {
        handleError(err);
      })
      .finally(() => {
        setLoadingSend(false);
      });
  };

  const onSendInvoiceToPeppol = () => {
    if (!invoiceDetails?.id) return;
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/invoices${external ? '/external' : ''}/${
          invoiceDetails.id
        }/send-peppol`,
        {},
        {
          params: {
            departmentId: activeDepartmentId,
          },
        },
      )
      .then(() => {
        message.success(`Invoice ${invoiceDetails.invoice_id} queued for Peppol`);
      })
      .catch((err) => {
        handleError(err);
      });
  };

  const onSendDoublePaymentEmail = () => {
    setLoadingDoublePayment(true);
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/invoices/${invoiceDetails?.id}/double-payment-email`,
        {},
        {
          params: {
            departmentId: activeDepartmentId,
          },
        },
      )
      .then(({ data }) => {
        message.success(`Double payment email for invoice ${invoiceDetails?.invoice_id} sent to the customer`);
      })
      .catch((err) => {
        handleError(err);
      })
      .finally(() => {
        setLoadingDoublePayment(false);
      });
  };

  const onCreateCreditNote = () => {
    setModalCreateCreditNoteVisible(true);
  };

  const onRegisterPayment = () => {
    setModalRegisterPaymentVisible(true);
  };

  const onChangeStatus = (e: SelectValue) => {
    if (!invoiceDetails) return;
    setStatus(e as string);
    if (e == 'unapproved' || e == 'approved') {
      Modal.confirm({
        title: 'Attention',
        icon: null,
        content: 'Are you sure you want to change this invoice status',
        maskClosable: true,
        okText: 'Change status',
        onCancel: () => {
          setStatus(invoiceDetails.status);
        },
        onOk: () => {
          axios
            .patch(
              `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/invoices${external ? '/external' : ''}/${
                invoiceDetails.id
              }/status`,
              {
                status: e,
              },
              {
                params: {
                  departmentId: activeDepartmentId,
                },
              },
            )
            .then(({ data }) => {
              history.push('/app/super-admin/accounting/invoices');
              message.success(`Invoice ${invoiceDetails.invoice_id} switched to ${e}`);
            })
            .catch((err) => {
              handleError(err);
            });
        },
      });
    } else {
      setModalUpdateStatusVisible(true);
    }
  };

  const onCreatePaymentIntent = () => {
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/invoices/${invoiceDetails?.id}/create-payment-intent`,
        {},
        {
          params: {
            departmentId: activeDepartmentId,
          },
        },
      )
      .then(({ data }) => {
        message.success(`Payment intent for invoice ${invoiceDetails?.invoice_id} created`);
      })
      .catch((err) => {
        handleError(err);
      });
  };

  const onWantUpdateCompanyDetails = () => {
    setModalUpdateCompanyDetailsVisible(true);
  };

  const onLinkToAccount = () => {
    setInvoiceToLink(invoiceDetails!.invoice_id);
  };

  const onDownloadPeppolXml = () => {
    if (!invoiceDetails?.id) return;

    axios
      .get(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/invoices/${invoiceDetails.id}/download-peppol-xml`,
        {
          params: {
            departmentId: activeDepartmentId,
          },
          responseType: 'blob',
        },
      )
      .then((response) => {
        const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/xml' }));
        const link = document.createElement('a');
        const disposition = response.headers['content-disposition'];
        let filename = `invoice-${invoiceDetails.invoice_id}-peppol.xml`;
        if (disposition && disposition.indexOf('filename=') !== -1) {
          const match = disposition.match(/filename="?([^"]+)"?/);
          if (match && match[1]) {
            filename = match[1];
          }
        }
        link.href = url;
        link.setAttribute('download', filename);
        document.body.appendChild(link);
        link.click();
        link.parentNode?.removeChild(link);
        window.URL.revokeObjectURL(url);
        message.success(`Peppol XML for invoice ${invoiceDetails.invoice_id} downloaded`);
      })
      .catch((err) => {
        handleError(err);
      });
  };

  // Handlers for previous/next navigation
  const handleGoToPrevious = () => {
    if (invoiceDetails && invoiceDetails.previous_invoice) {
      history.push(`/app/super-admin/accounting/invoices/${invoiceDetails.previous_invoice}`);
    }
  };

  const handleGoToNext = () => {
    if (invoiceDetails && invoiceDetails.next_invoice) {
      history.push(`/app/super-admin/accounting/invoices/${invoiceDetails.next_invoice}`);
    }
  };

  return (
    <div className={className}>
      <div>
        <h2>
          <Button type="link" onClick={() => history.goBack()}>
            <div className="left-arrow">
              <i className="icon-up-big" />
            </div>
          </Button>
          {external ? 'External invoice' : 'Invoice'} #{invoiceDetails?.invoice_id}
        </h2>
      </div>
      <div className="actions-and-arrows">
        <div className="actions">
          <Button type="primary" onClick={() => history.push('/app/super-admin/accounting/customers')}>
            Customers
          </Button>
          <Button
            type="primary"
            onClick={() => history.push('/app/super-admin/accounting/credit-notes')}
            style={{ backgroundColor: colors.lightBlack, borderColor: colors.lightBlack }}
          >
            Credit notes
          </Button>
          <Button
            type="primary"
            onClick={() => history.push('/app/super-admin/accounting/subscriptions')}
            style={{ backgroundColor: colors.purple, borderColor: colors.purple }}
          >
            Subscriptions
          </Button>
          <Select
            allowClear={true}
            showSearch
            optionFilterProp="children"
            placeholder="Status"
            filterOption={(input, option) =>
              typeof option?.children === 'string'
                ? option.children.toLowerCase().indexOf(input.toLowerCase()) >= 0
                : false
            }
            dropdownMatchSelectWidth={false}
            onChange={onChangeStatus}
            value={status}
          >
            <Select.Option key="paid" value="paid">
              PAID
            </Select.Option>
            <Select.Option key="unpaid" value="unpaid">
              UNPAID
            </Select.Option>
            <Select.Option key="payment_due" value="payment_due">
              PAYMENT DUE
            </Select.Option>
            <Select.Option key="void" value="void">
              VOIDED
            </Select.Option>
            <Select.Option key="dispute" value="dispute">
              DISPUTE
            </Select.Option>
            <Select.Option key="unapproved" value="unapproved">
              UNAPPROVED
            </Select.Option>
            <Select.Option key="approved" value="approved">
              APPROVED
            </Select.Option>
          </Select>
          <ActionsDropdown
            text="Actions"
            items={[
              <ActionsDropdownItem
                text="Link to Shyfter account"
                onClick={onLinkToAccount}
                icon="shuffle"
                hidden={!external}
              />,
              <ActionsDropdownItem
                text="Update company details"
                onClick={onWantUpdateCompanyDetails}
                icon="edit"
                hidden={!external}
              />,
              <ActionsDropdownItem
                text="Send invoice"
                onClick={onSendInvoice}
                icon="paper-plane-empty"
                modalConfirmContent="Are you sure you want to send this invoice to the customer?"
                modalConfirmOkText="Send invoice"
              />,
              <ActionsDropdownItem text="Register payment" onClick={onRegisterPayment} icon="plus" />,
              <ActionsDropdownItem
                text="Preview"
                onClick={() => {
                  window.open(invoiceDetails?.invoice_pdf || invoiceDetails?.pdf, '_blank');
                }}
                icon="download"
              />,
              <ActionsDropdownItem
                text="Send to Peppol"
                onClick={onSendInvoiceToPeppol}
                icon="globe"
                modalConfirmContent="Are you sure you want to send this invoice via Peppol?"
                modalConfirmOkText="Send to Peppol"
              />,
              <ActionsDropdownItem text="Download Peppol XML" onClick={onDownloadPeppolXml} icon="download" />,
              <ActionsDropdownItem text="Create credit note" onClick={onCreateCreditNote} icon="arrows-cw" />,
              <ActionsDropdownItem text="Send double payment" onClick={onSendDoublePaymentEmail} icon="copy" />,
              <ActionsDropdownItem
                text="Launch payment process"
                onClick={onCreatePaymentIntent}
                icon="money-1"
                danger
                modalConfirmContent="Are you sure you want to launch the payment process? This will charge the customer."
                modalConfirmOkText="Launch payment process"
                hidden={
                  !!external ||
                  (invoiceDetails?.status && !['approved', 'payment_due', 'unpaid'].includes(invoiceDetails?.status))
                }
              />,
            ]}
          />
        </div>
        <div className="arrows">
          <Tooltip title="Previous invoice">
            <Button
              onClick={handleGoToPrevious}
              type="primary"
              disabled={!invoiceDetails || !invoiceDetails.previous_invoice}
            >
              <i className="icon-angle-left" />
            </Button>
          </Tooltip>
          <Tooltip title="Next invoice">
            <Button onClick={handleGoToNext} type="primary" disabled={!invoiceDetails || !invoiceDetails.next_invoice}>
              <i className="icon-angle-right" />
            </Button>
          </Tooltip>
        </div>
      </div>
      <ModalCreateCreditNote
        invoiceDetails={invoiceDetails}
        modalCreateCreditNoteVisible={modalCreateCreditNoteVisible}
        setModalCreateCreditNoteVisible={setModalCreateCreditNoteVisible}
      />
      <ModalRegisterPayment
        invoiceDetails={invoiceDetails}
        modalRegisterPaymentVisible={modalRegisterPaymentVisible}
        setModalRegisterPaymentVisible={setModalRegisterPaymentVisible}
        getInvoiceDetails={getInvoiceDetails}
      />
      <ModalUpdateStatus
        invoiceDetails={invoiceDetails}
        modalUpdateStatusVisible={modalUpdateStatusVisible}
        setModalUpdateStatusVisible={setModalUpdateStatusVisible}
        getInvoiceDetails={getInvoiceDetails}
        status={status}
        setStatus={setStatus}
      />
      <ModalUpdateCompanyDetails
        invoiceDetails={invoiceDetails}
        getInvoiceDetails={getInvoiceDetails}
        modalUpdateCompanyDetailsVisible={modalUpdateCompanyDetailsVisible}
        setModalUpdateCompanyDetailsVisible={setModalUpdateCompanyDetailsVisible}
      />
      {invoiceDetails && invoiceToLink !== '' && (
        <ModalLinkInvoiceToAccount
          invoiceToLinkToAccount={invoiceDetails.invoice_id}
          setInvoiceToLinkToAccount={setInvoiceToLink}
          onSuccess={() => {
            history.push(`/app/super-admin/accounting/invoices/${invoiceDetails.id}`);
          }}
        />
      )}
    </div>
  );
};

export default styled(Header)`
  padding: 20px;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;

  h2 {
    font-weight: bold;
    display: flex;
    align-items: center;
    gap: 5px;

    span {
      color: ${colors.green};
    }
  }

  .left-arrow {
    transform: rotate(-90deg) !important;
  }

  .bottom {
    display: flex;
    align-items: flex-start;
    gap: 10px;
  }

  .info {
    display: flex;
    flex-direction: column;
  }

  .actions-and-arrows {
    display: flex;
    align-items: center;
    gap: 16px;
  }

  .actions {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .arrows {
    display: flex;
    align-items: center;
    gap: 6px;
  }
`;

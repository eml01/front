import ActionsDropdown from '@/pages/app/components/ActionsDropdown';
import ActionsDropdownItem from '@/pages/app/components/ActionsDropdownItem';
import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { IAccountingInvoice } from '@/types/super-admin/accounting/index.model';
import { handleError } from '@/utils';
import { Button, message, Modal, Select } from 'antd';
import { SelectValue } from 'antd/es/select';
import axios from 'axios';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';

interface Props {
  className?: string;
  invoiceDetails: IAccountingInvoice | undefined;
  getInvoiceDetails: () => void;
}

const PartnerInvoiceHeader: React.FC<Props> = ({ className, invoiceDetails, getInvoiceDetails }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);
  const history = useHistory();

  const [status, setStatus] = useState<string>('');

  useEffect(() => {
    if (!invoiceDetails) return;
    setStatus(invoiceDetails.status);
  }, [invoiceDetails]);

  const onChangeStatus = (e: SelectValue) => {
    if (!invoiceDetails) return;
    setStatus(e as string);
    Modal.confirm({
      title: 'Attention',
      icon: null,
      content: 'Are you sure you want to change this invoice status?',
      maskClosable: true,
      okText: 'Change status',
      onCancel: () => {
        setStatus(invoiceDetails.status);
      },
      onOk: () => {
        axios
          .patch(
            `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/partner-invoices/${invoiceDetails.id}/status`,
            {
              status: e,
            },
            {
              params: {
                departmentId: activeDepartmentId,
              },
            },
          )
          .then(() => {
            history.push('/app/super-admin/accounting/partner-invoices');
            message.success(`Partner invoice ${invoiceDetails.invoice_id} switched to ${e}`);
          })
          .catch((err) => {
            handleError(err);
          });
      },
    });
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
          Partner Invoice #{invoiceDetails?.invoice_id}
        </h2>
      </div>
      <div className="actions">
        <Button type="primary" onClick={() => history.push('/app/super-admin/accounting/customers')}>
          Customers
        </Button>
        <Button
          type="primary"
          onClick={() => history.push('/app/super-admin/accounting/invoices')}
          style={{ backgroundColor: colors.orange, borderColor: colors.orange }}
        >
          Invoices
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
          <Select.Option key="approved" value="approved">
            APPROVED
          </Select.Option>
          <Select.Option key="paid" value="paid">
            PAID
          </Select.Option>
          <Select.Option key="void" value="void">
            VOIDED
          </Select.Option>
        </Select>
        <ActionsDropdown
          text="Actions"
          items={[
            <ActionsDropdownItem
              text="Preview PDF"
              onClick={() => {
                window.open(invoiceDetails?.invoice_pdf || invoiceDetails?.pdf, '_blank');
              }}
              icon="download"
            />,
          ]}
        />
      </div>
    </div>
  );
};

export default styled(PartnerInvoiceHeader)`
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

  .actions {
    display: flex;
    align-items: center;
    gap: 10px;
  }
`;

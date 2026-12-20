import ActionsDropdown from '@/pages/app/components/ActionsDropdown';
import ActionsDropdownItem from '@/pages/app/components/ActionsDropdownItem';
import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { IAccountingCreditNote } from '@/types/super-admin/accounting/index.model';
import { handleError } from '@/utils';
import { Button, message } from 'antd';
import axios from 'axios';
import React, { useContext, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import ModalRegisterPayment from './ModalRegisterPayment';

interface Props {
  className?: string;
  creditNoteDetails: IAccountingCreditNote | undefined;
  getCreditNoteDetails: () => void;
}

const Header: React.FC<Props> = ({ className, creditNoteDetails, getCreditNoteDetails }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
    dispatch,
  } = useContext(AppContext);
  const history = useHistory();

  const [modalRegisterPaymentVisible, setModalRegisterPaymentVisible] = useState(false);
  const [loadingSend, setLoadingSend] = useState(false);

  const onSendCreditNote = () => {
    setLoadingSend(true);
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/credit-notes/${creditNoteDetails?.id}/send`,
        {},
        {
          params: {
            departmentId: activeDepartmentId,
          },
        },
      )
      .then(({ data }) => {
        message.success(`Credit note ${creditNoteDetails?.credit_note_id} sent to the customer`);
      })
      .catch((err) => {
        handleError(err);
      })
      .finally(() => {
        setLoadingSend(false);
      });
  };

  const onRegisterPayment = () => {
    setModalRegisterPaymentVisible(true);
  };

  const onSendCreditNoteToPeppol = () => {
    if (!creditNoteDetails?.id) return;
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/credit-notes/${creditNoteDetails.id}/send-peppol`,
        {},
        {
          params: {
            departmentId: activeDepartmentId,
          },
        },
      )
      .then(() => {
        message.success(`Credit note ${creditNoteDetails.credit_note_id} queued for Peppol`);
      })
      .catch((err) => {
        handleError(err);
      });
  };

  const onRefundCreditNote = () => {
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/credit-notes/${creditNoteDetails?.id}/refund`,
        {},
        {
          params: {
            departmentId: activeDepartmentId,
          },
        },
      )
      .then(({ data }) => {
        message.success(`Credit note ${creditNoteDetails?.credit_note_id} refunded`);
      })
      .catch((err) => {
        handleError(err);
      })
      .finally(() => {
        setLoadingSend(false);
      });
  };

  const onDownloadPeppolXml = () => {
    if (!creditNoteDetails?.id) return;

    axios
      .get(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/credit-notes/${creditNoteDetails.id}/download-peppol-xml`,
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
        let filename = `creditnote-${creditNoteDetails.credit_note_id}-peppol.xml`;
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
        message.success(`Peppol XML for credit note ${creditNoteDetails.credit_note_id} downloaded`);
      })
      .catch((err) => {
        handleError(err);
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
          Credit note #{creditNoteDetails?.credit_note_id}
        </h2>
      </div>
      <div className="actions">
        <ActionsDropdown
          text="Actions"
          items={[
            <ActionsDropdownItem
              text="Send credit note"
              onClick={onSendCreditNote}
              icon="paper-plane-empty"
              modalConfirmContent="Are you sure you want to send this credit note to the customer?"
              modalConfirmOkText="Send credit note"
            />,
            <ActionsDropdownItem text="Register refund" onClick={onRegisterPayment} icon="plus" />,
            <ActionsDropdownItem
              text="Preview"
              onClick={() => {
                window.open(creditNoteDetails?.credit_note_pdf, '_blank');
              }}
              icon="download"
            />,
            <ActionsDropdownItem
              text="Send to Peppol"
              onClick={onSendCreditNoteToPeppol}
              icon="globe"
              modalConfirmContent="Are you sure you want to send this credit note via Peppol?"
              modalConfirmOkText="Send to Peppol"
            />,
            <ActionsDropdownItem text="Download Peppol XML" onClick={onDownloadPeppolXml} icon="download" />,
            <ActionsDropdownItem
              text="Refund"
              danger
              onClick={onRefundCreditNote}
              icon="money-1"
              modalConfirmContent="Are you sure you want to refund this credit note?"
              modalConfirmOkText="Refund"
            />,
          ]}
        />
      </div>
      <ModalRegisterPayment
        creditNoteDetails={creditNoteDetails}
        modalRegisterPaymentVisible={modalRegisterPaymentVisible}
        setModalRegisterPaymentVisible={setModalRegisterPaymentVisible}
        getCreditNoteDetails={getCreditNoteDetails}
      />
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

  .actions {
    display: flex;
    align-items: center;
    gap: 10px;
  }
`;

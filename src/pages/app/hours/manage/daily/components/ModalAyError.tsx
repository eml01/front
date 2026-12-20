import AppContext from '@/pages/app/context';
import { Modal } from 'antd';
import React, { Dispatch, useContext } from 'react';
import { useTranslation } from 'react-i18next';
import { useDispatch } from 'react-redux';
import styled from 'styled-components';
import { getAyErrorTranslationKey } from '@/utils/ayErrorMapping';
import { ActionType } from '../../redux/actions';

interface Props {
  className?: string;
  errors: Record<string, string>;
  visible: boolean;
}

const ModalAyError: React.FC<Props> = ({ className, errors, visible }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
    dispatch,
  } = useContext(AppContext);
  const hoursDispatch: Dispatch<ActionType> = useDispatch();

  const onCancel = () => {
    hoursDispatch({
      type: 'SET_AY_ERRORS',
      payload: null,
    });
  };

  if (!errors) return <></>;

  return (
    <Modal
      className={`${className} modal-danger`}
      title={t('USERS.AY_SYNC_ERRORS')}
      visible={visible}
      onCancel={onCancel}
      onOk={onCancel}
      cancelButtonProps={{ style: { display: 'none' } }}
    >
      <div className="ay-contact-info">
        <p>
          {t('GLOBAL.AY_ERROR_CONTACT_MESSAGE')}
        </p>
        <p>
          <a href="mailto:payroll@absoluteyou.be">payroll@absoluteyou.be</a>
        </p>
        <p>
          {'Tel: '}<a href="tel:051403150">051 40 31 50</a>
        </p>
        <p className="ay-pdf-hint">
          {t('GLOBAL.AY_ERROR_PDF_HINT')}
        </p>
      </div>
      <div className="errors">
        <p className="errors-title">{t('GLOBAL.AY_ERROR_DETAILS')}</p>
        {Object.values(errors).map((error, index) => {
          const rawError = String(error);
          const translationKey = getAyErrorTranslationKey(rawError);
          return (
            <span key={index}>- {translationKey ? t(translationKey) : rawError}</span>
          );
        })}
      </div>
    </Modal>
  );
};

export default styled(ModalAyError)`
  .ant-modal-header {
    text-align: center;
  }

  .ay-contact-info {
    background: #fff3e0;
    border: 1px solid #ffb74d;
    border-radius: 4px;
    padding: 16px;
    margin-bottom: 16px;
    text-align: center;

    p:first-child {
      font-size: 15px;
      font-weight: 600;
      margin-bottom: 8px;
    }

    a {
      font-weight: 600;
    }

    .ay-pdf-hint {
      font-style: italic;
      margin-top: 8px;
      margin-bottom: 0;
    }
  }

  .errors {
    display: flex;
    flex-direction: column;

    .errors-title {
      font-weight: 600;
      margin-bottom: 4px;
    }
  }
`;

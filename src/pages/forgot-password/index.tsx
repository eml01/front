import { withQuote } from '@/hoc/withQuote';
import Colors from '@/styles/colors';
import { handleError } from '@/utils';
import { Button, Form, Input, message } from 'antd';
import axios from 'axios';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useHistory, useLocation } from 'react-router-dom';
import styled from 'styled-components';
import CodeInput from './CodeInput';

interface Props {
  className?: string;
  quote?: {
    quote: string;
    author: string;
  };
}

const CODE_LENGTH = 6;

/*
 * Forgot password through API v4, by code rather than by link: the address, then the six digits
 * mailed to it, on this page; the code is traded for the reset token the link used to carry, and
 * /change-password sets the new password with it, as it did for the link. An address the backend
 * does not know gets the same answer as one it does, so the code step says « if an account uses
 * this address ».
 */
const ForgotPasswordPage: React.FC<Props> = ({ quote }) => {
  const location = useLocation();
  const history = useHistory();
  const [isLoading, setIsLoading] = useState(false);
  const { email } = (location?.state as any) || { email: '' };
  const [form] = Form.useForm();
  const [backgroundImageLink, setBackgroundImageLink] = useState<string>('');
  const { i18n, t } = useTranslation(undefined, { useSuspense: false });
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [resent, setResent] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);

  useEffect(() => {
    const random = Math.floor(Math.random() * 2 + 1);
    setBackgroundImageLink(`${process.env.PUBLIC_URL}/img/image-login-${random}.jpg`);
  }, []);

  const headers = { 'X-Locale': i18n.language };

  // A 429 is the throttle (three codes a minute): say so rather than a general error.
  const reportFailure = (error: any) => {
    if (error?.response?.status === 429) {
      message.error(t('FORGOT_PASSWORD.TOO_MANY_REQUESTS'));
      return;
    }
    handleError(error);
  };

  const requestCode = (address: string) =>
    axios.post(`${process.env.REACT_APP_API_URL_V4}/forgot-password/code`, { email: address }, { headers });

  const onFinish = (values: any) => {
    const address = String(values.email).trim();
    setIsLoading(true);
    requestCode(address)
      .then(() => {
        setIsLoading(false);
        setSentTo(address);
      })
      .catch((error) => {
        setIsLoading(false);
        reportFailure(error);
      });
  };

  const verify = (digits: string) => {
    if (sentTo === null || isVerifying || digits.length !== CODE_LENGTH) {
      return;
    }
    setIsVerifying(true);
    setCodeError(null);
    setResent(false);
    axios
      .post(
        `${process.env.REACT_APP_API_URL_V4}/forgot-password/verify-code`,
        { email: sentTo, code: digits },
        { headers },
      )
      .then((response) => {
        setIsVerifying(false);
        // In the history state, not in the URL: the token sets a password.
        history.push('/change-password', { token: response?.data?.token });
      })
      .catch((error) => {
        setIsVerifying(false);
        // A wrong, stale or worn-out code all answer the same 422.
        if (error?.response?.status === 422) {
          setCodeError(t('FORGOT_PASSWORD.CODE_INVALID'));
          return;
        }
        reportFailure(error);
      });
  };

  const onCodeChange = (digits: string) => {
    setCode(digits);
    // The sixth digit submits on its own, a pasted or autofilled code included.
    if (digits.length === CODE_LENGTH && digits !== code) {
      verify(digits);
    }
  };

  const resend = () => {
    if (sentTo === null) {
      return;
    }
    setIsResending(true);
    setCodeError(null);
    setResent(false);
    requestCode(sentTo)
      .then(() => {
        setIsResending(false);
        setResent(true);
        setCode('');
      })
      .catch((error) => {
        setIsResending(false);
        reportFailure(error);
      });
  };

  return (
    <div className="dual-page">
      <div className="left" style={{ backgroundImage: `url("${backgroundImageLink}")` }}>
        <h2>{quote?.quote}</h2>
        <i>{quote?.author}</i>
      </div>
      <div className="right">
        {sentTo === null ? (
          <Form form={form} size="large" layout="vertical" onFinish={onFinish}>
            <h1>{t('FORGOT_PASSWORD.TITLE')}</h1>
            <p>{t('FORGOT_PASSWORD.DESCRIPTION')}</p>
            <div className="fields">
              <Form.Item
                label={t('GLOBAL.EMAIL')}
                name="email"
                rules={[{ required: true, message: t('FORMS.EMAIL_ERROR') }]}
                initialValue={email}
              >
                <Input size="large" prefix={<i className="icon-user"></i>} placeholder={t('GLOBAL.EMAIL')} />
              </Form.Item>
            </div>
            <Form.Item>
              <Button size="large" type="primary" htmlType="submit" className="login-form-button" loading={isLoading}>
                {t('FORGOT_PASSWORD.SEND_CODE')}
              </Button>
            </Form.Item>
            <Link to={`/login`}>{`< ${t('GLOBAL.BACK')}`}</Link>
          </Form>
        ) : (
          <CodeStep
            onSubmit={(event) => {
              event.preventDefault();
              verify(code);
            }}
          >
            <h1>{t('FORGOT_PASSWORD.CODE_TITLE')}</h1>
            <p>
              {t('FORGOT_PASSWORD.CODE_SENT_IF_ACCOUNT')} <strong>{sentTo}</strong>
            </p>
            <p className="hint">{t('FORGOT_PASSWORD.CODE_EXPIRES')}</p>
            <label>{t('FORGOT_PASSWORD.CODE_LABEL')}</label>
            <CodeInput
              label={t('FORGOT_PASSWORD.CODE_LABEL')}
              value={code}
              onChange={onCodeChange}
              length={CODE_LENGTH}
              invalid={codeError !== null}
            />
            {codeError !== null && <div className="feedback error">{codeError}</div>}
            {resent && <div className="feedback">{t('FORGOT_PASSWORD.CODE_RESENT')}</div>}
            <Button
              size="large"
              type="primary"
              htmlType="submit"
              className="login-form-button"
              loading={isVerifying}
              disabled={code.length !== CODE_LENGTH}
            >
              {t('FORGOT_PASSWORD.VERIFY_CODE')}
            </Button>
            <p className="resend">
              {t('FORGOT_PASSWORD.NO_CODE')}{' '}
              <Button type="link" onClick={resend} loading={isResending}>
                {t('FORGOT_PASSWORD.RESEND_CODE')}
              </Button>
            </p>
            <Link to={`/login`}>{`< ${t('GLOBAL.BACK')}`}</Link>
          </CodeStep>
        )}
      </div>
    </div>
  );
};

/** The code step, in the email form's place and on its geometry (see the global .dual-page form). */
const CodeStep = styled.form`
  p strong {
    color: ${Colors.blue};
    word-break: break-all;
  }

  .hint {
    font-size: 14px;
  }

  label {
    display: block;
    margin: 24px 0 10px;
    font-weight: bold;
    font-size: 16px;
  }

  .feedback {
    width: 100%;
    margin-top: 8px;
    text-align: left;

    &.error {
      color: ${Colors.red};
    }
  }

  .ant-btn-lg {
    width: 100%;
    margin: 16px 0 5px;
  }

  .resend {
    padding: 4px 0 8px;

    .ant-btn-link {
      padding: 0;
      height: auto;
    }
  }
`;

const ForgotPasswordPageStyled = styled(ForgotPasswordPage)`
  min-height: 400px;
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #56ab2f; /* fallback for old browsers */
  background: -webkit-linear-gradient(to right, #00a651, #2ad27c); /* Chrome 10-25, Safari 5.1-6 */
  background: linear-gradient(
    to right,
    #00a651,
    #2ad27c
  ); /* W3C, IE 10+/ Edge, Firefox 16+, Chrome 26+, Opera 12+, Safari 7+ */

  form {
    padding: 35px;
    border-radius: 5px;
    background: white;
    box-shadow: 0 0px 20px rgba(0, 0, 0, 0.2);
    width: 100%;
    max-width: 500px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;

    p {
      padding-bottom: 20px;
    }

    header {
      img {
        max-width: 150px;
        width: 100%;
      }
      padding-bottom: 25px;
    }

    .ant-form-item {
      margin-bottom: 5px;
      width: 100%;
    }

    .ant-btn-lg {
      width: 100%;
      margin: 10px 0 5px;
    }

    a {
      color: ${Colors.grey};
    }
  }
`;

const ForgotPasswordPageWithQuotes: React.FC = () => {
  const Component = withQuote(ForgotPasswordPageStyled);
  return <Component />;
};

export default ForgotPasswordPageWithQuotes;

import ContainerView from '@/layouts/ContainerView';
import TableView from '@/layouts/TableView';
import { CopyOutlined } from '@ant-design/icons';
import { Button, Divider, Form, Input, message, Space } from 'antd';
import Axios from 'axios';
import jwt_decode from 'jwt-decode';
import React, { useEffect, useState } from 'react';
import { CopyToClipboard } from 'react-copy-to-clipboard';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import styled from 'styled-components';

interface Props {
  className?: string;
}

const AppSuperAdminImpersonatePage: React.FC<Props> = ({ className }) => {
  const { search } = useLocation();
  const query = new URLSearchParams(search);
  const [form] = Form.useForm();
  const [loading, setLoading] = useState<boolean>(false);
  const { i18n } = useTranslation(undefined, { useSuspense: false });
  const [email, setEmail] = useState<string>('');
  useEffect(() => {
    const emailFromQuery = query.get('email');
    if (emailFromQuery) {
      form.setFieldsValue({
        email: emailFromQuery,
      });
      setEmail(emailFromQuery);
    }
  }, [query]);

  const goToMobile = (token: string) => {
    window.localStorage.setItem('impersonateToken', token);
    const mobileUrl = new URL(process.env.REACT_APP_MOBILE_URL!);
    mobileUrl.searchParams.set('impersonateToken', token);
    window.open(mobileUrl.toString(), '_blank');
  };

  const fetchTokenAndGo = (target: 'web' | 'mobile') => {
    form.validateFields().then((values: any) => {
      setLoading(true);
      Axios.get(`${process.env.REACT_APP_API_URL}/v3/operations/impersonate`, {
        params: { ...values },
        headers: { 'X-Locale': i18n.language },
      })
        .then(({ data }) => {
          const token = data.token as string;
          setLoading(false);
          const decoded = jwt_decode(token) as { user?: { role?: string } };
          const role = decoded.user?.role;

          if (role === 'USER') {
            goToMobile(token);
            return;
          }

          if (target === 'web') {
            const w = window.open('/');
            w?.sessionStorage.setItem('impersonateToken', token);
          } else {
            goToMobile(token);
          }
        })
        .catch((error) => {
          if (error.response?.status === 422) {
            message.error(error.response?.data?.message);
            form.setFields(
              Object.entries((error.response?.data?.errors as any[]) || []).map((x) => ({ name: x[0], errors: x[1] })),
            );
          } else {
            message.error("Une erreur s'est produite lors de la récupération du token");
          }
          setLoading(false);
        });
    });
  };

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value);
  };

  return (
    <ContainerView>
      <TableView className={className}>
        <header>
          <h2>Impersonate</h2>
        </header>
        <Form layout="vertical" size="large" form={form}>
          <Form.Item label="Email" name="email" rules={[{ required: true }]}>
            <Input
              placeholder="Email"
              value={email}
              onChange={handleEmailChange}
              addonAfter={
                <CopyToClipboard
                  text={`${process.env.REACT_APP_APP_URL}/impersonate?email=${email}`}
                  onCopy={() => message.success('Copied to clipboard!')}
                >
                  <Button type="link" icon={<CopyOutlined />} />
                </CopyToClipboard>
              }
            />
          </Form.Item>
          <Divider />
          <Form.Item>
            <Space>
              <Button type="primary" loading={loading} onClick={() => fetchTokenAndGo('web')}>
                Web
              </Button>
              <Button loading={loading} onClick={() => fetchTokenAndGo('mobile')}>
                Mobile
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </TableView>
    </ContainerView>
  );
};

export default styled(AppSuperAdminImpersonatePage)`
  form {
    padding: 0 20px 20px;
  }
`;

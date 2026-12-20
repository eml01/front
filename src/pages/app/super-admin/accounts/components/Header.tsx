import ModalDepartmentsPosition from '@/pages/app/super-admin/accounts/components/ModalDepartmentsPosition';
import colors from '@/styles/colors';
import { IAccountManager } from '@/types/account-manager.model';
import { ACCOUNT_TYPES_FINANCES, ACCOUNT_TYPES_ONBOARDING, ACCOUNT_TYPES_OTHERS } from '@/types/account.model';
import { ICustomerSuccess } from '@/types/super-admin/ICustomerSucess.model';
import { handleError } from '@/utils';
import { Button, Form, Input, Select, Space } from 'antd';
import axios from 'axios';
import { debounce } from 'lodash';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { GetAccountsParams } from '../api';

interface Props {
  className?: string;
  disabled: boolean;
  params: GetAccountsParams;
  onParamsChange: (partial: Partial<GetAccountsParams>) => void;
  setShowModalNewAccount: React.Dispatch<React.SetStateAction<boolean>>;
  setShowModalInvoiceCheck: React.Dispatch<React.SetStateAction<boolean>>;
}

const { Option } = Select;

const Header: React.FC<Props> = ({
  className,
  disabled,
  params,
  onParamsChange,
  setShowModalNewAccount,
  setShowModalInvoiceCheck,
}) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const [accountManagers, setAccountManagers] = useState<IAccountManager[]>([]);
  const [customerSuccess, setCustomerSuccess] = useState<ICustomerSuccess[]>([]);
  const [hrPartnersList, setHrPartnersList] = useState<any[]>([]);
  const [loadingHrPartnersList, setLoadingHrPartnersList] = useState<boolean>(false);
  const [salesPartnersList, setSalesPartnersList] = useState<{ id: number; name: string }[]>([]);
  const [loadingSalesPartners, setLoadingSalesPartners] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [departmentModalVisible, setDepartmentModalVisible] = useState(false);
  const [localSearch, setLocalSearch] = useState<string>(params.q ?? '');

  useEffect(() => {
    setAccountManagers([]);
    setLoading(true);
    getHrPartnersList();
    getSalesPartnersList();
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/operations/sales`)
      .then(({ data }) => {
        setAccountManagers(data);
        setLoading(false);
      })
      .catch((error) => {
        console.log(error);
        setLoading(false);
      });

    setCustomerSuccess([]);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/operations/cx`)
      .then(({ data }) => {
        setCustomerSuccess(data);
        setLoading(false);
      })
      .catch((error) => {
        console.log(error);
        setLoading(false);
      });
  }, []);

  const getHrPartnersList = () => {
    setLoadingHrPartnersList(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/super-admin/hrPartners`)
      .then(({ data }) => {
        setHrPartnersList(data);
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoadingHrPartnersList(false);
      });
  };

  const getSalesPartnersList = () => {
    setLoadingSalesPartners(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/partners`)
      .then(({ data }) => {
        setSalesPartnersList(data.partners || []);
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoadingSalesPartners(false);
      });
  };

  const debouncedSearch = useMemo(
    () =>
      debounce((value: string) => {
        onParamsChange({ q: value || undefined });
      }, 500),
    [onParamsChange],
  );

  useEffect(() => {
    return () => {
      debouncedSearch.cancel();
    };
  }, [debouncedSearch]);

  const onSearchChange = useCallback(
    (value: string) => {
      setLocalSearch(value);
      debouncedSearch(value);
    },
    [debouncedSearch],
  );

  return (
    <div className={className}>
      <div className="top">
        <h2>Comptes</h2>
        <div className="actions">
          <Button onClick={() => setDepartmentModalVisible(true)}>Departments Map</Button>
          <Button
            type="primary"
            style={{
              backgroundColor: colors.blueLightPastel,
              borderColor: colors.blueLightPastel,
            }}
            onClick={() => setShowModalInvoiceCheck(true)}
          >
            Vérification factures
          </Button>
          <Button
            type="primary"
            onClick={() => {
              setShowModalNewAccount(true);
            }}
            className="add"
          >
            Ajouter
          </Button>
        </div>
      </div>
      <header className="header" style={{ marginTop: 15 }}>
        <div className="left">
          <Space>
            <Input
              allowClear
              placeholder={t('GLOBAL.SEARCH')}
              suffix={<i className="icon-search"></i>}
              value={localSearch}
              onChange={(e) => onSearchChange(e.target.value)}
              className="input"
            />
            <Form.Item noStyle>
              <Select
                allowClear={true}
                loading={loading}
                getPopupContainer={(trigger) => trigger}
                placeholder="Choisir account manager"
                onChange={(value: string) => {
                  onParamsChange({ accountManagerId: value || undefined });
                }}
                className="account-manager"
                value={params.accountManagerId || undefined}
              >
                <Option key="NONE" value="NONE">
                  Aucun account manager
                </Option>
                {accountManagers.map((accountManager) => {
                  const { displayName, id } = accountManager;
                  return (
                    <Option key={id} value={id}>
                      {displayName}
                    </Option>
                  );
                })}
              </Select>
            </Form.Item>
            <Form.Item noStyle>
              <Select
                mode="multiple"
                allowClear={true}
                loading={loading}
                getPopupContainer={(trigger) => trigger}
                placeholder="Choisir customer success"
                onChange={(values: string[]) => {
                  onParamsChange({ customerSuccessIds: values.length > 0 ? values : undefined });
                }}
                className="customer-success"
                value={params.customerSuccessIds ?? []}
                maxTagCount={2}
              >
                <Option key="NONE" value="NONE">
                  Aucun customer success
                </Option>
                {customerSuccess.map((cs) => {
                  const { displayName, id } = cs;
                  return (
                    <Option key={id} value={id}>
                      {displayName}
                    </Option>
                  );
                })}
              </Select>
            </Form.Item>
            <Form.Item noStyle>
              <Select
                mode="multiple"
                allowClear
                placeholder="Choisir des types de comptes"
                value={params.accountTypes ?? []}
                onChange={(value: string[]) => {
                  onParamsChange({ accountTypes: value.length > 0 ? value : undefined });
                }}
                className="user-types"
              >
                <Select.OptGroup key="Onboarding">
                  {ACCOUNT_TYPES_ONBOARDING.map((ACCOUNT_TYPE) => {
                    const { text, value } = ACCOUNT_TYPE;
                    return (
                      <Option key={value} value={value}>
                        {text}
                      </Option>
                    );
                  })}
                </Select.OptGroup>
                <Select.OptGroup key="Others">
                  {ACCOUNT_TYPES_OTHERS.map((ACCOUNT_TYPE) => {
                    const { text, value } = ACCOUNT_TYPE;
                    return (
                      <Option key={value} value={value}>
                        {text}
                      </Option>
                    );
                  })}
                  {ACCOUNT_TYPES_FINANCES.map((ACCOUNT_TYPE) => {
                    const { text, value } = ACCOUNT_TYPE;
                    return (
                      <Option key={value} value={value}>
                        {text}
                      </Option>
                    );
                  })}
                </Select.OptGroup>
              </Select>
            </Form.Item>
            <Form.Item noStyle>
              <Select
                allowClear={true}
                loading={loadingHrPartnersList}
                disabled={loadingHrPartnersList}
                getPopupContainer={(trigger) => trigger}
                placeholder="Choisir un SocSec"
                className="soc-sec"
                dropdownMatchSelectWidth={false}
                onChange={(value: string) => {
                  onParamsChange({ hrPartnerId: value || undefined });
                }}
                value={params.hrPartnerId || undefined}
              >
                {hrPartnersList.map((partner) => {
                  const { id, name } = partner;
                  return (
                    <Option key={String(id)} value={String(id)}>
                      {name}
                    </Option>
                  );
                })}
              </Select>
            </Form.Item>
            <Form.Item noStyle>
              <Select
                mode="multiple"
                allowClear={true}
                loading={loadingSalesPartners}
                disabled={loadingSalesPartners}
                getPopupContainer={(trigger) => trigger}
                placeholder="Partners"
                dropdownMatchSelectWidth={false}
                onChange={(values: string[]) => {
                  onParamsChange({ salesPartnerIds: values.length > 0 ? values : undefined });
                }}
                value={params.salesPartnerIds ?? []}
                style={{ minWidth: 150 }}
                maxTagCount={2}
              >
                {salesPartnersList.map((partner) => (
                  <Option key={String(partner.id)} value={String(partner.id)}>
                    {partner.name}
                  </Option>
                ))}
              </Select>
            </Form.Item>
          </Space>
        </div>
      </header>
      <ModalDepartmentsPosition visible={departmentModalVisible} onClose={() => setDepartmentModalVisible(false)} />
    </div>
  );
};

export default styled(Header)`
  padding: 15px;

  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;

    .actions {
      display: flex;
      gap: 10px;
    }
  }

  .header {
    display: flex;
  }

  .left {
    .ant-space {
      .ant-space-item {
        .input {
          width: 190px;
        }

        .account-manager,
        .customer-success {
          width: 250px;
        }

        .user-types {
          width: 250px;
        }
      }
    }
  }

  .right {
    .add {
      width: 160px;
    }
  }

  @media screen and (max-width: 900px) {
    flex-direction: column;
    gap: 15px;

    .left {
      .ant-space {
        width: 100%;
        flex-direction: column;
        align-items: flex-start;

        .ant-space-item {
          width: 100%;

          .input,
          .account-manager,
          .customer-success,
          .user-types {
            width: 100%;
          }
        }
      }
    }

    .right {
      .actions {
        button {
          margin: 0 !important;
        }
      }

      .add {
        width: 100%;
      }
    }
  }
`;

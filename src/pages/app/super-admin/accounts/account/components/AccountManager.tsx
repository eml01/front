import { useWindowSize } from '@/hooks/use-window-size';
import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { IAccountManager } from '@/types/account-manager.model';
import { ICustomerSuccess } from '@/types/super-admin/ICustomerSucess.model';
import { handleError } from '@/utils';
import { Form, FormInstance, InputNumber, Select } from 'antd';
import axios from 'axios';
import React, { useCallback, useContext, useEffect, useRef, useState } from 'react';
import styled from 'styled-components';

const { Option } = Select;

interface Props {
  className?: string;
  form: FormInstance<any>;
  currentSettings: any;
  setCurrentSettings: React.Dispatch<React.SetStateAction<any>>;
  setFormHasChanged: React.Dispatch<React.SetStateAction<boolean>>;
  isCreateMode?: boolean;
}

const AccountManager: React.FC<Props> = ({
  className,
  form,
  currentSettings,
  setCurrentSettings,
  setFormHasChanged,
  isCreateMode = false,
}) => {
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);
  const [accountManagers, setAccountManagers] = useState<IAccountManager[]>([]);
  const [customerSuccess, setCustomerSuccess] = useState<ICustomerSuccess[]>([]);
  const [partners, setPartners] = useState<any[]>([]);
  const [contacts, setContacts] = useState<any[]>([]);
  const [loadingContacts, setLoadingContacts] = useState<boolean>(false);
  const [companies, setCompanies] = useState<any[]>([]);
  const [loadingCompanies, setLoadingCompanies] = useState<boolean>(false);
  const [deals, setDeals] = useState<any[]>([]);
  const [loadingDeals, setLoadingDeals] = useState<boolean>(false);
  const { windowSize } = useWindowSize();
  const contactsRef = useRef<any>();
  const companiesRef = useRef<any>();
  const dealsRef = useRef<any>();

  const [isContactDropdownOpen, setIsContactDropdownOpen] = useState(false);
  const [isCompanyDropdownOpen, setIsCompanyDropdownOpen] = useState(false);
  const [isDealDropdownOpen, setIsDealDropdownOpen] = useState(false);

  const [isContactDropdownVisible, setIsContactDropdownVisible] = useState(false);
  const [isCompanyDropdownVisible, setIsCompanyDropdownVisible] = useState(false);
  const [isDealDropdownVisible, setIsDealDropdownVisible] = useState(false);

  // Handlers for clearing Hubspot fields
  const handleClearHubspotContact = () => {
    setCurrentSettings((prev: any) => ({
      ...prev,
      hubspot_contact_url: null,
    }));
    form.setFieldsValue({ account: { ...form.getFieldValue('account'), hubspot_contact_id: null } });
    setFormHasChanged(true);
  };

  const handleClearHubspotCompany = () => {
    setCurrentSettings((prev: any) => ({
      ...prev,
      hubspot_company_url: null,
    }));
    form.setFieldsValue({ account: { ...form.getFieldValue('account'), hubspot_company_id: null } });
    setFormHasChanged(true);
  };

  const handleClearHubspotDeal = () => {
    setCurrentSettings((prev: any) => ({
      ...prev,
      hubspot_deal_url: null,
    }));
    form.setFieldsValue({ account: { ...form.getFieldValue('account'), hubspot_deal_id: null } });
    setFormHasChanged(true);
  };

  // When creating a new account with Hubspot values already prefilled (e.g. from an accepted offer),
  // show the ID inputs directly (as if the "+" toggle had been clicked) instead of the read-only link.
  const hubspotPrefillAppliedRef = useRef(false);
  useEffect(() => {
    if (!isCreateMode || hubspotPrefillAppliedRef.current) return;
    const hasContact = !!currentSettings?.hubspot_contact_url;
    const hasCompany = !!currentSettings?.hubspot_company_url;
    const hasDeal = !!currentSettings?.hubspot_deal_url;
    if (hasContact || hasCompany || hasDeal) {
      if (hasContact) setIsContactDropdownVisible(true);
      if (hasCompany) setIsCompanyDropdownVisible(true);
      if (hasDeal) setIsDealDropdownVisible(true);
      hubspotPrefillAppliedRef.current = true;
    }
  }, [isCreateMode, currentSettings]);

  useEffect(() => {
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/operations/sales`)
      .then(({ data }) => {
        setAccountManagers(data);
      })
      .catch((error) => {
        handleError(error);
      });

    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/operations/cx`)
      .then(({ data }) => {
        setCustomerSuccess(data);
      })
      .catch((error) => {
        handleError(error);
      });

    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/operations/partners`)
      .then(({ data }) => {
        setPartners(data);
      })
      .catch((error) => {
        handleError(error);
      });
  }, []);

  const isHubspotRequired = (accountType: string | undefined): boolean => {
    if (accountType === 'DEMO' || accountType === 'INACTIVE') return false;
    if (!isCreateMode && currentSettings?.accountType === 'DEMO' && accountType === 'INACTIVE') return false;
    return true;
  };

  // Force validation when currentSettings changes
  useEffect(() => {
    const accountType = form.getFieldValue('accountType');
    if (isHubspotRequired(accountType)) {
      form.validateFields([
        ['account', 'hubspot_contact_id'],
        ['account', 'hubspot_company_id'],
        ['account', 'hubspot_deal_id'],
      ]);
    }
  }, [
    currentSettings.hubspot_contact_id,
    currentSettings.hubspot_contact_url,
    currentSettings.hubspot_company_id,
    currentSettings.hubspot_company_url,
    currentSettings.hubspot_deal_id,
    currentSettings.hubspot_deal_url,
    form,
  ]);

  const handleContactsSearch = useCallback(
    (value: string) => {
      if (!value.trim()) {
        setContacts([]);
        return;
      }

      setLoadingContacts(true);
      axios
        .get(`${process.env.REACT_APP_API_URL}/v3/hubspot/searchContact`, {
          params: {
            departmentId: activeDepartmentId,
            search: value,
          },
        })
        .then(({ data }) => {
          setContacts(data.results);
          setIsContactDropdownOpen(true);
          const element = document.getElementById('account_hubspot_contact_id');
          element?.focus();
        })
        .catch((error) => {
          handleError(error);
        })
        .finally(() => {
          setLoadingContacts(false);
        });
    },
    [activeDepartmentId],
  );

  const handleCompaniesSearch = useCallback(
    (value: string) => {
      if (!value.trim()) {
        setCompanies([]);
        return;
      }

      setLoadingCompanies(true);
      axios
        .get(`${process.env.REACT_APP_API_URL}/v3/hubspot/searchCompany`, {
          params: {
            departmentId: activeDepartmentId,
            search: value,
          },
        })
        .then(({ data }) => {
          setCompanies(data.results);
          setIsCompanyDropdownOpen(true);
          const element = document.getElementById('account_hubspot_uuid');
          element?.focus();
        })
        .catch((error) => {
          handleError(error);
        })
        .finally(() => {
          setLoadingCompanies(false);
        });
    },
    [activeDepartmentId],
  );

  const handleDealsSearch = useCallback(
    (value: string) => {
      if (!value.trim()) {
        setDeals([]);
        return;
      }

      setLoadingDeals(true);
      axios
        .get(`${process.env.REACT_APP_API_URL}/v3/hubspot/searchDeal`, {
          params: {
            departmentId: activeDepartmentId,
            search: value,
          },
        })
        .then(({ data }) => {
          setDeals(data.results);
          setIsDealDropdownOpen(true);
          const element = document.getElementById('account_hubspot_deal_id');
          element?.focus();
        })
        .catch((error) => {
          handleError(error);
        })
        .finally(() => {
          setLoadingDeals(false);
        });
    },
    [activeDepartmentId],
  );

  const handleContactsSearchChange = (value: string) => {
    // No need to trigger API call on each change
    // Just set the state, and the API will be called on Enter key press
    setContacts([]);
  };

  const handleCompaniesSearchChange = (value: string) => {
    // No need to trigger API call on each change
    // Just set the state, and the API will be called on Enter key press
    setCompanies([]);
  };

  const handleDealsSearchChange = (value: string) => {
    // No need to trigger API call on each change
    // Just set the state, and the API will be called on Enter key press
    setDeals([]);
  };

  const handleKeyPress = (event: React.KeyboardEvent<HTMLDivElement>, searchHandler: (value: string) => void) => {
    if (event.key === 'Enter') {
      event.preventDefault(); // Prevent form submission
      const target = event.target as HTMLInputElement;
      searchHandler(target.value.trim());
    }
  };

  // Refocus on the Select after API call
  const refocusSelect = (ref: React.RefObject<any>, isOpen: boolean) => {
    if (ref.current && isOpen) {
      ref.current.focus();
    }
  };

  return (
    <div className={`${className} card-shadow`} style={{ display: 'flex', gap: 10 }}>
      <div style={{ flex: 1, display: 'flex', gap: 10 }}>
        <div style={{ flex: 1 }}>
          <Form.Item
            label={<h3>Account manager</h3>}
            name={'salesId'}
            style={{
              display: 'inline-block',
              width: '100%',
              marginBottom: 0,
            }}
            rules={[{ required: true }]}
          >
            <Select
              style={{ flex: 1 }}
              allowClear={true}
              getPopupContainer={(trigger) => trigger}
              placeholder="Choisir account manager"
            >
              {currentSettings?.salesId &&
                !accountManagers.some((m: any) => String(m.id) === String(currentSettings.salesId)) && (
                  <Option key={`inactive-${currentSettings.salesId}`} value={String(currentSettings.salesId)}>
                    {currentSettings.salesId}
                    {currentSettings.salesEmail ? ` (${currentSettings.salesEmail})` : ''}
                  </Option>
                )}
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
        </div>
        <div style={{ flex: 1 }}>
          <Form.Item
            label={<h3>Customer success</h3>}
            name={'customerSuccessId'}
            style={{
              display: 'inline-block',
              width: '100%',
              marginBottom: 0,
            }}
            rules={[{ required: true }]}
          >
            <Select
              style={{ flex: 1 }}
              allowClear={true}
              getPopupContainer={(trigger) => trigger}
              placeholder="Choisir customer success"
            >
              {customerSuccess.map((cs) => {
                const { displayName, id } = cs;
                return (
                  <Option key={id} value={id.toString()}>
                    {displayName}
                  </Option>
                );
              })}
            </Select>
          </Form.Item>
        </div>
      </div>
      <div style={{ flex: 1, display: 'flex', gap: 10, marginTop: 15 }}>
        <div style={{ flex: 1 }}>
          <Form.Item
            shouldUpdate={(prevValues, currentValues) => {
              return prevValues.accountType !== currentValues.accountType;
            }}
          >
            {({ getFieldValue }) => {
              const accountType = getFieldValue('accountType');
              const isRequired = isHubspotRequired(accountType);
              return (
                <Form.Item
                  name={['account', 'hubspot_contact_id']}
                  className="full-width-label"
                  dependencies={['accountType']}
                  required={isRequired}
                  rules={[
                    ({ getFieldValue }) => ({
                      validator(_, value) {
                        const accountType = getFieldValue('accountType');
                        if (!isHubspotRequired(accountType)) {
                          return Promise.resolve();
                        }
                        const formValue = value != null && value !== '' ? value : null;
                        const settingsValue =
                          currentSettings?.hubspot_contact_id != null && currentSettings.hubspot_contact_id !== ''
                            ? currentSettings.hubspot_contact_id
                            : null;
                        const settingsUrl =
                          currentSettings?.hubspot_contact_url != null && currentSettings.hubspot_contact_url !== ''
                            ? currentSettings.hubspot_contact_url
                            : null;
                        const hasValue = formValue != null || settingsValue != null || settingsUrl != null;
                        if (!hasValue) {
                          return Promise.reject(new Error('Hubspot contact is required'));
                        }
                        return Promise.resolve();
                      },
                    }),
                  ]}
                  label={
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        <h3 style={{ margin: 0 }}>Hubspot contact</h3>
                        {currentSettings.hubspot_contact_url && (
                          <i
                            className="icon-ok"
                            style={{
                              backgroundColor: colors.blueLightPastel,
                              color: 'white',
                              borderRadius: 50,
                              padding: '0 1px',
                              marginLeft: 5,
                            }}
                          />
                        )}
                        <i
                          className="icon-plus"
                          style={{
                            cursor: 'pointer',
                            border: '1px solid #ccc',
                            borderRadius: 50,
                            marginLeft: 5,
                            padding: '0 1px',
                          }}
                          onClick={() => {
                            setIsContactDropdownVisible((prev) => !prev);
                          }}
                        />
                      </div>
                    </div>
                  }
                  style={{
                    display: 'inline-block',
                    width: '100%',
                  }}
                >
                  {isContactDropdownVisible ? (
                    <InputNumber minLength={5} placeholder="Contact ID" style={{ width: '100%' }} />
                  ) : (
                    <span style={{ display: 'flex', alignItems: 'center' }}>
                      <a
                        href={currentSettings.hubspot_contact_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ background: '#EFEFEF', padding: '5px 10px', margin: 0, borderRadius: 8 }}
                      >
                        {currentSettings.hubspot_contact_url
                          ? currentSettings.hubspot_contact_url.split('/').pop()
                          : 'N/A'}
                      </a>
                      {currentSettings.hubspot_contact_url && (
                        <i className="icon-cancel" onClick={handleClearHubspotContact} />
                      )}
                    </span>
                  )}
                </Form.Item>
              );
            }}
          </Form.Item>
        </div>
        <div style={{ flex: 1 }}>
          <Form.Item
            shouldUpdate={(prevValues, currentValues) => {
              return prevValues.accountType !== currentValues.accountType;
            }}
          >
            {({ getFieldValue }) => {
              const accountType = getFieldValue('accountType');
              const isRequired = isHubspotRequired(accountType);
              return (
                <Form.Item
                  name={['account', 'hubspot_company_id']}
                  className="full-width-label"
                  dependencies={['accountType']}
                  required={isRequired}
                  rules={[
                    ({ getFieldValue }) => ({
                      validator(_, value) {
                        const accountType = getFieldValue('accountType');
                        if (!isHubspotRequired(accountType)) {
                          return Promise.resolve();
                        }
                        const formValue = value != null && value !== '' ? value : null;
                        const settingsValue =
                          currentSettings?.hubspot_company_id != null && currentSettings.hubspot_company_id !== ''
                            ? currentSettings.hubspot_company_id
                            : null;
                        const settingsUrl =
                          currentSettings?.hubspot_company_url != null && currentSettings.hubspot_company_url !== ''
                            ? currentSettings.hubspot_company_url
                            : null;
                        const hasValue = formValue != null || settingsValue != null || settingsUrl != null;
                        if (!hasValue) {
                          return Promise.reject(new Error('Hubspot company is required'));
                        }
                        return Promise.resolve();
                      },
                    }),
                  ]}
                  label={
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        <h3 style={{ margin: 0 }}>Hubspot company</h3>
                        {currentSettings.hubspot_company_url && (
                          <i
                            className="icon-ok"
                            style={{
                              backgroundColor: colors.blueLightPastel,
                              color: 'white',
                              borderRadius: 50,
                              padding: '0 1px',
                              marginLeft: 5,
                            }}
                          />
                        )}
                        <i
                          className="icon-plus"
                          style={{
                            cursor: 'pointer',
                            border: '1px solid #ccc',
                            borderRadius: 50,
                            marginLeft: 5,
                            padding: '0 1px',
                          }}
                          onClick={() => {
                            setIsCompanyDropdownVisible((prev) => !prev);
                          }}
                        />
                      </div>
                    </div>
                  }
                  style={{
                    display: 'inline-block',
                    width: '100%',
                  }}
                >
                  {isCompanyDropdownVisible ? (
                    <InputNumber minLength={5} placeholder="Company ID" style={{ width: '100%' }} />
                  ) : (
                    <span style={{ display: 'flex', alignItems: 'center' }}>
                      <a
                        href={currentSettings.hubspot_company_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ background: '#EFEFEF', padding: '5px 10px', margin: 0, borderRadius: 8 }}
                      >
                        {currentSettings.hubspot_company_url
                          ? currentSettings.hubspot_company_url.split('/').pop()
                          : 'N/A'}
                      </a>
                      {currentSettings.hubspot_company_url && (
                        <i className="icon-cancel" onClick={handleClearHubspotCompany} />
                      )}
                    </span>
                  )}
                </Form.Item>
              );
            }}
          </Form.Item>
        </div>
        <div style={{ flex: 1 }}>
          <Form.Item
            shouldUpdate={(prevValues, currentValues) => {
              return prevValues.accountType !== currentValues.accountType;
            }}
          >
            {({ getFieldValue }) => {
              const accountType = getFieldValue('accountType');
              const isRequired = isHubspotRequired(accountType);
              return (
                <Form.Item
                  name={['account', 'hubspot_deal_id']}
                  className="full-width-label"
                  dependencies={['accountType']}
                  required={isRequired}
                  rules={[
                    ({ getFieldValue }) => ({
                      validator(_, value) {
                        const accountType = getFieldValue('accountType');
                        if (!isHubspotRequired(accountType)) {
                          return Promise.resolve();
                        }
                        const formValue = value != null && value !== '' ? value : null;
                        const settingsValue =
                          currentSettings?.hubspot_deal_id != null && currentSettings.hubspot_deal_id !== ''
                            ? currentSettings.hubspot_deal_id
                            : null;
                        const settingsUrl =
                          currentSettings?.hubspot_deal_url != null && currentSettings.hubspot_deal_url !== ''
                            ? currentSettings.hubspot_deal_url
                            : null;
                        const hasValue = formValue != null || settingsValue != null || settingsUrl != null;
                        if (!hasValue) {
                          return Promise.reject(new Error('Hubspot deal is required'));
                        }
                        return Promise.resolve();
                      },
                    }),
                  ]}
                  label={
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        <h3 style={{ margin: 0 }}>Hubspot deal</h3>
                        {currentSettings.hubspot_deal_url && (
                          <i
                            className="icon-ok"
                            style={{
                              backgroundColor: colors.blueLightPastel,
                              color: 'white',
                              borderRadius: 50,
                              padding: '0 1px',
                              marginLeft: 5,
                            }}
                          />
                        )}
                        <i
                          className="icon-plus"
                          style={{
                            cursor: 'pointer',
                            border: '1px solid #ccc',
                            borderRadius: 50,
                            marginLeft: 5,
                            padding: '0 1px',
                          }}
                          onClick={() => {
                            setIsDealDropdownVisible((prev) => !prev);
                          }}
                        />
                      </div>
                    </div>
                  }
                  style={{
                    display: 'inline-block',
                    width: '100%',
                  }}
                >
                  {isDealDropdownVisible ? (
                    <InputNumber minLength={5} placeholder="Deal ID" style={{ width: '100%' }} />
                  ) : (
                    <span style={{ display: 'flex', alignItems: 'center' }}>
                      <a
                        href={currentSettings.hubspot_deal_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ background: '#EFEFEF', padding: '5px 10px', margin: 0, borderRadius: 8 }}
                      >
                        {currentSettings.hubspot_deal_url ? currentSettings.hubspot_deal_url.split('/').pop() : 'N/A'}
                      </a>
                      {currentSettings.hubspot_deal_url && (
                        <i className="icon-cancel" onClick={handleClearHubspotDeal} />
                      )}
                    </span>
                  )}
                </Form.Item>
              );
            }}
          </Form.Item>
        </div>
      </div>
      <div style={{ flex: 1, display: 'flex', gap: 10 }}>
        <div style={{ flex: 1 }}>
          <Form.Item
            name={'partnerId'}
            label={<h3>Partenaire</h3>}
            style={{
              display: 'inline-block',
              width: '100%',
            }}
          >
            <Select
              style={{ flex: 1 }}
              allowClear={true}
              getPopupContainer={(trigger) => trigger}
              placeholder="Choisir un partenaire"
            >
              {partners.map((partner) => {
                const { id, displayName } = partner;
                return (
                  <Option key={id} value={id}>
                    {displayName}
                  </Option>
                );
              })}
            </Select>
          </Form.Item>
        </div>
      </div>
    </div>
  );
};

export default styled(AccountManager)`
  .full-width-label {
    width: 100%;
    .ant-form-item-label {
      width: 100%;
      label {
        width: 100%;
      }
    }
  }
`;

const HUBSPOT_PIPELINES = [
  {
    id: '2392310',
    name: 'BE-FR',
  },
  {
    id: '4489529',
    name: 'BE-NL',
  },
  {
    id: '11580331',
    name: 'FRANCE',
  },
  {
    id: '4674091',
    name: 'OTHERS',
  },
  {
    id: 'default',
    name: 'WOW',
  },
  {
    id: '1983784',
    name: 'PROSPECTION',
  },
  {
    id: '38324010',
    name: 'FREE-CLOCK',
  },
  {
    id: '46963215',
    name: 'FREE ACCOUNTS',
  },
  {
    id: '65699114',
    name: 'LEAD ACQUI.',
  },
  {
    id: '55154077',
    name: 'OUTBOUND',
  },
  {
    id: '70128983',
    name: 'PARTNERS',
  },
];

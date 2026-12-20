import { client } from '@/ReactQueryProvider';
import apiV3 from '@/api/v3';
import Icon from '@/components/icon/Icon';
import AuthContext from '@/context';
import { useAppState } from '@/hooks/use-app-state';
import { useCountries } from '@/hooks/use-countries';
import NewBadge from '@/pages/app/components/NewBadge';
import StartReview from '@/pages/app/components/StartReview';
import colors from '@/styles/colors';
import { Conversation } from '@/types/conversations';
import { IDepartment } from '@/types/department.model';
import { FeatureGroup } from '@/types/feature-slugs.generated';
import { IUserRole, USER_ROLES } from '@/types/user-role.model';
import { IUser } from '@/types/user.model';
import { handleError, hasGroup } from '@/utils';
import { ExclamationCircleOutlined, LoginOutlined } from '@ant-design/icons';
import { Button, Col, DatePicker, Form, Input, List, Modal, Row, Select, Space, Spin, Tooltip, message } from 'antd';
import axios from 'axios';
import jwt_decode from 'jwt-decode';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  FIELD_GROUP_ADDRESS,
  FIELD_GROUP_BANKING,
  FIELD_GROUP_IDENTITY,
  isFieldGroupHidden,
} from '@/utils/managedProfileRestrictions';
import PhoneInput from 'react-phone-input-2';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import ModalLinkToUser from '@/pages/app/team/pending-registrations/components/ModalLinkToUser';
import {
  useCompletePendingRegistration,
  usePendingRegistrations,
  useSendRegistrationForm,
} from '@/pages/app/team/pending-registrations/hooks';
import NissWarning from '../../../components/NissWarning';
import ModalChangePassword from '../../components/ModalChangePassword';
import UserInfosStyled from '../../components/UserInfos';
import FormActions from '../FormActions';
import ModalDeleteUserConfirmation from '../sider-left/ModalDeleteUserConfirmation';
import { getInactiveUsers, getUsers } from './api';
import { useUpdateRanking } from './hooks/use-update-ranking';
import { EasyOnlineField, easyOnlineFieldMarks, payrollPartnerOwnsAddress } from './payroll-partner-fields';
import { V4GetProfileResponse } from './types/profile.types';

const { Option } = Select;
const { confirm } = Modal;
interface Props {
  className?: string;
  user?: IUser;
  department?: IDepartment;
  profile: V4GetProfileResponse | null;
  setUser: (user: IUser) => void;
  loadingProfile: boolean;
  hasAttentiaTab: boolean;
}

const ProfileTab: React.FC<Props> = ({
  className,
  user,
  department,
  profile,
  setUser,
  loadingProfile,
  hasAttentiaTab,
}) => {
  const {
    state: { userDetails, impersonate },
  } = useContext(AuthContext);
  const {
    features,
    featuresContext,
    users,
    activeDepartment,
    activeDepartmentId,
    activeSection,
    dispatch: appContextDispatch,
  } = useAppState();
  const history = useHistory();
  const [form] = Form.useForm();
  const { countries } = useCountries();
  const [saving, setSaving] = useState<boolean>(false);
  const [response, setResponse] = useState<V4GetProfileResponse>();
  const isInterimUser = !!response?.data?.randstadTalentId;
  const [formHasChanged, setFormHasChanged] = useState<boolean>(false);
  const [validating, setValidating] = useState<'approve' | 'reject' | null>(null);
  const [showModalDeleteUser, setShowModalDeleteUser] = useState<boolean>(false);
  const [showErrorsModal, setShowErrorsModal] = useState<boolean>(false);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState<boolean>(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [showModalLinkRegistration, setShowModalLinkRegistration] = useState<boolean>(false);

  const { registrations: pendingRegistrations } = usePendingRegistrations({
    recordId: user?.recordId ?? '',
    enabled: !!user?.recordId,
  });
  const pendingRegistration = pendingRegistrations[0];
  const { sendForm, isSending } = useSendRegistrationForm();
  const { completeRegistration, isCompleting } = useCompletePendingRegistration();
  const [profileChanged, setProfileChanged] = useState(false);
  const [addressChanged, setAddressChanged] = useState(false);
  const [customFieldsChanged, setCustomFieldsChanged] = useState(false);
  const [emailChanged, setEmailChanged] = useState(false);
  const [familySituationChanged, setFamilySituationChanged] = useState(false);
  const { t, i18n } = useTranslation(undefined, { useSuspense: false });

  // Groups of fields a partner agency hides on the files it manages. The API
  // strips them from the payload too, so a hidden field is not just invisible.
  const identityHidden = isFieldGroupHidden(user, FIELD_GROUP_IDENTITY);
  const addressHidden = isFieldGroupHidden(user, FIELD_GROUP_ADDRESS);
  const bankingHidden = isFieldGroupHidden(user, FIELD_GROUP_BANKING);

  // Impersonate directly from the employee email (same flow as the
  // /app/super-admin/impersonate page), only available while impersonating.
  const handleImpersonateEmail = () => {
    const email = form.getFieldValue('email');
    if (!email) {
      message.error(t('FORMS.FIELD_REQUIRED'));
      return;
    }
    // The endpoint is super admin only: send the super admin's own token, not the impersonated one
    const superAdminToken = localStorage.getItem('accessToken');
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/operations/impersonate`, {
        params: { email },
        headers: {
          'X-Locale': i18n.language,
          ...(superAdminToken ? { Authorization: `Bearer ${superAdminToken}` } : {}),
        },
      })
      .then(({ data }) => {
        const token = data.token as string;
        const decoded = jwt_decode(token) as { user?: { role?: string } };
        if (decoded.user?.role === 'USER') {
          const mobileUrl = new URL(process.env.REACT_APP_MOBILE_URL!);
          mobileUrl.searchParams.set('impersonateToken', token);
          window.localStorage.setItem('impersonateToken', token);
          window.open(mobileUrl.toString(), '_blank');
          return;
        }
        const w = window.open('/');
        w?.sessionStorage.setItem('impersonateToken', token);
      })
      .catch((error) => {
        if (error.response?.status === 422) {
          message.error(error.response?.data?.message);
        } else {
          message.error("Une erreur s'est produite lors de la récupération du token");
        }
      });
  };
  const userSetting = users.find((u) => user?.recordId === u.recordId);
  const { updateRanking } = useUpdateRanking(async () => {
    const data = await client.fetchQuery({
      queryKey: ['get-users', activeDepartmentId, activeSection],
      queryFn: () => getUsers(activeSection),
    });
    appContextDispatch({
      type: 'SET_USERS',
      payload: data.users,
    });
  });
  const customFields = response?.data?.customFields;
  // Address and civil state are edited in the social secretary tab when there is one. AbsoluteYOU,
  // Update Pro and Randstad/Tempo Team collaborators have no Attentia tab, so on an Attentia account
  // they keep them here.
  const hasSocialSecretary = payrollPartnerOwnsAddress(features, hasAttentiaTab, !!profile?.flags?.easyOnline);
  const easyOnlineMarks = (field: EasyOnlineField) =>
    easyOnlineFieldMarks(!!profile?.flags?.easyOnline && !isInterimUser, field, t);

  useEffect(() => {
    if (profile) {
      setResponse(profile);
    }
  }, [profile]);

  useEffect(() => {
    onReset();
  }, [response]);

  const onReset = () => {
    setFormHasChanged(false);
    setAddressChanged(false);
    setProfileChanged(false);
    setProfileChanged(false);
    setCustomFieldsChanged(false);
    setEmailChanged(false);
    setFamilySituationChanged(false);
    form.resetFields();
    if (response) {
      if (response.data.phone) {
        setPhone(response.data.phone);
      }
      form.setFieldsValue({
        ...response.data,
        birthDate: response.data.birthDate ? moment(response.data.birthDate) : null,
        address:
          response.data.addresses.length > 0
            ? {
                ...response.data.addresses[response.data.addresses.length - 1],
              }
            : {
                id: null,
                line1: null,
                line2: null,
                houseNumber: null,
                postBox: null,
                zipCode: null,
                city: null,
                state: null,
                validFrom: null,
                countryCode: null,
              },
        familySituation:
          response.data.familySituations.length > 0
            ? {
                ...response.data.familySituations[response.data.familySituations.length - 1],
              }
            : null,
        customFields: response.data.customFields.reduce((a, b) => {
          a[b.id!] = b.value || null;
          return a;
        }, {} as { [key: string]: string | null }),
      });
    }
  };

  const [phone, setPhone] = useState('');

  const handlePhoneChange = (value: string, countryObj: any) => {
    if (value === phone) {
      setPhone(`+${countryObj.dialCode}`);
      form.setFieldsValue({ phone: `+${countryObj.dialCode}` });
      return;
    }

    if (!value.startsWith('+') && !value.startsWith('0')) {
      value = `+${value}`;
    }
    setPhone(value);
  };

  const onFinish = (values: any) => {
    if (!response) return;
    setSaving(true);

    const requests = [];
    const requestTypes: string[] = [];

    if (profileChanged) {
      requests.push(
        axios.patch(
          `${process.env.REACT_APP_API_URL_V4}/profiles/${response?.data.id}`,
          {
            ...values,
            phone: phone?.slice(0, 1) !== '+' ? `+${phone}` : phone,
            birthDate: values.birthDate ? moment(values.birthDate).format('YYYY-MM-DD') : undefined,
            address: undefined,
            customFields: undefined,
            familySituations: undefined,
          },
          {
            params: {
              departmentId: department?.id,
            },
          },
        ),
      );
      requestTypes.push('profile');
    }

    if (addressChanged) {
      const { id, ...addressWithoutId } = values.address;
      if (id == null) {
        requests.push(
          axios.post(`${process.env.REACT_APP_API_URL_V4}/profiles/${response?.data.id}/addresses`, addressWithoutId, {
            params: {
              departmentId: department?.id,
            },
          }),
        );
      } else {
        requests.push(
          axios.patch(
            `${process.env.REACT_APP_API_URL_V4}/profiles/${response?.data.id}/addresses/${values.address.id}`,
            addressWithoutId,
            {
              params: {
                departmentId: department?.id,
              },
            },
          ),
        );
      }
      requestTypes.push('address');
    }

    if (customFieldsChanged) {
      requests.push(
        axios.post(
          `${process.env.REACT_APP_API_URL_V4}/profiles/${response?.data.id}/custom-fields`,
          {
            fields: Object.keys(values.customFields).map((key) => ({ id: key, value: values.customFields[key] })),
          },
          {
            params: {
              departmentId: department?.id,
            },
          },
        ),
      );
      requestTypes.push('customFields');
    }

    if (emailChanged) {
      requests.push(
        axios.post(
          `${process.env.REACT_APP_API_URL_V4}/profiles/${response?.data.id}/email`,
          {
            email: values.email,
          },
          {
            params: {
              departmentId: department?.id,
            },
          },
        ),
      );
      requestTypes.push('email');
    }

    if (familySituationChanged) {
      if (response.data.familySituations.length == 0) {
        requests.push(
          axios.post(
            `${process.env.REACT_APP_API_URL_V4}/profiles/${response?.data.id}/family-situations`,
            {
              ...values.familySituation,
              validFrom: moment().subtract(10, 'years').format('YYYY-MM-DD'),
            },
            {
              params: {
                departmentId: department?.id,
              },
            },
          ),
        );
      } else {
        requests.push(
          axios.patch(
            `${process.env.REACT_APP_API_URL_V4}/profiles/${response?.data.id}/family-situations/${
              response.data.familySituations[response.data.familySituations.length - 1].id
            }`,
            {
              ...values.familySituation,
              validFrom: moment().subtract(10, 'years').format('YYYY-MM-DD'),
            },
            {
              params: {
                departmentId: department?.id,
              },
            },
          ),
        );
      }
      requestTypes.push('familySituation');
    }

    Promise.allSettled(requests)
      .then((results) => {
        const profileResponse: any = {};
        const addressResponse: any = {};
        const customFieldsResponse: any = {};
        const emailResponse: any = {};
        const familySituationsResponse: any = {};
        const allErrors: string[] = [];

        results.forEach((result, index) => {
          const requestType = requestTypes[index];

          if (result.status === 'fulfilled') {
            switch (requestType) {
              case 'profile':
                profileResponse.data = result.value.data;
                break;
              case 'address':
                addressResponse.data = result.value.data;
                break;
              case 'customFields':
                customFieldsResponse.data = result.value.data;
                break;
              case 'email':
                emailResponse.data = result.value.data;
                break;
              case 'familySituation':
                familySituationsResponse.data = result.value.data;
                break;
            }
          } else {
            const error = result.reason;
            if (error?.response?.data?.errors) {
              const errorMessages = Object.values(error.response.data.errors).flat() as string[];
              allErrors.push(...errorMessages);
            }
          }
        });

        if (addressChanged && addressResponse?.data) {
          const addressId = addressResponse.data.data?.[0]?.id;

          if (addressId) {
            const currentAddress = form.getFieldValue('address') || {};
            form.setFieldsValue({
              address: {
                ...currentAddress,
                id: addressId,
              },
            });
          }
        }

        if (allErrors.length === 0) {
          onRefetchUsers();
          client.invalidateQueries({ queryKey: ['get-profile'] });
          setResponse((prev) => ({
            ...prev!,
            ...(profileResponse?.data ?? prev?.data),
            data: {
              ...(profileResponse?.data?.data ?? prev?.data),
              email: emailResponse?.data?.data?.email ?? prev?.data?.email,
              addresses: addressResponse?.data?.data ?? prev?.data?.addresses,
              customFields: customFieldsResponse?.data ?? prev?.data?.customFields,
              familySituations: familySituationsResponse?.data?.data ?? prev?.data?.familySituations,
            },
          }));
        } else {
          setShowErrorsModal(true);
          setErrors(allErrors);
        }
      })
      .finally(() => setSaving(false));
  };

  const onRemove = (e: any) => {
    e.preventDefault();
    if (user?.pending) {
      axios
        .delete(`${process.env.REACT_APP_API_URL}/v3/users/${user?.recordId}`, {
          params: {
            departmentId: department?.id,
          },
        })
        .then(() => {
          message.success(t('USERS.MODAL_DELETE_USER.MESSAGE_SUCCESS'));
          history.push('/app/team/pending-collaborators');
        })
        .catch(() => {
          message.error(t('USERS.MODAL_DELETE_USER.MESSAGE_ERROR'));
        });
    } else {
      setShowModalDeleteUser(true);
    }
  };

  const [loadingConversation, setLoadingConversation] = useState(false);
  const onStartConversation = async () => {
    try {
      setLoadingConversation(true);
      const { response: conversation } = await apiV3<Conversation>('v3/conversations', {
        method: 'POST',
        body: JSON.stringify({ userRecordIds: [user?.recordId] }),
      });
      history.push(`/app/conversations/${conversation.id}`);
    } catch (error) {
      handleError(error);
    } finally {
      setLoadingConversation(false);
    }
  };

  const onSendInfo = (e: any) => {
    e.preventDefault();
    confirm({
      title: t('USERS.MODAL_SEND_INFO.TITLE'),
      icon: <ExclamationCircleOutlined />,
      content: t('USERS.MODAL_SEND_INFO.CONTENT', { name: user?.displayName }),
      okText: t('USERS.MODAL_SEND_INFO.CONFIRM'),
      cancelText: t('GLOBAL.CANCEL'),
      onOk() {
        axios
          .post(`${process.env.REACT_APP_API_URL_V4}/users/send-connection-info`, {
            departmentId: department?.id,
            recordIds: [user?.recordId],
          })
          .then(() => {
            message.success(t('USERS.MODAL_SEND_INFO.MESSAGE_SUCCESS'));
          })
          .catch((error) => {
            console.error(error);
            message.error(t('USERS.MODAL_SEND_INFO.MESSAGE_ERROR'));
          });
      },
      onCancel() {
        console.log('Cancel');
      },
    });
  };

  const canRemove =
    !((user?.role as IUserRole)?.id === USER_ROLES.ADMIN && department?.role !== 'ADMIN') &&
    userDetails?.id !== user?.mainId;

  const validateUser = (validate: boolean) => {
    setValidating(validate ? 'approve' : 'reject');
    axios
      .patch(
        `${process.env.REACT_APP_API_URL}/v3/users/validation/${user?.recordId}`,
        {
          approvePending: validate,
        },
        {
          params: {
            departmentId: department?.id,
          },
        },
      )
      .then(() => {
        setValidating(null);
        onRefetchUsers();
        onRefetchInactiveUsers();
        history.push(`/app/team/pending-collaborators`);
        history.push(`/app/team/collaborators/${user?.recordId}/dashboard`, { activeTab: '2' });
      })
      .catch((error) => {
        console.error(error);
        message.error(t('GLOBAL.AN_ERROR_OCCURRED'));
        setValidating(null);
      });
  };

  const onWantToActivate = (userId: string | undefined | null) => {
    Modal.confirm({
      title: t('GLOBAL.ACTIVATION'),
      icon: null,
      content: t('USERS.MODAL_ACTIVATE_USER.CONTENT'),
      cancelText: t('GLOBAL.CANCEL'),
      okText: t('GLOBAL.ACTIVATE'),
      okType: 'danger',
      onOk: () => {
        onActivate(userId);
      },
      onCancel: () => {},
    });
  };

  const onActivate = (userId: string | undefined | null) => {
    if (!userId) return;

    axios
      .patch(`${process.env.REACT_APP_API_URL}/v3/users/${userId}/params`, {
        departmentId: department?.id,
        active: true,
      })
      .then(() => {
        message.success(t('USERS.MODAL_ACTIVATE_USER.MESSAGE_SUCCESS', { name: user?.displayName }));
        history.push(`/app/team/collaborators`);
      })
      .catch((error) => {
        message.error(t('USERS.MODAL_ACTIVATE_USER.MESSAGE_ERROR'));
      });
  };

  const onChangePassword = () => {
    setShowChangePasswordModal(true);
  };

  const onErrorsOk = () => {
    setShowErrorsModal(false);
  };

  const onErrorsCancel = () => {
    setShowErrorsModal(false);
  };

  const onFinishedFailed = (data: any) => {
    if (data.errorFields) {
      const error = data.errorFields[0];
      if (error.name.includes('phone')) {
        const phone_container = document.getElementById('profile.phone');
        phone_container?.getElementsByTagName('input')[0]?.focus();
      } else {
        if (form.getFieldInstance(error.name).focus) {
          form.getFieldInstance(error.name).focus();
        } else {
          form.scrollToField(error.name);
        }
      }
    }
  };

  const onValuesChange = (changedValues: any, values: any) => {
    if (changedValues.address) {
      setAddressChanged(true);
    } else if (changedValues.customFields) {
      setCustomFieldsChanged(true);
    } else if (changedValues.email) {
      setEmailChanged(true);
    } else if (changedValues.familySituation) {
      setFamilySituationChanged(true);
    } else {
      setProfileChanged(true);
    }
    setFormHasChanged(true);
  };

  const onRefetchUsers = async () => {
    appContextDispatch({
      type: 'SET_LOADING_USERS',
      payload: true,
    });

    const data = await client.fetchQuery({
      queryKey: ['get-users', activeDepartmentId, activeSection],
      queryFn: () => getUsers(activeSection),
    });

    appContextDispatch({
      type: 'SET_USERS',
      payload: data.users,
    });
    appContextDispatch({
      type: 'SET_USERS_FIELDS',
      payload: data.fields,
    });
    appContextDispatch({
      type: 'SET_LOADING_USERS',
      payload: false,
    });
  };

  const onRefetchInactiveUsers = async () => {
    appContextDispatch({
      type: 'SET_LOADING_INACTIVE_USERS',
      payload: true,
    });

    try {
      const data = await client.fetchQuery({
        queryKey: ['get-inactive-users', activeDepartmentId],
        queryFn: getInactiveUsers,
      });

      appContextDispatch({
        type: 'SET_INACTIVE_USERS',
        payload: data.users,
      });
    } catch (error) {
      handleError(error);
    } finally {
      appContextDispatch({
        type: 'SET_LOADING_INACTIVE_USERS',
        payload: false,
      });
    }
  };

  return (
    <>
      <div className={className}>
        <Spin spinning={loadingProfile}>
          <Form
            form={form}
            layout="vertical"
            className="user-form"
            onValuesChange={onValuesChange}
            onFinish={onFinish}
            size={'large'}
            style={{ marginBottom: formHasChanged ? '25px' : 0 }}
            onFinishFailed={onFinishedFailed}
          >
            <h4>{t('GLOBAL.BASIC_INFORMATION')}</h4>
            <Row className="row">
              <Col lg={16}>
                <Row gutter={[20, 0]}>
                  <Col md={12} style={{ width: '100%' }}>
                    <Form.Item
                      label={t('GLOBAL.FIRSTNAME')}
                      name="firstName"
                      {...easyOnlineMarks('firstName')}
                      rules={[{ required: true, message: t('FORMS.FIELD_REQUIRED') }]}
                    >
                      <Input disabled={isInterimUser} />
                    </Form.Item>
                  </Col>
                  <Col md={12} style={{ width: '100%' }}>
                    <Form.Item
                      label={t('GLOBAL.LASTNAME')}
                      name="lastName"
                      {...easyOnlineMarks('lastName')}
                      rules={[{ required: true, message: t('FORMS.FIELD_REQUIRED') }]}
                    >
                      <Input disabled={isInterimUser} />
                    </Form.Item>
                  </Col>
                  <Col md={12} style={{ width: '100%' }}>
                    <Form.Item label={t('GLOBAL.NICKNAME')} name="name">
                      <Input disabled={isInterimUser} />
                    </Form.Item>
                  </Col>
                  <Col md={12} style={{ width: '100%' }}>
                    <Form.Item
                      label={t('FORMS.LANGUAGE')}
                      name="languageId"
                      rules={[{ required: true, message: t('FORMS.FIELD_REQUIRED') }]}
                    >
                      <Select style={{ width: '100%' }} placeholder={t('FORMS.LANGUAGE')} disabled={isInterimUser}>
                        <Option value="1">Français</Option>
                        <Option value="2">Nederlands</Option>
                        <Option value="3">English</Option>
                        <Option value="4">Español</Option>
                      </Select>
                    </Form.Item>
                  </Col>
                  <Col md={12} style={{ width: '100%' }}>
                    <Form.Item
                      label={t('GLOBAL.EMAIL')}
                      name="email"
                      {...easyOnlineMarks('email')}
                      rules={isInterimUser ? [] : [{ required: true, message: t('FORMS.FIELD_REQUIRED'), type: 'email' }]}
                    >
                      <Input
                        disabled={isInterimUser || department?.role !== 'ADMIN' || !response?.flags.editEmail}
                        addonAfter={
                          <Space size={8}>
                            {(department?.role !== 'ADMIN' || !response?.flags.editEmail) && (
                              <Tooltip title={t('USERS.CANNOT_EDIT_EMAIL')}>
                                <i className="icon-info-circled" />
                              </Tooltip>
                            )}
                            {impersonate && (
                              <Tooltip title="Impersonate">
                                <Button
                                  type="link"
                                  size="small"
                                  style={{ padding: 0, height: 'auto', border: 'none', color: colors.green }}
                                  icon={<LoginOutlined />}
                                  onClick={handleImpersonateEmail}
                                />
                              </Tooltip>
                            )}
                          </Space>
                        }
                      />
                    </Form.Item>
                  </Col>
                  <Col md={12} style={{ width: '100%' }}>
                    <Form.Item
                      label={t('GLOBAL.PHONE')}
                      name="phone"
                      {...easyOnlineMarks('phone')}
                      rules={isInterimUser ? [] : [{ required: true, message: t('FORMS.FIELD_REQUIRED') }]}
                    >
                      <PhoneInput
                        containerClass="ant-form-item-control-input-content"
                        inputClass="ant-input"
                        inputStyle={{ width: '100%', background: '#f7f8fb' }}
                        onChange={handlePhoneChange}
                        disabled={isInterimUser}
                      />
                    </Form.Item>
                  </Col>
                </Row>
              </Col>
              <Col lg={8}>
                <Col lg={24} className="user-infos">
                  <UserInfosStyled
                    user={user}
                    departmentId={department?.id}
                    route="/app/team/collaborators/$/dashboard"
                    setUser={setUser}
                  />
                  {!!user?.pending && (
                    <div className="validation-pending">
                      <span className="validation-pending-label">
                        <Icon icon={['fas', 'hourglass-half']} width={13} height={13} />
                        {t('USERS.USER_VALIDATION.PENDING_TITLE')}
                      </span>
                      <div className="validation-pending-actions">
                        <button
                          type="button"
                          className="action"
                          onClick={() => validateUser(true)}
                          disabled={!!validating}
                        >
                          <i>
                            {validating === 'approve' ? (
                              <Spin size="small" />
                            ) : (
                              <Icon icon={['fas', 'check']} width={15} height={15} />
                            )}
                          </i>
                          <span>{t('GLOBAL.VALIDATE')}</span>
                        </button>
                        <button
                          type="button"
                          className="action danger"
                          onClick={() => validateUser(false)}
                          disabled={!!validating}
                        >
                          <i>
                            {validating === 'reject' ? (
                              <Spin size="small" />
                            ) : (
                              <Icon icon={['fas', 'xmark']} width={15} height={15} />
                            )}
                          </i>
                          <span>{t('GLOBAL.INVALIDATE')}</span>
                        </button>
                      </div>
                    </div>
                  )}
                  <div className="actions">
                    {user?.recordId !== department?.userRecordId && (
                      <button
                        id="user_start_conversation_btn"
                        className={`action${loadingConversation ? ' loading' : ''}`}
                        onClick={onStartConversation}
                        disabled={loadingConversation}
                      >
                        <i>
                          <Icon icon={['far', 'comment-dots']} width={15} height={15} />
                        </i>
                        <span style={{ maxWidth: 100 }}>
                          {loadingConversation ? (
                            <span className="ant-spin ant-spin-sm" style={{ marginRight: 6 }} />
                          ) : null}
                          Chat <NewBadge end="2026-01-01" style={{ marginRight: 0 }} />
                        </span>
                      </button>
                    )}
                    {!user?.pending && hasGroup(features, FeatureGroup.PLANNING) && (
                      <button
                        className="action"
                        onClick={() => history.push(`/app/team/collaborators/${user?.recordId}/schedule`)}
                      >
                        <i className="icon-calendar-alt"></i>
                        <span>{t('GLOBAL.SCHEDULE')}</span>
                      </button>
                    )}
                    {!user?.pending && !pendingRegistration && (
                      <button id="user_send_info_btn" className="action" onClick={onSendInfo}>
                        <i className="icon-paper-plane-empty" />
                        <span>{t('GLOBAL.SEND_INFO')}</span>
                      </button>
                    )}
                    {response?.flags.editPassword && !pendingRegistration && (
                      <button className="action" onClick={onChangePassword}>
                        <i className="icon-lock"></i>
                        <span>{t('GLOBAL.CHANGE_PASSWORD')}</span>
                      </button>
                    )}
                    {canRemove && user?.active && !pendingRegistration && (
                      <button className="action danger" onClick={onRemove}>
                        <i className="icon-trash-empty"></i>
                        <span>{t('GLOBAL.DEACTIVATE')}</span>
                      </button>
                    )}
                    {canRemove && !user?.active && !user?.pending && !pendingRegistration && (
                      <button
                        className="action"
                        onClick={(e) => {
                          e.preventDefault();
                          onWantToActivate(user?.recordId);
                        }}
                      >
                        <i className="icon-ok"></i>
                        <span>{t('GLOBAL.REACTIVATE')}</span>
                      </button>
                    )}
                  </div>
                  {pendingRegistration && (
                    <div className="pending-registration-actions">
                      <span className="pending-title">{t('pending-registrations.profile.has-pending')}</span>
                      <div className="pending-buttons">
                        {pendingRegistration.can_send && (
                          <Tooltip overlay={<span>{t('pending-registrations.profile.send-tooltip')}</span>}>
                            <button
                              className="action pending"
                              disabled={isSending}
                              onClick={() => sendForm(pendingRegistration.hash)}
                            >
                              <i>
                                <Icon icon={['far', 'paper-plane']} />
                              </i>
                              <span>{t('GLOBAL.SEND')}</span>
                            </button>
                          </Tooltip>
                        )}
                        {!pendingRegistration.needs_correct_email && !pendingRegistration.completed_at && (
                          <Tooltip overlay={<span>{t('pending-registrations.profile.complete-tooltip')}</span>}>
                            <button
                              className="action pending"
                              disabled={isCompleting}
                              onClick={() => completeRegistration(pendingRegistration.hash)}
                            >
                              <i>
                                <Icon icon={['fas', 'check']} />
                              </i>
                              <span>{t('GLOBAL.COMPLETED')}</span>
                            </button>
                          </Tooltip>
                        )}
                        <Tooltip overlay={<span>{t('pending-registrations.profile.link-tooltip')}</span>}>
                          <button className="action pending" onClick={() => setShowModalLinkRegistration(true)}>
                            <i>
                              <Icon icon={['fas', 'shuffle']} />
                            </i>
                            <span>{t('GLOBAL.LINK')}</span>
                          </button>
                        </Tooltip>
                      </div>
                    </div>
                  )}
                  {response?.data && activeDepartment?.params?.ranking_enabled && (
                    <div className={'ranking-wrapper'}>
                      <span className={'ranking-title'}>{t('GLOBAL.RATING')}</span>
                      <StartReview
                        defaultValue={response.data.ranking}
                        onUpdateScore={(score) => updateRanking({ recordId: user?.recordId!, ranking: score })}
                      />
                    </div>
                  )}
                </Col>
              </Col>
            </Row>
            {!(identityHidden && bankingHidden) && <h4>{t('GLOBAL.ADDITIONAL_INFORMATION')}</h4>}
            <Row gutter={[20, 0]}>
              {!identityHidden && (
              <Col lg={8} md={12} style={{ width: '100%' }}>
                <Form.Item
                  id={`profile_extra.national_number`}
                  name={'nationalNumber'}
                  {...easyOnlineMarks('nationalNumber')}
                  label={
                    <div>
                      <span>{t('GLOBAL.NATIONAL_NUMBER')}</span>
                      {!userSetting?.validNiss && <NissWarning user={userSetting} />}
                    </div>
                  }
                >
                  <Input disabled={isInterimUser} />
                </Form.Item>
              </Col>
              )}
              {!identityHidden && (
              <Col lg={8} md={12} style={{ width: '100%' }}>
                <Form.Item label={t('GLOBAL.BIRTH_DATE')} name="birthDate" {...easyOnlineMarks('birthDate')}>
                  <DatePicker style={{ width: '100%' }} format="L" disabled={isInterimUser} />
                </Form.Item>
              </Col>
              )}
              {!identityHidden && (
              <Col lg={8} md={12} style={{ width: '100%' }}>
                <Form.Item label={t('GLOBAL.BIRTH_PLACE')} name="birthPlace">
                  <Input disabled={isInterimUser} />
                </Form.Item>
              </Col>
              )}
              {!hasSocialSecretary && !identityHidden && (
                <Col lg={8} md={12} style={{ width: '100%' }}>
                  <Form.Item
                    label={t('GLOBAL.CIVIL_STATE')}
                    name={['familySituation', 'civilState']}
                    {...easyOnlineMarks('civilState')}
                  >
                    <Select style={{ width: '100%' }} allowClear disabled={isInterimUser}>
                      {response?.meta.civilState.map((state) => (
                        <Option key={state.id} value={state.id}>
                          {state.label}
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
              )}
              {!identityHidden && (
              <Col lg={8} md={12} style={{ width: '100%' }}>
                <Form.Item label={t('GLOBAL.GENDER')} name="gender">
                  <Select style={{ width: '100%' }} allowClear disabled={isInterimUser}>
                    {response?.meta.gender.map((gender) => (
                      <Option key={gender.id} value={gender.id}>
                        {gender.label}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>
              )}
              {!identityHidden && (
              <Col lg={8} md={12} style={{ width: '100%' }}>
                <Form.Item label={t('GLOBAL.BIRTH_COUNTRY')} name="birthCountry">
                  <Select
                    showSearch
                    style={{ width: '100%' }}
                    placeholder={t('GLOBAL.BIRTH_COUNTRY')}
                    filterOption={(input, option) => {
                      const label = option!.label! as string;
                      return label.toLowerCase().indexOf(input.toLowerCase()) >= 0;
                    }}
                    allowClear
                    disabled={isInterimUser}
                  >
                    {countries?.map((country) => {
                      return (
                        <Option value={country.code} key={country.code} label={country.label}>
                          <div className="demo-option-label-item">
                            <span role="img" aria-label={country.label}>
                              {country.emoji}{' '}
                            </span>
                            {country.label}
                          </div>
                        </Option>
                      );
                    })}
                  </Select>
                </Form.Item>
              </Col>
              )}
              {!identityHidden && (
              <Col lg={8} md={12} style={{ width: '100%' }}>
                <Form.Item label={t('GLOBAL.NATIONALITY')} name="nationality" {...easyOnlineMarks('nationality')}>
                  <Select
                    showSearch
                    style={{ width: '100%' }}
                    placeholder={t('GLOBAL.NATIONALITY')}
                    filterOption={(input, option) => {
                      const label = option!.label! as string;
                      return label.toLowerCase().indexOf(input.toLowerCase()) >= 0;
                    }}
                    allowClear
                    disabled={isInterimUser}
                  >
                    {countries?.map((country) => {
                      return (
                        <Option value={country.code} key={country.code} label={country.label}>
                          <div className="demo-option-label-item">
                            <span role="img" aria-label={country.label}>
                              {country.emoji}{' '}
                            </span>
                            {country.label}
                          </div>
                        </Option>
                      );
                    })}
                  </Select>
                </Form.Item>
              </Col>
              )}
              {!bankingHidden && (
              <Col lg={8} md={12} style={{ width: '100%' }}>
                <Form.Item label="IBAN" name="iban">
                  <Input disabled={isInterimUser} />
                </Form.Item>
              </Col>
              )}
              {!bankingHidden && (
              <Col lg={8} md={12} style={{ width: '100%' }}>
                <Form.Item label="BIC" name="bic">
                  <Input disabled={isInterimUser} />
                </Form.Item>
              </Col>
              )}
            </Row>
            {!hasSocialSecretary && !addressHidden && (
                <>
                  <br />
                  <h4>{t('GLOBAL.ADDRESS')}</h4>
                  <Row gutter={[20, 0]}>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item hidden name={['address', 'id']} />
                      <Form.Item
                        label={t('FORMS.ADDRESS_LINE', {
                          line: 1,
                        })}
                        name={['address', 'line1']}
                        {...easyOnlineMarks('addressLine1')}
                      >
                        <Input disabled={isInterimUser} />
                      </Form.Item>
                    </Col>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item
                        id={`profile_address.line_2`}
                        label={t('FORMS.ADDRESS_LINE', {
                          line: 2,
                        })}
                        name={['address', 'line2']}
                      >
                        <Input disabled={isInterimUser} />
                      </Form.Item>
                    </Col>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item label={t('GLOBAL.HOUSE_NUMBER')} name={['address', 'houseNumber']} {...easyOnlineMarks('houseNumber')}>
                        <Input disabled={isInterimUser} />
                      </Form.Item>
                    </Col>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item label={t('GLOBAL.POST_BOX')} name={['address', 'postBox']} {...easyOnlineMarks('postBox')}>
                        <Input disabled={isInterimUser} />
                      </Form.Item>
                    </Col>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item label={t('GLOBAL.ZIP')} name={['address', 'zipCode']} {...easyOnlineMarks('zipCode')}>
                        <Input disabled={isInterimUser} />
                      </Form.Item>
                    </Col>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item label={t('GLOBAL.CITY')} name={['address', 'city']} {...easyOnlineMarks('city')}>
                        <Input disabled={isInterimUser} />
                      </Form.Item>
                    </Col>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item label={t('FORMS.ADDRESS_STATE')} name={['address', 'state']}>
                        <Input disabled={isInterimUser} />
                      </Form.Item>
                    </Col>
                    <Col lg={8} md={12} style={{ width: '100%', display: 'none' }}>
                      <Form.Item name={['address', 'validFrom']}>
                        <Input />
                      </Form.Item>
                    </Col>
                    <Col lg={8} md={12} style={{ width: '100%' }}>
                      <Form.Item label={t('GLOBAL.COUNTRY')} name={['address', 'countryCode']} {...easyOnlineMarks('countryCode')}>
                        <Select
                          showSearch
                          style={{ width: '100%' }}
                          placeholder={t('GLOBAL.COUNTRY')}
                          filterOption={(input, option) => {
                            const label = option!.label! as string;
                            return label.toLowerCase().indexOf(input.toLowerCase()) >= 0;
                          }}
                          allowClear
                          disabled={isInterimUser}
                        >
                          {countries?.map((country) => {
                            return (
                              <Option value={country.code} key={country.code} label={country.label}>
                                <div className="demo-option-label-item">
                                  <span role="img" aria-label={country.label}>
                                    {country.emoji}{' '}
                                  </span>
                                  {country.label}
                                </div>
                              </Option>
                            );
                          })}
                        </Select>
                      </Form.Item>
                    </Col>
                  </Row>
                </>
              )}
            {!!customFields?.length && (
              <React.Fragment>
                <h4>{t('GLOBAL.CUSTOM_FIELDS')}</h4>
                <Row gutter={[20, 0]}>
                  {customFields?.map((field) => {
                    const { id, label, required, disabled } = field;
                    if (disabled) return null;
                    return (
                      <Col lg={8} md={12} key={`custom_fields_${id}`} style={{ width: '100%' }}>
                        <Form.Item
                          label={label}
                          name={['customFields', id!]}
                          rules={[{ required: isInterimUser ? false : required, message: t('FORMS.FIELD_REQUIRED'), max: 255 }]}
                        >
                          <Input disabled={isInterimUser} />
                        </Form.Item>
                      </Col>
                    );
                  })}
                </Row>
              </React.Fragment>
            )}
            <FormActions saving={saving} onReset={onReset} active={formHasChanged} />
          </Form>
          {!!user && (
            <ModalDeleteUserConfirmation
              visible={showModalDeleteUser}
              userId={user.recordId!}
              department={department}
              onClose={() => setShowModalDeleteUser(false)}
            />
          )}
          {!!user && (
            <ModalChangePassword
              visible={showChangePasswordModal}
              setVisible={setShowChangePasswordModal}
              user={user}
            />
          )}
          {pendingRegistration && (
            <ModalLinkToUser
              registration={pendingRegistration}
              visible={showModalLinkRegistration}
              onClose={() => setShowModalLinkRegistration(false)}
              onLinked={(recordId) => history.push(`/app/team/collaborators/${recordId}/profile/profile-details`)}
            />
          )}
        </Spin>
      </div>
      <Modal
        forceRender={true}
        maskClosable={false}
        destroyOnClose={true}
        visible={showErrorsModal}
        className={'modal-danger'}
        title={t('USERS.USER.DASHBOARD.USER_VALIDATION_ERROR')}
        onOk={onErrorsOk}
        onCancel={onErrorsCancel}
        footer={[
          <Button key="back" onClick={onErrorsCancel}>
            {t('GLOBAL.OK')}
          </Button>,
        ]}
      >
        <List
          dataSource={errors}
          renderItem={(item) => (
            <List.Item>
              <p>{item}</p>
            </List.Item>
          )}
        />
      </Modal>
    </>
  );
};

export default styled(ProfileTab)`
  .user-infos {
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
    align-items: center;
    position: relative;
    margin-bottom: 20px;

    .ranking-wrapper {
      display: flex;
      flex-direction: column;
      align-items: center;
      margin-top: 10px;

      .ranking-title {
        font-weight: bold;
        font-size: 11px;
        margin-bottom: 5px;
        color: ${colors.green};
      }
    }

    .validation-pending {
      width: 100%;
      margin-bottom: 20px;

      .validation-pending-label {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        margin-bottom: 10px;
        color: ${colors.orange};
        font-size: 12px;
        font-weight: bold;
      }
    }

    .actions,
    .validation-pending-actions {
      display: flex;
      align-items: flex-start;
      justify-content: center;

      .action {
        display: flex;
        align-items: center;
        flex-direction: column;
        color: ${colors.green};

        &.danger {
          color: ${colors.red};
          > i {
            color: ${colors.red};
          }
        }

        > i {
          border: 1px solid ${colors.blueLight};
          border-radius: 4px;
          height: 40px;
          width: 40px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: ${colors.green};
          margin-bottom: 6px;
          font-size: 24px;
        }

        span {
          font-size: 10px;
          line-height: 12px;
          font-weight: 500;
          max-width: 50px;
          font-weight: bold;
        }
      }
    }

    .pending-registration-actions {
      display: flex;
      flex-direction: column;
      align-items: center;
      margin-top: 12px;

      .pending-title {
        font-size: 11px;
        font-weight: 600;
        color: ${colors.orange};
        margin-bottom: 8px;
        text-align: center;
      }

      .pending-buttons {
        display: flex;
        justify-content: center;
      }

      .action {
        display: flex;
        align-items: center;
        flex-direction: column;
        background: none;
        border: none;
        cursor: pointer;
        color: ${colors.orange};

        i {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 40px;
          height: 40px;
          border-radius: 4px;
          border: 1px solid ${colors.blueLight};
          color: ${colors.orange};
          font-size: 16px;
          margin-bottom: 6px;
          transition: background-color 0.2s, color 0.2s, border-color 0.2s;
        }

        span {
          font-size: 10px;
          line-height: 12px;
          font-weight: bold;
          max-width: 50px;
        }

        &:hover:not(:disabled) i {
          background-color: ${colors.orange};
          border-color: ${colors.orange};
          color: #fff;
        }

        &:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
      }
    }


    .validation-pending-actions {
      .action {
        > i {
          border: none;
          background: ${colors.green};
          color: #fff;
        }

        &.danger > i {
          background: ${colors.red};
          color: #fff;
        }

        .ant-spin-dot-item {
          background-color: #fff;
        }
      }
    }

    .user-form {
      width: 100%;
      padding: 0 20px 60px;

      .ant-form-item-label > label {
        color: ${colors.grey};
      }

      .ant-form-item-required::before {
        font-size: 16px !important;
        color: ${colors.red} !important;
      }

      .ant-form-item-has-error .ant-input,
      .ant-form-item-has-error .ant-select-selector,
      .ant-form-item-has-error .react-tel-input .form-control {
        border-color: ${colors.red} !important;
      }

      .ant-form-item-explain-error {
        color: ${colors.red};
        font-size: 12px;
        margin-top: 4px;
      }

      .ant-input.ant-input-disabled {
        color: ${colors.blue};
        background: none;
        border: none;
        padding: 0;
      }
    }

    .skeleton {
      text-align: center;
      width: 258px;
    }

    .skeleton-button {
      text-align: center;
      width: 150px;
    }
  }

  @media screen and (max-width: 900px) {
    .row {
      justify-content: center;
      flex-direction: column-reverse;
    }
  }
`;

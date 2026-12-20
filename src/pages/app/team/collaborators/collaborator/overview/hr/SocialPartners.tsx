import { EasyOnlineStatus, fetchEasyOnlineStatus } from '@/pages/app/settings/integrations/easy-online/api';
import { secretariatName } from '@/pages/app/settings/integrations/easy-online/installed';
import { Col, Form, Input, Row, Select } from 'antd';
import moment from 'moment';
import 'moment-timezone';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { IResponse } from '.';
import { SelectValue } from 'antd/es/select';
moment.tz.setDefault('Atlantic/Reykjavik');

const { Option } = Select;

/** The EasyPay HR partner every secretariat on the EasyPay engine shares (Horecafocus, Ceges, ...). */
const EASY_ONLINE_PARTNER_ID = '1';

interface Props {
  className?: string;
  socialPartners: IResponse['meta'][0];
}

const SocialPartners: React.FC<Props> = ({ className, socialPartners }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const [activeSsaId, setActiveSsaId] = useState<string>(
    socialPartners ? (socialPartners.length == 1 ? socialPartners[0].id : '') : '',
  );

  // The account's link with its social secretariat on EasyPay (v4); null when it has none or it cannot be read.
  const [easyOnline, setEasyOnline] = useState<EasyOnlineStatus | null>(null);

  useEffect(() => {
    let current = true;
    fetchEasyOnlineStatus()
      .then((status) => current && setEasyOnline(status))
      .catch(() => current && setEasyOnline(null));
    return () => {
      current = false;
    };
  }, []);

  // Linked to its secretariat, the account reads the shared partner under the secretariat's name.
  const secretariat = easyOnline?.state === 'active' ? secretariatName(easyOnline.secretariat) : '';

  const onChangeSsa = (value: SelectValue) => {
    setActiveSsaId(value as string);
  };

  return (
    <div className={className}>
      <h4>{t('USERS.USER.SETTINGS.LINKED_HR_PARTNER')}</h4>

      <Form.Item noStyle shouldUpdate={(previous, next) => previous.socialPartnerId !== next.socialPartnerId}>
        {({ getFieldValue }) => {
          // The worker number of a person on the secretariat's partner comes from its nightly import: edited
          // here, it would be overwritten; another partner would cut the export and the leave codes off.
          const synced = !!secretariat && String(getFieldValue('socialPartnerId') ?? '') === EASY_ONLINE_PARTNER_ID;

          return (
            <Row gutter={[20, 10]}>
              <Col lg={8} md={12} style={{ width: '100%' }}>
                <Form.Item name={['socialPartnerId']}>
                  <Select
                    disabled={synced}
                    style={{ minWidth: 120 }}
                    getPopupContainer={(trigger) => trigger}
                    showSearch
                    placeholder={t('FORMS.HR_PARTNER_PLACEHOLDER')}
                    optionFilterProp="children"
                    filterOption={(input, option) => option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
                    onChange={onChangeSsa}
                  >
                    {(socialPartners || []).map((socialPartner) => (
                      <Option key={socialPartner.id} value={socialPartner.id!}>
                        {secretariat && String(socialPartner.id) === EASY_ONLINE_PARTNER_ID
                          ? t('EASY_ONLINE.HR.PARTNER_LABEL', { secretariat })
                          : socialPartner.name}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>
              <Col lg={8} md={12} style={{ width: '100%' }}>
                <Form.Item
                  name={'contractNumber'}
                  extra={synced ? t('EASY_ONLINE.HR.NUMBER_HINT', { secretariat }) : undefined}
                >
                  <Input placeholder={t('CONTRACTS.CONTRACT_NUMBER')} readOnly={synced} disabled={synced} />
                </Form.Item>
              </Col>
              {activeSsaId == '22' && (
                <Col lg={8} md={12} style={{ width: '100%' }}>
                  <Form.Item name={'extraNumber'}>
                    <Input placeholder={t('CONTRACTS.EXTRA_NUMBER')} />
                  </Form.Item>
                </Col>
              )}
            </Row>
          );
        }}
      </Form.Item>
    </div>
  );
};

export default styled(SocialPartners)`
  .form-list {
    display: flex;
    align-items: center;
    margin-top: 10px;
    margin-bottom: 10px !important;

    .ant-row.ant-form-item {
      margin-bottom: 0;
    }
  }
`;

import ContainerView from '@/layouts/ContainerView';
import { handleError } from '@/utils';
import {
  BarChartOutlined,
  CopyOutlined,
  DeleteOutlined,
  DownloadOutlined,
  DownOutlined,
  EditOutlined,
  EyeOutlined,
  HistoryOutlined,
  LinkOutlined,
  SwapOutlined,
  UserAddOutlined,
} from '@ant-design/icons';
import { faHubspot } from '@fortawesome/free-brands-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Button, DatePicker, Form, Input, message, Modal, Popconfirm, Select, Table, Tag, Tooltip } from 'antd';
import Axios from 'axios';
import moment, { Moment } from 'moment';
import React, { useEffect, useMemo, useState } from 'react';
import { useHistory } from 'react-router-dom';
import styled, { createGlobalStyle } from 'styled-components';
import ModalSwitchToNewPricing from '@/pages/app/super-admin/accounting/pricing-migration/ModalSwitchToNewPricing';
import OfferLogsModal from './OfferLogsModal';

const API = `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/offers`;

interface OfferRow {
  id: string;
  hash: string;
  public_url: string;
  status: 'draft' | 'viewed' | 'accepted' | 'refused' | 'expired';
  views: number;
  pack: string | null;
  billing_period: 'monthly' | 'yearly';
  accepted_billing_period: 'monthly' | 'yearly' | null;
  onboarding_pack: string | null;
  onboarding_price: number | null;
  accepted_company: string | null;
  accepted_email: string | null;
  created_by: string | null;
  created_at: string;
  expires_at: string | null;
  viewed_at: string | null;
  accepted_at: string | null;
  refused_at: string | null;
  language: string;
  hubspot_deal_id: string | null;
  hubspot_deal_url: string | null;
  vat_account_exists: boolean;
  vat_account_company: string | null;
}

const STATUS_LABELS: Record<OfferRow['status'], { label: string; color: string }> = {
  draft: { label: 'Envoyée', color: 'blue' },
  viewed: { label: 'Vue', color: 'purple' },
  accepted: { label: 'Acceptée', color: 'green' },
  refused: { label: 'Refusée', color: 'red' },
  expired: { label: 'Expirée', color: 'orange' },
};

const PERIOD_LABELS: Record<OfferRow['billing_period'], string> = { monthly: 'Mensuel', yearly: 'Annuel' };

const STORAGE_KEY = 'accounting.offers.filters';

interface Props {
  className?: string;
}

const SuperAdminAccountingOffers: React.FC<Props> = ({ className }) => {
  const history = useHistory();
  const [offers, setOffers] = useState<OfferRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<OfferRow['status'][]>([]);
  const [salesFilter, setSalesFilter] = useState<string[]>([]);
  const [dates, setDates] = useState<[Moment, Moment]>([
    moment().subtract(6, 'months').startOf('day'),
    moment().endOf('day'),
  ]);
  const [initialized, setInitialized] = useState(false);
  const [logsOfferId, setLogsOfferId] = useState<string | null>(null);
  const [editOfferId, setEditOfferId] = useState<string | null>(null);
  const [hubspotEditOfferId, setHubspotEditOfferId] = useState<string | null>(null);
  const [hubspotForm] = Form.useForm();
  const [hubspotSaving, setHubspotSaving] = useState(false);
  const [statsVisible, setStatsVisible] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.search) setSearch(parsed.search);
        if (Array.isArray(parsed.statusFilter)) setStatusFilter(parsed.statusFilter);
        if (Array.isArray(parsed.salesFilter)) setSalesFilter(parsed.salesFilter);
        if (parsed.dates) setDates([moment(parsed.dates[0]), moment(parsed.dates[1])]);
      } catch {}
    }
    const savedStatsVisible = localStorage.getItem('accounting.offers.statsVisible');
    if (savedStatsVisible !== null) setStatsVisible(savedStatsVisible === 'true');
    setInitialized(true);
  }, []);

  useEffect(() => {
    if (!initialized) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ search, statusFilter, salesFilter, dates }));
  }, [search, statusFilter, salesFilter, dates, initialized]);

  useEffect(() => {
    if (!initialized) return;
    localStorage.setItem('accounting.offers.statsVisible', String(statsVisible));
  }, [statsVisible, initialized]);

  const fetchOffers = () => {
    setLoading(true);
    Axios.get(API, {
      params: {
        start: dates[0].format('YYYY-MM-DD'),
        end: dates[1].format('YYYY-MM-DD'),
        q: search || undefined,
        status: statusFilter.length > 0 ? statusFilter : undefined,
      },
    })
      .then(({ data }) => setOffers(data.offers))
      .catch(handleError)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!initialized) return;
    fetchOffers();
  }, [dates, initialized]);

  const salesOptions = useMemo(() => {
    const unique = new Set<string>();
    offers.forEach((o) => {
      if (o.created_by) unique.add(o.created_by);
    });
    return Array.from(unique).sort((a, b) => a.localeCompare(b));
  }, [offers]);

  const filtered = useMemo(() => {
    return offers.filter((o) => {
      if (statusFilter.length > 0 && !statusFilter.includes(o.status)) return false;
      if (salesFilter.length > 0 && !salesFilter.includes(o.created_by || '')) return false;
      if (search) {
        const s = search.toLowerCase();
        return (
          (o.accepted_company || '').toLowerCase().includes(s) ||
          (o.accepted_email || '').toLowerCase().includes(s) ||
          o.hash.toLowerCase().includes(s) ||
          (o.pack || '').toLowerCase().includes(s)
        );
      }
      return true;
    });
  }, [offers, statusFilter, salesFilter, search]);

  const stats = useMemo(() => computeOfferStats(filtered), [filtered]);

  const copyLink = (url: string) => {
    navigator.clipboard.writeText(url).then(() => message.success('Lien copié'));
  };

  const downloadPdf = (id: string) => {
    Axios.get(`${API}/${id}/pdf`, { responseType: 'blob' })
      .then((response) => {
        const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
        const disposition = response.headers['content-disposition'];
        const match = disposition ? disposition.match(/filename="?([^"]+)"?/) : null;
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', match && match[1] ? match[1] : `offer-${id}.pdf`);
        document.body.appendChild(link);
        link.click();
        link.parentNode?.removeChild(link);
        window.URL.revokeObjectURL(url);
      })
      .catch(handleError);
  };

  const deleteOffer = (id: string) => {
    Axios.delete(`${API}/${id}`)
      .then(() => {
        message.success('Offre supprimée');
        setOffers((prev) => prev.filter((o) => o.id !== id));
      })
      .catch(handleError);
  };

  const editingHubspotOffer = useMemo(() => offers.find((o) => o.id === hubspotEditOfferId) || null, [
    offers,
    hubspotEditOfferId,
  ]);

  const openHubspotEdit = (row: OfferRow) => {
    hubspotForm.setFieldsValue({ hubspot_deal_id: row.hubspot_deal_id || '' });
    setHubspotEditOfferId(row.id);
  };

  const closeHubspotEdit = () => {
    setHubspotEditOfferId(null);
    hubspotForm.resetFields();
  };

  const submitHubspotDeal = (values: { hubspot_deal_id: string }) => {
    if (!hubspotEditOfferId) return;
    setHubspotSaving(true);
    Axios.patch(`${API}/${hubspotEditOfferId}/hubspot-deal`, {
      hubspot_deal_id: (values.hubspot_deal_id || '').trim() || null,
    })
      .then(({ data }) => {
        setOffers((prev) =>
          prev.map((o) =>
            o.id === hubspotEditOfferId
              ? { ...o, hubspot_deal_id: data.hubspot_deal_id, hubspot_deal_url: data.hubspot_deal_url }
              : o,
          ),
        );
        message.success(data.hubspot_deal_id ? 'Deal HubSpot lié' : 'Deal HubSpot retiré');
        closeHubspotEdit();
      })
      .catch(handleError)
      .finally(() => setHubspotSaving(false));
  };

  const formatPrice = (centimes: number | null) =>
    centimes != null
      ? `${(centimes / 100).toLocaleString('fr-BE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`
      : '—';

  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
    },
    {
      title: 'Statut',
      dataIndex: 'status',
      key: 'status',
      render: (status: OfferRow['status']) => (
        <Tag color={STATUS_LABELS[status].color}>{STATUS_LABELS[status].label}</Tag>
      ),
    },
    {
      title: 'Société',
      dataIndex: 'accepted_company',
      key: 'accepted_company',
      render: (company: string | null, row: OfferRow) => company || <span style={{ color: '#bfbfbf' }}>—</span>,
    },
    { title: 'Pack', dataIndex: 'pack', key: 'pack' },
    {
      title: 'Période',
      key: 'billing_period',
      render: (_: any, row: OfferRow) => {
        const period = row.accepted_billing_period || row.billing_period;
        if (period === row.billing_period) {
          return PERIOD_LABELS[period];
        }
        const offered = PERIOD_LABELS[row.billing_period];
        const accepted = PERIOD_LABELS[period];
        return (
          <Tooltip
            title={`Offre envoyée en ${offered.toLowerCase()}, le client a accepté en ${accepted.toLowerCase()}`}
          >
            <Tag color="orange" icon={<SwapOutlined />}>
              <s>{offered}</s> → {accepted}
            </Tag>
          </Tooltip>
        );
      },
    },
    {
      title: 'Onboarding',
      key: 'onboarding',
      render: (_: any, row: OfferRow) =>
        row.onboarding_pack ? (
          <span style={{ color: '#4338CA' }}>
            {row.onboarding_pack.charAt(0).toUpperCase() + row.onboarding_pack.slice(1)} —{' '}
            {formatPrice(row.onboarding_price)}
          </span>
        ) : (
          <span style={{ color: '#bfbfbf' }}>—</span>
        ),
    },
    {
      title: 'Vues',
      dataIndex: 'views',
      key: 'views',
      align: 'center' as const,
      render: (views: number) => (
        <span>
          <EyeOutlined style={{ marginRight: 4 }} />
          {views}
        </span>
      ),
    },
    {
      title: 'Créée le',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (d: string) => moment(d).format('DD/MM/YYYY'),
    },
    {
      title: 'Expire le',
      dataIndex: 'expires_at',
      key: 'expires_at',
      render: (d: string | null) => (d ? moment(d).format('DD/MM/YYYY') : '—'),
    },
    {
      title: 'Créée par',
      dataIndex: 'created_by',
      key: 'created_by',
    },
    {
      title: 'Actions',
      key: 'actions',
      align: 'right' as const,
      render: (_: any, row: OfferRow) => (
        <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }} onClick={(e) => e.stopPropagation()}>
          <Tooltip title="Copier le lien">
            <Button type="ghost" size="small" icon={<CopyOutlined />} onClick={() => copyLink(row.public_url)} />
          </Tooltip>
          <Tooltip title="Ouvrir la page publique">
            <Button
              type="ghost"
              size="small"
              icon={<LinkOutlined />}
              onClick={() => window.open(`${row.public_url}?preview=1`, '_blank')}
            />
          </Tooltip>
          <Tooltip title="Télécharger PDF">
            <Button type="ghost" size="small" icon={<DownloadOutlined />} onClick={() => downloadPdf(row.id)} />
          </Tooltip>
          <Tooltip title="Voir l'activité du client">
            <Button type="ghost" size="small" icon={<HistoryOutlined />} onClick={() => setLogsOfferId(row.id)} />
          </Tooltip>
          <Tooltip title={row.status === 'accepted' ? 'Offre acceptée — non modifiable' : "Modifier l'offre"}>
            <Button
              type="ghost"
              size="small"
              icon={<EditOutlined />}
              disabled={row.status === 'accepted'}
              onClick={() => setEditOfferId(row.id)}
            />
          </Tooltip>
          {row.status === 'accepted' && (
            <Tooltip
              title={
                row.vat_account_exists
                  ? `Un compte existe déjà avec ce numéro de TVA${
                      row.vat_account_company ? ` (${row.vat_account_company})` : ''
                    }`
                  : 'Créer un compte pré-rempli'
              }
            >
              <span style={{ cursor: row.vat_account_exists ? 'not-allowed' : 'pointer', display: 'inline-flex' }}>
                <Button
                  type="primary"
                  size="small"
                  icon={<UserAddOutlined />}
                  disabled={row.vat_account_exists}
                  style={row.vat_account_exists ? { pointerEvents: 'none' } : undefined}
                  onClick={() =>
                    !row.vat_account_exists && history.push(`/app/super-admin/accounts/new/new?fromOffer=${row.id}`)
                  }
                />
              </span>
            </Tooltip>
          )}
          {row.hubspot_deal_id ? (
            <Popconfirm
              overlayClassName="hubspot-popconfirm"
              title={
                <HubspotPopTitle>
                  <HubspotPopHeadline>Deal HubSpot lié</HubspotPopHeadline>
                  <HubspotPopId>#{row.hubspot_deal_id}</HubspotPopId>
                </HubspotPopTitle>
              }
              okText="Aller sur HubSpot"
              cancelText="Modifier"
              onConfirm={() => row.hubspot_deal_url && window.open(row.hubspot_deal_url, '_blank')}
              onCancel={() => openHubspotEdit(row)}
              icon={<FontAwesomeIcon icon={faHubspot} style={{ color: HUBSPOT_ORANGE }} />}
              placement="topRight"
            >
              <HubspotButton $linked size="small">
                <FontAwesomeIcon icon={faHubspot} />
              </HubspotButton>
            </Popconfirm>
          ) : (
            <Tooltip title="Lier un deal HubSpot">
              <HubspotButton $linked={false} size="small" onClick={() => openHubspotEdit(row)}>
                <FontAwesomeIcon icon={faHubspot} />
              </HubspotButton>
            </Tooltip>
          )}
          <Popconfirm
            title="Supprimer cette offre ?"
            onConfirm={() => deleteOffer(row.id)}
            okText="Oui"
            cancelText="Non"
          >
            <Button type="ghost" size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </div>
      ),
    },
  ];

  return (
    <ContainerView className={className}>
      <HubspotPopconfirmStyles />
      <header>
        <div className="top">
          <div className="left">
            <h2>{filtered.length} Offers</h2>
          </div>
          <div className="right">
            <Button type="primary" onClick={() => history.push('/app/super-admin/accounting/pricing-simulator')}>
              <i className="icon-plus" /> Create new offer
            </Button>
          </div>
        </div>
        <div className="bottom">
          <DatePicker.RangePicker
            allowClear={false}
            format="L"
            value={dates}
            onChange={(d) => d && setDates([d[0]!, d[1]!])}
          />
          <div>
            <Input
              allowClear
              placeholder="Search"
              prefix={<i className="icon-search" />}
              onChange={(e) => setSearch(e.target.value)}
              value={search}
            />
          </div>
          <div>
            <Select
              mode="multiple"
              allowClear
              showSearch
              optionFilterProp="children"
              placeholder="Status"
              style={{ minWidth: 250 }}
              dropdownMatchSelectWidth={false}
              value={statusFilter}
              onChange={(v) => setStatusFilter(v)}
            >
              {Object.entries(STATUS_LABELS).map(([key, { label }]) => (
                <Select.Option key={key} value={key}>
                  {label}
                </Select.Option>
              ))}
            </Select>
          </div>
          <div>
            <Select
              mode="multiple"
              allowClear
              showSearch
              optionFilterProp="children"
              placeholder="Sales"
              style={{ minWidth: 250 }}
              dropdownMatchSelectWidth={false}
              value={salesFilter}
              onChange={(v) => setSalesFilter(v)}
            >
              {salesOptions.map((email) => (
                <Select.Option key={email} value={email}>
                  {email}
                </Select.Option>
              ))}
            </Select>
          </div>
        </div>
      </header>
      {stats && (
        <StatsSection>
          <StatsHeader>
            <StatsHeaderTitle>
              <BarChartOutlined /> Statistiques
              <StatsHeaderCount>
                · {stats.total} offre{stats.total > 1 ? 's' : ''}
              </StatsHeaderCount>
            </StatsHeaderTitle>
            <Button type="text" size="small" onClick={() => setStatsVisible((v) => !v)}>
              {statsVisible ? 'Masquer' : 'Afficher'}{' '}
              <DownOutlined rotate={statsVisible ? 180 : 0} style={{ fontSize: 11 }} />
            </Button>
          </StatsHeader>
          {statsVisible && <OfferStats stats={stats} />}
        </StatsSection>
      )}
      <Table
        columns={columns as any}
        dataSource={filtered}
        loading={loading}
        rowKey="id"
        pagination={{ pageSize: 50 }}
      />
      <OfferLogsModal visible={logsOfferId !== null} offerId={logsOfferId} onClose={() => setLogsOfferId(null)} />
      <ModalSwitchToNewPricing
        visible={editOfferId !== null}
        onClose={() => setEditOfferId(null)}
        onSuccess={() => {
          setEditOfferId(null);
          fetchOffers();
        }}
        accountId="new"
        accountName=""
        setupMode
        editOfferId={editOfferId}
      />
      <HubspotModalStyles />
      <Modal
        visible={hubspotEditOfferId !== null}
        onCancel={closeHubspotEdit}
        title={null}
        footer={null}
        destroyOnClose
        closable={false}
        wrapClassName="hubspot-edit-modal-wrap"
        width={460}
        bodyStyle={{ padding: 0 }}
      >
        <HubspotModalHero>
          <HubspotModalClose onClick={closeHubspotEdit} aria-label="Fermer">
            ×
          </HubspotModalClose>
          <HubspotModalIconWrap>
            <FontAwesomeIcon icon={faHubspot} />
          </HubspotModalIconWrap>
          <HubspotModalTitle>
            {editingHubspotOffer?.hubspot_deal_id ? 'Modifier le deal HubSpot' : 'Lier un deal HubSpot'}
          </HubspotModalTitle>
          <HubspotModalSubtitle>
            {editingHubspotOffer?.hubspot_deal_id
              ? `Deal actuel : #${editingHubspotOffer.hubspot_deal_id}`
              : 'Associe cette offre à un deal de ton pipeline HubSpot.'}
          </HubspotModalSubtitle>
        </HubspotModalHero>

        <HubspotModalBody>
          <Form form={hubspotForm} layout="vertical" onFinish={submitHubspotDeal} requiredMark={false}>
            <Form.Item
              name="hubspot_deal_id"
              label={<HubspotFieldLabel>ID du deal</HubspotFieldLabel>}
              rules={[{ pattern: /^[0-9]*$/, message: "L'ID doit être numérique" }]}
            >
              <HubspotInput placeholder="ex. 123456789" autoFocus size="large" />
            </Form.Item>

            <HubspotHint>
              <HubspotHintIcon>💡</HubspotHintIcon>
              <HubspotHintText>
                L'identifiant numérique visible dans l'URL du deal sur HubSpot. Laisse vide pour délier l'offre.
              </HubspotHintText>
            </HubspotHint>

            <HubspotModalFooter>
              <Button onClick={closeHubspotEdit} size="large">
                Annuler
              </Button>
              <HubspotSubmitButton type="primary" htmlType="submit" loading={hubspotSaving} size="large">
                {editingHubspotOffer?.hubspot_deal_id ? 'Mettre à jour' : 'Lier le deal'}
              </HubspotSubmitButton>
            </HubspotModalFooter>
          </Form>
        </HubspotModalBody>
      </Modal>
    </ContainerView>
  );
};

const HUBSPOT_ORANGE = '#FF7A59';
const HUBSPOT_ORANGE_DARK = '#E85F3D';

const HubspotPopconfirmStyles = createGlobalStyle`
  .hubspot-popconfirm.ant-popover {
    max-width: none;
  }
  .hubspot-popconfirm .ant-popover-inner {
    border-radius: 10px;
    box-shadow: 0 10px 32px -8px rgba(17, 24, 39, 0.18);
  }
  .hubspot-popconfirm .ant-popover-inner-content {
    padding: 16px 18px;
    min-width: 320px;
  }
  .hubspot-popconfirm .ant-popover-message {
    padding: 0 0 14px;
    align-items: flex-start;
  }
  .hubspot-popconfirm .ant-popover-message-title {
    padding-left: 28px;
  }
  .hubspot-popconfirm .ant-popover-message > .anticon,
  .hubspot-popconfirm .ant-popover-message > .ant-popover-message-icon {
    font-size: 18px;
    top: 2px;
  }
  .hubspot-popconfirm .ant-popover-buttons {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    flex-wrap: nowrap;
    gap: 8px;
    margin: 0;
  }
  .hubspot-popconfirm .ant-popover-buttons .ant-btn {
    margin: 0;
    white-space: nowrap;
    height: 32px;
    padding: 0 14px;
    border-radius: 6px;
    font-weight: 500;
  }
  .hubspot-popconfirm .ant-popover-buttons .ant-btn:not(.ant-btn-primary) {
    border-color: #d9d9d9;
    color: #51657A;
  }
  .hubspot-popconfirm .ant-popover-buttons .ant-btn:not(.ant-btn-primary):hover {
    border-color: ${HUBSPOT_ORANGE};
    color: ${HUBSPOT_ORANGE};
  }
  .hubspot-popconfirm .ant-popover-buttons .ant-btn-primary {
    background: ${HUBSPOT_ORANGE};
    border-color: ${HUBSPOT_ORANGE};
  }
  .hubspot-popconfirm .ant-popover-buttons .ant-btn-primary:hover,
  .hubspot-popconfirm .ant-popover-buttons .ant-btn-primary:focus {
    background: ${HUBSPOT_ORANGE_DARK};
    border-color: ${HUBSPOT_ORANGE_DARK};
  }
`;

const HubspotModalStyles = createGlobalStyle`
  .hubspot-edit-modal-wrap .ant-modal-content {
    border-radius: 14px;
    overflow: hidden;
    box-shadow: 0 24px 64px -16px rgba(17, 24, 39, 0.28);
  }
  .hubspot-edit-modal-wrap .ant-modal-body {
    padding: 0;
  }
`;

const HubspotModalHero = styled.div`
  position: relative;
  background: linear-gradient(135deg, ${HUBSPOT_ORANGE} 0%, ${HUBSPOT_ORANGE_DARK} 100%);
  padding: 28px 28px 24px;
  color: #ffffff;
  text-align: center;
`;

const HubspotModalClose = styled.button`
  position: absolute;
  top: 12px;
  right: 14px;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.18);
  border: none;
  color: #ffffff;
  font-size: 20px;
  line-height: 1;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  transition: background 0.15s ease;

  &:hover {
    background: rgba(255, 255, 255, 0.3);
  }
`;

const HubspotModalIconWrap = styled.div`
  width: 56px;
  height: 56px;
  margin: 0 auto 14px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.18);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 30px;
  backdrop-filter: blur(4px);
`;

const HubspotModalTitle = styled.div`
  font-size: 19px;
  font-weight: 700;
  letter-spacing: -0.2px;
  line-height: 1.3;
`;

const HubspotModalSubtitle = styled.div`
  font-size: 13px;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.88);
  margin-top: 6px;
`;

const HubspotModalBody = styled.div`
  padding: 24px 28px 24px;
  background: #ffffff;
`;

const HubspotFieldLabel = styled.span`
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: #51657a;
`;

const HubspotInput = styled(Input)`
  &.ant-input,
  & .ant-input {
    border-radius: 8px;
    border-color: #e5e7eb;
    font-size: 15px;
    font-variant-numeric: tabular-nums;
    height: 44px;
  }
  &.ant-input:focus,
  &.ant-input-focused,
  & .ant-input:focus {
    border-color: ${HUBSPOT_ORANGE};
    box-shadow: 0 0 0 3px rgba(255, 122, 89, 0.12);
  }
  &.ant-input:hover,
  & .ant-input:hover {
    border-color: ${HUBSPOT_ORANGE};
  }
`;

const HubspotHint = styled.div`
  display: flex;
  gap: 10px;
  padding: 10px 12px;
  background: #fff7f4;
  border: 1px solid #ffe0d6;
  border-radius: 8px;
  margin: -8px 0 20px;
`;

const HubspotHintIcon = styled.div`
  font-size: 14px;
  line-height: 1.4;
  flex-shrink: 0;
`;

const HubspotHintText = styled.div`
  font-size: 12px;
  line-height: 1.5;
  color: #6b5040;
`;

const HubspotModalFooter = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding-top: 4px;
`;

const HubspotSubmitButton = styled(Button)`
  &.ant-btn-primary {
    background: ${HUBSPOT_ORANGE};
    border-color: ${HUBSPOT_ORANGE};
    font-weight: 600;
  }
  &.ant-btn-primary:hover,
  &.ant-btn-primary:focus {
    background: ${HUBSPOT_ORANGE_DARK};
    border-color: ${HUBSPOT_ORANGE_DARK};
  }
`;

const HubspotPopTitle = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

const HubspotPopHeadline = styled.div`
  font-size: 14px;
  font-weight: 600;
  color: #1f2c3d;
`;

const HubspotPopId = styled.div`
  font-size: 12px;
  color: #51657a;
  font-variant-numeric: tabular-nums;
`;

const HubspotButton = styled(Button)<{ $linked: boolean }>`
  &.ant-btn {
    border: 1px solid ${(p) => (p.$linked ? HUBSPOT_ORANGE : '#d9d9d9')};
    background: ${(p) => (p.$linked ? HUBSPOT_ORANGE : 'transparent')};
    color: ${(p) => (p.$linked ? '#ffffff' : HUBSPOT_ORANGE)};
    transition: all 0.15s ease;
  }
  &.ant-btn:hover,
  &.ant-btn:focus {
    border-color: ${HUBSPOT_ORANGE};
    background: ${(p) => (p.$linked ? '#FF8B6F' : 'rgba(255, 122, 89, 0.08)')};
    color: ${(p) => (p.$linked ? '#ffffff' : HUBSPOT_ORANGE)};
  }
`;

interface OfferStatsData {
  total: number;
  draft: number;
  sent: number;
  viewed: number;
  accepted: number;
  refused: number;
  expired: number;
  acceptanceRate: number;
  refusalRate: number;
  viewRate: number;
  avgHoursToView: number | null;
  avgHoursToAccept: number | null;
  avgHoursToRefuse: number | null;
  avgOnboardingCents: number;
  totalOnboardingCents: number;
  acceptedWithOnboardingCount: number;
  packCounts: Array<{ pack: string; count: number }>;
  billingCounts: { monthly: number; yearly: number };
  perUser: Array<{
    email: string;
    total: number;
    accepted: number;
    refused: number;
    viewed: number;
    acceptanceRate: number;
  }>;
}

const computeOfferStats = (offers: OfferRow[]): OfferStatsData | null => {
  if (offers.length === 0) return null;

  const total = offers.length;
  const draft = offers.filter((o) => o.status === 'draft').length;
  const viewed = offers.filter((o) => o.viewed_at !== null).length;
  const accepted = offers.filter((o) => o.status === 'accepted');
  const refused = offers.filter((o) => o.status === 'refused');
  const expired = offers.filter((o) => o.status === 'expired').length;
  const sent = total - draft;

  const acceptanceRate = sent > 0 ? (accepted.length / sent) * 100 : 0;
  const refusalRate = sent > 0 ? (refused.length / sent) * 100 : 0;
  const viewRate = sent > 0 ? (viewed / sent) * 100 : 0;

  const avgHoursBetween = (items: OfferRow[], endKey: 'viewed_at' | 'accepted_at' | 'refused_at'): number | null => {
    const withBoth = items.filter((o) => o[endKey] !== null && o.created_at);
    if (withBoth.length === 0) return null;
    const sum = withBoth.reduce((acc, o) => {
      const start = moment.utc(o.created_at);
      const end = moment.utc(o[endKey] as string);
      return acc + end.diff(start, 'hours', true);
    }, 0);
    return sum / withBoth.length;
  };

  const avgHoursToView = avgHoursBetween(offers, 'viewed_at');
  const avgHoursToAccept = avgHoursBetween(accepted, 'accepted_at');
  const avgHoursToRefuse = avgHoursBetween(refused, 'refused_at');

  const acceptedWithOnboarding = accepted.filter((o) => o.onboarding_price !== null && o.onboarding_price > 0);
  const totalOnboardingCents = acceptedWithOnboarding.reduce((acc, o) => acc + (o.onboarding_price || 0), 0);
  const avgOnboardingCents =
    acceptedWithOnboarding.length > 0 ? totalOnboardingCents / acceptedWithOnboarding.length : 0;

  const packMap = new Map<string, number>();
  offers.forEach((o) => {
    const key = (o.pack || 'inconnu').toLowerCase();
    packMap.set(key, (packMap.get(key) || 0) + 1);
  });
  const packCounts = Array.from(packMap.entries())
    .map(([pack, count]) => ({ pack, count }))
    .sort((a, b) => b.count - a.count);

  const billingCounts = { monthly: 0, yearly: 0 };
  offers.forEach((o) => {
    const period = o.accepted_billing_period || o.billing_period;
    if (period === 'yearly') billingCounts.yearly += 1;
    else billingCounts.monthly += 1;
  });

  const userMap = new Map<string, { total: number; accepted: number; refused: number; viewed: number }>();
  offers.forEach((o) => {
    const email = o.created_by || 'inconnu';
    const u = userMap.get(email) || { total: 0, accepted: 0, refused: 0, viewed: 0 };
    u.total += 1;
    if (o.status === 'accepted') u.accepted += 1;
    if (o.status === 'refused') u.refused += 1;
    if (o.viewed_at !== null) u.viewed += 1;
    userMap.set(email, u);
  });
  const perUser = Array.from(userMap.entries())
    .map(([email, s]) => ({
      email,
      ...s,
      acceptanceRate: s.total > 0 ? (s.accepted / s.total) * 100 : 0,
    }))
    .sort((a, b) => b.total - a.total);

  return {
    total,
    draft,
    sent,
    viewed,
    accepted: accepted.length,
    refused: refused.length,
    expired,
    acceptanceRate,
    refusalRate,
    viewRate,
    avgHoursToView,
    avgHoursToAccept,
    avgHoursToRefuse,
    avgOnboardingCents,
    totalOnboardingCents,
    acceptedWithOnboardingCount: acceptedWithOnboarding.length,
    packCounts,
    billingCounts,
    perUser,
  };
};

const formatDuration = (hours: number | null): string => {
  if (hours === null) return '—';
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} min`;
  if (hours < 24) return `${hours.toFixed(1)} h`;
  const days = hours / 24;
  if (days < 30) return `${days.toFixed(1)} j`;
  return `${(days / 30).toFixed(1)} mois`;
};

const formatEuros = (cents: number): string =>
  `${(cents / 100).toLocaleString('fr-BE', { minimumFractionDigits: 0, maximumFractionDigits: 0 })} €`;

const PACK_PALETTE = ['#005961', '#22EF84', '#4338CA', '#0891B2', '#EF4444', '#F59E0B', '#9333EA'];

const OfferStats: React.FC<{ stats: OfferStatsData }> = ({ stats }) => {
  const maxPackCount = stats.packCounts.length > 0 ? stats.packCounts[0].count : 0;
  const billingTotal = stats.billingCounts.monthly + stats.billingCounts.yearly;
  const monthlyPct = billingTotal > 0 ? (stats.billingCounts.monthly / billingTotal) * 100 : 0;
  const yearlyPct = billingTotal > 0 ? (stats.billingCounts.yearly / billingTotal) * 100 : 0;

  return (
    <StatsWrap>
      <StatsKpiRow>
        <KpiCard $accent="#005961">
          <KpiLabel>Taux d'acceptation</KpiLabel>
          <KpiValue>{stats.acceptanceRate.toFixed(0)}%</KpiValue>
          <KpiSub>
            {stats.accepted} sur {stats.sent} offre{stats.sent > 1 ? 's' : ''} acceptée{stats.sent > 1 ? 's' : ''}
          </KpiSub>
        </KpiCard>
        <KpiCard $accent="#B91C1C">
          <KpiLabel>Taux de refus</KpiLabel>
          <KpiValue>{stats.refusalRate.toFixed(0)}%</KpiValue>
          <KpiSub>
            {stats.refused} sur {stats.sent} offre{stats.sent > 1 ? 's' : ''} refusée{stats.sent > 1 ? 's' : ''}
          </KpiSub>
        </KpiCard>
        <KpiCard $accent="#4338CA">
          <KpiLabel>Taux de vue</KpiLabel>
          <KpiValue>{stats.viewRate.toFixed(0)}%</KpiValue>
          <KpiSub>
            {stats.viewed} sur {stats.sent} offre{stats.sent > 1 ? 's' : ''} ouverte{stats.sent > 1 ? 's' : ''}
          </KpiSub>
        </KpiCard>
        <KpiCard $accent="#0891B2">
          <KpiLabel>Onboarding moyen</KpiLabel>
          <KpiValue>{formatEuros(stats.avgOnboardingCents)}</KpiValue>
          <KpiSub>
            {stats.acceptedWithOnboardingCount > 0
              ? `${formatEuros(stats.totalOnboardingCents)} cumulés`
              : 'Aucune offre acceptée'}
          </KpiSub>
        </KpiCard>
      </StatsKpiRow>

      <StatsKpiRow $cols={3}>
        <KpiCard $accent="#9333EA">
          <KpiLabel>Délai moyen jusqu'à la vue</KpiLabel>
          <KpiValue>{formatDuration(stats.avgHoursToView)}</KpiValue>
          <KpiSub>après l'envoi de l'offre</KpiSub>
        </KpiCard>
        <KpiCard $accent="#22EF84">
          <KpiLabel>Délai moyen avant acceptation</KpiLabel>
          <KpiValue>{formatDuration(stats.avgHoursToAccept)}</KpiValue>
          <KpiSub>après la création</KpiSub>
        </KpiCard>
        <KpiCard $accent="#F59E0B">
          <KpiLabel>Délai moyen avant refus</KpiLabel>
          <KpiValue>{formatDuration(stats.avgHoursToRefuse)}</KpiValue>
          <KpiSub>après la création</KpiSub>
        </KpiCard>
      </StatsKpiRow>

      <StatsDistributionRow>
        <DistributionCard>
          <DistributionHeader>
            <DistributionTitle>Répartition par pack</DistributionTitle>
            <DistributionTotal>{stats.total} offres</DistributionTotal>
          </DistributionHeader>
          {stats.packCounts.length === 0 ? (
            <DistributionEmpty>Aucune donnée</DistributionEmpty>
          ) : (
            stats.packCounts.map((p, idx) => {
              const widthPct = maxPackCount > 0 ? (p.count / maxPackCount) * 100 : 0;
              const totalPct = stats.total > 0 ? (p.count / stats.total) * 100 : 0;
              return (
                <DistributionRow key={p.pack}>
                  <DistributionLabel>{p.pack.charAt(0).toUpperCase() + p.pack.slice(1)}</DistributionLabel>
                  <DistributionBarWrap>
                    <DistributionBar $width={widthPct} $color={PACK_PALETTE[idx % PACK_PALETTE.length]} />
                  </DistributionBarWrap>
                  <DistributionCount>
                    {p.count} <DistributionPct>· {totalPct.toFixed(0)}%</DistributionPct>
                  </DistributionCount>
                </DistributionRow>
              );
            })
          )}
        </DistributionCard>

        <DistributionCard>
          <DistributionHeader>
            <DistributionTitle>Période de facturation</DistributionTitle>
            <DistributionTotal>{billingTotal} offres</DistributionTotal>
          </DistributionHeader>
          <DistributionRow>
            <DistributionLabel>Mensuel</DistributionLabel>
            <DistributionBarWrap>
              <DistributionBar $width={monthlyPct} $color="#4338CA" />
            </DistributionBarWrap>
            <DistributionCount>
              {stats.billingCounts.monthly} <DistributionPct>· {monthlyPct.toFixed(0)}%</DistributionPct>
            </DistributionCount>
          </DistributionRow>
          <DistributionRow>
            <DistributionLabel>Annuel</DistributionLabel>
            <DistributionBarWrap>
              <DistributionBar $width={yearlyPct} $color="#005961" />
            </DistributionBarWrap>
            <DistributionCount>
              {stats.billingCounts.yearly} <DistributionPct>· {yearlyPct.toFixed(0)}%</DistributionPct>
            </DistributionCount>
          </DistributionRow>
        </DistributionCard>
      </StatsDistributionRow>

      {stats.perUser.length > 0 && (
        <UserStatsCard>
          <DistributionHeader>
            <DistributionTitle>Performance par sales</DistributionTitle>
            <DistributionTotal>
              {stats.perUser.length} commercial{stats.perUser.length > 1 ? 'aux' : ''}
            </DistributionTotal>
          </DistributionHeader>
          <UserStatsTable>
            <UserStatsHeader>
              <span>Sales</span>
              <UserStatsHeaderRight>Créées</UserStatsHeaderRight>
              <UserStatsHeaderRight>Acceptées</UserStatsHeaderRight>
              <UserStatsHeaderRight>Refusées</UserStatsHeaderRight>
              <UserStatsHeaderRight>Vues</UserStatsHeaderRight>
              <UserStatsHeaderRight>Taux acc.</UserStatsHeaderRight>
            </UserStatsHeader>
            {stats.perUser.map((u) => (
              <UserStatsRow key={u.email}>
                <UserStatsEmail title={u.email}>{u.email}</UserStatsEmail>
                <UserStatsCell>{u.total}</UserStatsCell>
                <UserStatsCell>
                  <UserStatsValue $color="#005961">{u.accepted}</UserStatsValue>
                  <UserStatsPct>· {u.total > 0 ? ((u.accepted / u.total) * 100).toFixed(0) : 0}%</UserStatsPct>
                </UserStatsCell>
                <UserStatsCell>
                  <UserStatsValue $color="#B91C1C">{u.refused}</UserStatsValue>
                  <UserStatsPct>· {u.total > 0 ? ((u.refused / u.total) * 100).toFixed(0) : 0}%</UserStatsPct>
                </UserStatsCell>
                <UserStatsCell>
                  <UserStatsValue $color="#4338CA">{u.viewed}</UserStatsValue>
                  <UserStatsPct>· {u.total > 0 ? ((u.viewed / u.total) * 100).toFixed(0) : 0}%</UserStatsPct>
                </UserStatsCell>
                <UserStatsRateCell>
                  <UserStatsRateBarWrap>
                    <UserStatsRateBar $width={u.acceptanceRate} />
                  </UserStatsRateBarWrap>
                  <UserStatsRateText>{u.acceptanceRate.toFixed(0)}%</UserStatsRateText>
                </UserStatsRateCell>
              </UserStatsRow>
            ))}
          </UserStatsTable>
        </UserStatsCard>
      )}
    </StatsWrap>
  );
};

const StatsSection = styled.div`
  padding: 0 15px 15px;
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const StatsHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 2px;
`;

const StatsHeaderTitle = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 600;
  color: #1f2c3d;

  .anticon {
    color: #005961;
  }
`;

const StatsHeaderCount = styled.span`
  font-size: 12px;
  font-weight: 500;
  color: #9ca3af;
`;

const StatsWrap = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const StatsKpiRow = styled.div<{ $cols?: number }>`
  display: grid;
  grid-template-columns: repeat(${(p) => p.$cols ?? 4}, 1fr);
  gap: 12px;

  @media (max-width: 1100px) {
    grid-template-columns: repeat(2, 1fr);
  }
`;

const KpiCard = styled.div<{ $accent: string }>`
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 14px 16px;
  position: relative;
  overflow: hidden;
  transition: box-shadow 0.15s ease, transform 0.15s ease;

  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    bottom: 0;
    width: 3px;
    background: ${(p) => p.$accent};
  }

  &:hover {
    box-shadow: 0 4px 16px -6px rgba(17, 24, 39, 0.12);
    transform: translateY(-1px);
  }
`;

const KpiLabel = styled.div`
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: #9ca3af;
  margin-bottom: 8px;
`;

const KpiValue = styled.div`
  font-size: 26px;
  font-weight: 700;
  color: #1f2c3d;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
`;

const KpiSub = styled.div`
  font-size: 12px;
  color: #51657a;
  margin-top: 6px;
`;

const StatsDistributionRow = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;

  @media (max-width: 900px) {
    grid-template-columns: 1fr;
  }
`;

const DistributionCard = styled.div`
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 14px 16px;
`;

const DistributionHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 10px;
`;

const DistributionTitle = styled.div`
  font-size: 13px;
  font-weight: 600;
  color: #1f2c3d;
`;

const DistributionTotal = styled.div`
  font-size: 11px;
  color: #9ca3af;
  font-weight: 500;
`;

const DistributionRow = styled.div`
  display: grid;
  grid-template-columns: 80px 1fr auto;
  align-items: center;
  gap: 10px;
  padding: 5px 0;
`;

const DistributionLabel = styled.div`
  font-size: 12px;
  color: #1f2c3d;
  font-weight: 500;
`;

const DistributionBarWrap = styled.div`
  height: 8px;
  background: #f3f4f6;
  border-radius: 999px;
  overflow: hidden;
`;

const DistributionBar = styled.div<{ $width: number; $color: string }>`
  width: ${(p) => p.$width}%;
  height: 100%;
  background: ${(p) => p.$color};
  border-radius: 999px;
  transition: width 0.3s ease;
`;

const DistributionCount = styled.div`
  font-size: 12px;
  color: #1f2c3d;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  min-width: 50px;
  text-align: right;
`;

const DistributionPct = styled.span`
  color: #9ca3af;
  font-weight: 500;
  font-size: 11px;
`;

const DistributionEmpty = styled.div`
  font-size: 12px;
  color: #9ca3af;
  font-style: italic;
  padding: 8px 0;
`;

const UserStatsCard = styled.div`
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 14px 16px;
`;

const UserStatsTable = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

const UserStatsHeader = styled.div`
  display: grid;
  grid-template-columns: minmax(180px, 2fr) 70px 110px 110px 110px 130px;
  gap: 12px;
  padding: 8px 10px;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.4px;
  color: #9ca3af;
  border-bottom: 1px solid #f3f4f6;

  @media (max-width: 900px) {
    grid-template-columns: minmax(140px, 2fr) 50px 80px 80px 80px 100px;
    font-size: 10px;
    gap: 8px;
  }
`;

const UserStatsHeaderRight = styled.span`
  text-align: right;
`;

const UserStatsRow = styled.div`
  display: grid;
  grid-template-columns: minmax(180px, 2fr) 70px 110px 110px 110px 130px;
  gap: 12px;
  padding: 8px 10px;
  align-items: center;
  border-radius: 6px;
  transition: background 0.12s ease;

  &:hover {
    background: #f9fafb;
  }

  @media (max-width: 900px) {
    grid-template-columns: minmax(140px, 2fr) 50px 80px 80px 80px 100px;
    gap: 8px;
  }
`;

const UserStatsEmail = styled.div`
  font-size: 13px;
  font-weight: 500;
  color: #1f2c3d;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const UserStatsCell = styled.div`
  font-size: 13px;
  color: #1f2c3d;
  font-variant-numeric: tabular-nums;
  text-align: right;
`;

const UserStatsValue = styled.span<{ $color: string }>`
  font-weight: 600;
  color: ${(p) => p.$color};
`;

const UserStatsPct = styled.span`
  font-size: 11px;
  color: #9ca3af;
  margin-left: 2px;
`;

const UserStatsRateCell = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const UserStatsRateBarWrap = styled.div`
  flex: 1;
  height: 6px;
  background: #f3f4f6;
  border-radius: 999px;
  overflow: hidden;
`;

const UserStatsRateBar = styled.div<{ $width: number }>`
  width: ${(p) => p.$width}%;
  height: 100%;
  background: linear-gradient(90deg, #005961, #22ef84);
  border-radius: 999px;
  transition: width 0.3s ease;
`;

const UserStatsRateText = styled.div`
  font-size: 12px;
  font-weight: 700;
  color: #005961;
  font-variant-numeric: tabular-nums;
  min-width: 36px;
  text-align: right;
`;

export default styled(SuperAdminAccountingOffers)`
  header {
    padding: 15px;
    display: flex;
    flex-direction: column;
    gap: 10px;

    h2 {
      font-weight: bold;
      margin: 0;
    }

    .top {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .bottom {
      display: flex;
      align-items: center;
      gap: 10px;
    }
  }

  .ant-table-tbody .ant-table-cell {
    padding: 8px 15px !important;
  }
`;

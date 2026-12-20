import ContainerView from '@/layouts/ContainerView';
import TableView from '@/layouts/TableView';
import { InboxOutlined, DeleteOutlined, ReloadOutlined } from '@ant-design/icons';
import {
  Button,
  Card,
  Divider,
  Input,
  InputNumber,
  message,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  Upload,
  UploadProps,
} from 'antd';
import Axios from 'axios';
import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import AiSubNav from '../AiSubNav';

interface Props {
  className?: string;
}

interface AiDocument {
  id: number;
  original_filename: string;
  doc_type: string;
  country: string | null;
  status: 'indexed' | 'processing' | 'failed';
  chunks_count: number | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
  link: string | null;
}

const BASE = `${process.env.REACT_APP_API_URL}/v3/admin/ai-documents`;

const COUNTRIES = [
  { value: '', label: 'Universel (tous pays)' },
  { value: 'BE', label: 'Belgique (BE)' },
  { value: 'FR', label: 'France (FR)' },
  { value: 'LU', label: 'Luxembourg (LU)' },
  { value: 'NL', label: 'Pays-Bas (NL)' },
  { value: 'ES', label: 'Espagne (ES)' },
  { value: 'CH', label: 'Suisse (CH)' },
];

const DOC_TYPES = ['legal', 'cct', 'policy', 'faq', 'web', 'document'];

const STATUS_COLOR: Record<string, string> = {
  indexed: 'green',
  processing: 'blue',
  failed: 'red',
};

const AppSuperAdminAiKnowledgePage: React.FC<Props> = ({ className }) => {
  const [country, setCountry] = useState<string>('BE');
  const [docType, setDocType] = useState<string>('legal');
  const [urls, setUrls] = useState<string>('');
  const [scope, setScope] = useState<'page' | 'directory' | 'domain'>('page');
  const [maxPages, setMaxPages] = useState<number>(25);
  const [indexingUrl, setIndexingUrl] = useState<boolean>(false);
  const [docs, setDocs] = useState<AiDocument[]>([]);
  const [loadingDocs, setLoadingDocs] = useState<boolean>(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(20);
  const [total, setTotal] = useState<number>(0);

  const fetchDocs = (silent = false) => {
    if (!silent) setLoadingDocs(true);
    Axios.get(`${BASE}`, { params: { page, per_page: pageSize } })
      .then(({ data }) => {
        setDocs(data.documents || []);
        setTotal(data.total ?? (data.documents || []).length);
      })
      .catch(() => {
        if (!silent) message.error('Impossible de charger la liste des documents.');
      })
      .finally(() => {
        if (!silent) setLoadingDocs(false);
      });
  };

  useEffect(() => {
    fetchDocs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, pageSize]);

  // Rafraîchissement auto UNIQUEMENT tant qu'une indexation est en cours
  // (processing -> indexed). Quand tout est indexed/failed, on arrête de poller.
  const hasProcessing = docs.some((d) => d.status === 'processing');
  useEffect(() => {
    if (!hasProcessing) return undefined;
    const id = setInterval(() => fetchDocs(true), 8000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasProcessing, page, pageSize]);

  const uploadProps: UploadProps = {
    multiple: true,
    showUploadList: false,
    accept: '.pdf,.txt,.md,.csv,.json',
    customRequest: async (options) => {
      const { file, onSuccess, onError } = options;
      const formData = new FormData();
      formData.append('file', file as File);
      if (country) formData.append('country', country);
      formData.append('doc_type', docType || 'legal');
      try {
        const { data } = await Axios.post(`${BASE}/upload`, formData);
        if (data.success) {
          message.success(`${(file as File).name} : mis en file d'attente d'indexation.`);
          onSuccess?.(data);
          fetchDocs();
        } else {
          message.error(`${(file as File).name} : ${data.error || 'échec'}`);
          onError?.(new Error(data.error));
        }
      } catch (e: any) {
        message.error(`${(file as File).name} : ${e.response?.data?.error || 'échec upload'}`);
        onError?.(e);
      }
    },
  };

  const onIndexUrls = async () => {
    const list = urls
      .split('\n')
      .map((u) => u.trim())
      .filter(Boolean);
    if (list.length === 0) {
      message.warning('Ajoute au moins une URL.');
      return;
    }
    setIndexingUrl(true);
    let ok = 0;
    for (const url of list) {
      try {
        const { data } = await Axios.post(
          `${BASE}/index-url`,
          {
            url,
            country: country || undefined,
            doc_type: docType || 'web',
            scope,
            max_pages: maxPages,
          },
          { timeout: scope !== 'page' ? 600000 : 120000 },
        );
        if (data.success) {
          ok += 1;
          message.success(
            scope !== 'page'
              ? `${url} : crawl en file d'attente (les pages apparaîtront au fur et à mesure).`
              : `${url} : mis en file d'attente d'indexation.`,
          );
        } else {
          message.error(`${url} : ${data.error || 'échec'}`);
        }
      } catch (e: any) {
        message.error(`${url} : ${e.response?.data?.error || 'échec'}`);
      }
    }
    setIndexingUrl(false);
    if (ok > 0) {
      setUrls('');
      fetchDocs();
    }
  };

  const onDelete = (id: number) => {
    Axios.delete(`${BASE}/${id}`)
      .then(() => {
        message.success('Document supprimé.');
        fetchDocs();
      })
      .catch(() => message.error('Suppression impossible.'));
  };

  const onBulkDelete = () => {
    if (selectedIds.length === 0) return;
    Axios.post(`${BASE}/bulk-delete`, { ids: selectedIds })
      .then(({ data }) => {
        message.success(`${data.deleted || selectedIds.length} document(s) supprimé(s).`);
        setSelectedIds([]);
        fetchDocs();
      })
      .catch(() => message.error('Suppression en masse impossible.'));
  };

  const columns = [
    {
      title: 'Document',
      dataIndex: 'original_filename',
      key: 'original_filename',
      ellipsis: true,
      render: (name: string, row: AiDocument) =>
        row.link ? (
          <a href={row.link} target="_blank" rel="noopener noreferrer" title={name}>
            {name}
          </a>
        ) : (
          name
        ),
    },
    {
      title: 'Pays',
      dataIndex: 'country',
      key: 'country',
      width: 90,
      render: (c: string | null) => c || 'Tous',
    },
    {
      title: 'Type',
      dataIndex: 'doc_type',
      key: 'doc_type',
      width: 100,
    },
    {
      title: 'Statut',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (s: string, row: AiDocument) => (
        <Tag color={STATUS_COLOR[s] || 'default'} title={row.error_message || ''}>
          {s}
        </Tag>
      ),
    },
    {
      title: 'Extraits',
      dataIndex: 'chunks_count',
      key: 'chunks_count',
      width: 90,
      render: (n: number | null) => n ?? 0,
    },
    {
      title: 'Ajouté le',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 160,
      render: (d: string) => (d ? new Date(d).toLocaleString('fr-BE') : ''),
    },
    {
      title: 'Dernière indexation',
      dataIndex: 'updated_at',
      key: 'updated_at',
      width: 170,
      render: (d: string) => (d ? new Date(d).toLocaleString('fr-BE') : ''),
    },
    {
      title: '',
      key: 'actions',
      width: 60,
      render: (_: any, row: AiDocument) => (
        <Popconfirm title="Supprimer ce document ?" onConfirm={() => onDelete(row.id)} okText="Oui" cancelText="Non">
          <Button danger type="text" icon={<DeleteOutlined />} />
        </Popconfirm>
      ),
    },
  ];

  return (
    <ContainerView>
      <TableView className={className}>
        <div style={{ padding: '16px 20px 0' }}>
          <AiSubNav />
        </div>
        <header>
          <h2>Shyftie - Savoir global (RAG)</h2>
        </header>

        <div className="intro">
          Ces documents alimentent Shyftie pour <strong>tous les comptes</strong>. Choisis le pays pour cloisonner le
          savoir (un client belge ne voit que le savoir BE + universel).
        </div>

        <Space size="large" className="tags-row" wrap>
          <div>
            <label>Pays</label>
            <Select value={country} onChange={setCountry} style={{ width: 220 }} options={COUNTRIES} />
          </div>
          <div>
            <label>Type de document</label>
            <Select
              value={docType}
              onChange={setDocType}
              style={{ width: 180 }}
              options={DOC_TYPES.map((t) => ({ value: t, label: t }))}
            />
          </div>
        </Space>

        <div className="grid">
          <Card title="Uploader des fichiers" size="small">
            <Upload.Dragger {...uploadProps}>
              <p className="ant-upload-drag-icon">
                <InboxOutlined />
              </p>
              <p className="ant-upload-text">Glisse tes fichiers ici ou clique</p>
              <p className="ant-upload-hint">PDF, TXT, MD, CSV, JSON - 10 Mo max par fichier</p>
            </Upload.Dragger>
          </Card>

          <Card title="Indexer des pages web" size="small">
            <Input.TextArea
              value={urls}
              onChange={(e) => setUrls(e.target.value)}
              placeholder={'Une URL par ligne\nhttps://emploi.belgique.be/...\nhttps://www.service-public.fr/...'}
              rows={5}
            />
            <div style={{ marginTop: 12 }}>
              <label style={{ fontSize: 12, color: 'rgba(0,0,0,0.55)', marginRight: 8 }}>Portée</label>
              <Select
                value={scope}
                onChange={setScope}
                style={{ width: 260 }}
                options={[
                  { value: 'page', label: 'Cette page uniquement' },
                  { value: 'directory', label: 'Ce répertoire (même chemin)' },
                  { value: 'domain', label: 'Tout le site (même domaine)' },
                ]}
              />
              {scope !== 'page' && (
                <span style={{ marginLeft: 12 }}>
                  max{' '}
                  <InputNumber
                    min={1}
                    max={1000}
                    size="small"
                    value={maxPages}
                    onChange={(v) => setMaxPages(Number(v) || 25)}
                    style={{ width: 90 }}
                  />{' '}
                  pages
                </span>
              )}
              {scope !== 'page' && (
                <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.45)', marginTop: 4 }}>
                  Le crawl suit les liens internes {scope === 'directory' ? 'du même répertoire' : 'de tout le domaine'} - plus long selon le nombre de pages.
                </div>
              )}
            </div>
            <Button type="primary" loading={indexingUrl} onClick={onIndexUrls} style={{ marginTop: 12 }}>
              {scope === 'page'
                ? `Indexer ${urls.split('\n').filter((u) => u.trim()).length || ''} URL(s)`
                : 'Crawler et indexer'}
            </Button>
          </Card>
        </div>

        <Divider />

        <div className="list-header">
          <h3>Documents indexés ({total})</h3>
          <Space>
            <Popconfirm
              title={`Supprimer les ${selectedIds.length} document(s) sélectionné(s) ?`}
              onConfirm={onBulkDelete}
              okText="Oui"
              cancelText="Non"
              disabled={selectedIds.length === 0}
            >
              <Button danger icon={<DeleteOutlined />} disabled={selectedIds.length === 0}>
                Supprimer la sélection ({selectedIds.length})
              </Button>
            </Popconfirm>
            <Button icon={<ReloadOutlined />} onClick={() => fetchDocs()}>
              Rafraîchir
            </Button>
          </Space>
        </div>

        <Table
          rowKey="id"
          size="small"
          loading={loadingDocs}
          columns={columns as any}
          dataSource={docs}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            pageSizeOptions: ['20', '50', '100', '200'],
            showTotal: (t) => `${t} document(s)`,
            onChange: (p, ps) => {
              setPage(p);
              setPageSize(ps);
            },
          }}
          rowSelection={{
            selectedRowKeys: selectedIds,
            onChange: (keys) => setSelectedIds(keys as number[]),
          }}
        />
      </TableView>
    </ContainerView>
  );
};

export default styled(AppSuperAdminAiKnowledgePage)`
  .intro {
    padding: 0 20px 12px;
    color: rgba(0, 0, 0, 0.55);
  }
  .tags-row {
    padding: 0 20px 16px;
    label {
      display: block;
      font-size: 12px;
      color: rgba(0, 0, 0, 0.55);
      margin-bottom: 4px;
    }
  }
  .grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
    padding: 0 20px;
    @media (max-width: 900px) {
      grid-template-columns: 1fr;
    }
  }
  .list-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 20px 12px;
    h3 {
      margin: 0;
    }
  }
  .ant-table-wrapper {
    padding: 0 20px 20px;
  }
`;

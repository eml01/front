import colors from '@/styles/colors';
import {
  DeleteOutlined,
  HistoryOutlined,
  InfoCircleOutlined,
  MessageFilled,
  MessageOutlined,
  ReloadOutlined,
  SettingOutlined,
} from '@ant-design/icons';
import { useQueryClient } from '@tanstack/react-query';
import { Button, Card, DatePicker, Input, InputNumber, Modal, Select, Spin, Table, Tag, Tooltip, message } from 'antd';
import { ColumnsType } from 'antd/lib/table';
import { debounce } from 'lodash';
import moment, { Moment } from 'moment';
import 'moment-timezone';
import React, { useEffect, useMemo, useState } from 'react';
import styled from 'styled-components';
import ScoreChart from './ScoreChart';
import { downloadNpsExport, getNpsAccounts } from './api';
import {
  useDeleteNpsResponse,
  useAddNpsNote,
  useNpsAssignees,
  useNpsComments,
  useNpsDetractors,
  useNpsEngagement,
  useNpsNotes,
  useNpsScore,
  useNpsSettings,
  useNpsScoreHistory,
  useReassignNpsResponse,
  useToggleNpsEnabled,
  useUpdateNpsFollowup,
  useUpdateNpsScore,
  useUpdateNpsSettings,
} from './hooks';
import { NpsAccountOption, NpsAdminFilters, NpsComment } from './types';

const CATEGORY_COLOR: Record<string, string> = {
  detractor: colors.red,
  passive: colors.orange,
  promoter: colors.green,
};

const FOLLOWUP_OPTIONS = ['none', 'to_handle', 'in_progress', 'resolved'];

// "Firstname L." display.
const shortName = (first?: string | null, last?: string | null): string => {
  if (!first && !last) return '';
  const initial = last ? ` ${last.charAt(0).toUpperCase()}.` : '';
  return `${first || ''}${initial}`.trim();
};

// NPS score color by band (-100..0 / 0..30 / 30..50 / 50..70 / 70+).
const npsColor = (value: number | null | undefined): string => {
  if (value == null) return colors.blue;
  if (value < 0) return colors.red;
  if (value < 30) return colors.orange;
  if (value < 50) return '#C9D23A';
  if (value < 70) return colors.green;
  return '#1FAE9C';
};

const NPS_SCALE_TOOLTIP = (
  <div style={{ fontSize: 12, lineHeight: 1.5 }}>
    <div>
      <b>-100 à 0</b> : Moyen. Vous avez plus de détracteurs que de promoteurs ; l'expérience client doit être
      améliorée d'urgence.
    </div>
    <div>
      <b>0 à 30</b> : Bon. Vos clients sont dans l'ensemble satisfaits, mais il existe une grande marge de progression.
    </div>
    <div>
      <b>30 à 50</b> : Très bon. La recommandation devient un réel moteur pour l'entreprise.
    </div>
    <div>
      <b>50 à 70</b> : Excellent. Vos clients sont ravis et fidèles.
    </div>
    <div>
      <b>Plus de 70</b> : Exceptionnel. Vous offrez une expérience remarquable (un niveau atteint par des marques comme
      Apple ou Airbnb).
    </div>
  </div>
);

const AppSuperAdminNpsPage: React.FC = () => {
  const [filters, setFilters] = useState<NpsAdminFilters>({ bucket: 'day', page: 1, per_page: 25 });
  const [exporting, setExporting] = useState(false);

  const { data: score, isLoading: scoreLoading } = useNpsScore(filters);
  const { data: comments, isLoading: commentsLoading } = useNpsComments(filters);
  const { data: detractors } = useNpsDetractors(filters);
  const { data: engagement } = useNpsEngagement(filters);
  const { data: settings } = useNpsSettings();
  const updateFollowup = useUpdateNpsFollowup();
  const updateSettings = useUpdateNpsSettings();
  const toggleEnabled = useToggleNpsEnabled();
  const deleteResponse = useDeleteNpsResponse();
  const { data: assignees } = useNpsAssignees();
  const reassign = useReassignNpsResponse();
  const addNote = useAddNpsNote();

  const updateScore = useUpdateNpsScore();

  const [followupTarget, setFollowupTarget] = useState<number | null>(null);
  const [followupStatus, setFollowupStatus] = useState<string>('to_handle');
  const [followupComment, setFollowupComment] = useState('');
  // Optional new score proposed when a follow-up is resolved.
  const [followupNewScore, setFollowupNewScore] = useState<number | null>(null);

  // Row currently targeted by the follow-up modal (for default score/comment).
  const followupRow = comments?.data.find((c) => c.id === followupTarget) || null;

  const onFollowupStatusChange = (status: string) => {
    setFollowupStatus(status);
    // When resolving, default the new score to the current one (kept editable).
    if (status === 'resolved') {
      setFollowupNewScore((prev) => (prev == null ? followupRow?.score ?? null : prev));
    } else {
      setFollowupNewScore(null);
    }
  };

  const [scoreHistoryTarget, setScoreHistoryTarget] = useState<number | null>(null);
  const { data: scoreHistory } = useNpsScoreHistory(scoreHistoryTarget);

  const [notesTarget, setNotesTarget] = useState<number | null>(null);
  const [noteText, setNoteText] = useState('');
  const { data: notes } = useNpsNotes(notesTarget);

  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleteReason, setDeleteReason] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const queryClient = useQueryClient();

  const onRefresh = () => {
    setRefreshing(true);
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['nps-admin-score'] }),
      queryClient.invalidateQueries({ queryKey: ['nps-admin-comments'] }),
      queryClient.invalidateQueries({ queryKey: ['nps-admin-detractors'] }),
      queryClient.invalidateQueries({ queryKey: ['nps-admin-engagement'] }),
    ]).finally(() => setRefreshing(false));
  };

  const [minSample, setMinSample] = useState<number | null>(null);
  const [calcWindow, setCalcWindow] = useState<number | null>(null);

  const [accountOptions, setAccountOptions] = useState<NpsAccountOption[]>([]);
  const [accountsLoading, setAccountsLoading] = useState(false);

  useEffect(() => {
    if (settings) {
      setMinSample(settings.min_sample);
      setCalcWindow(settings.calc_window_days);
    }
  }, [settings]);

  const fetchAccounts = useMemo(
    () =>
      debounce((q: string) => {
        setAccountsLoading(true);
        getNpsAccounts(q)
          .then(setAccountOptions)
          .finally(() => setAccountsLoading(false));
      }, 400),
    [],
  );

  useEffect(() => {
    fetchAccounts('');
  }, [fetchAccounts]);

  const patch = (partial: Partial<NpsAdminFilters>) => setFilters((prev) => ({ ...prev, ...partial, page: 1 }));

  const onDatesChange = (dates: any) => {
    if (dates && dates.length === 2 && dates[0] && dates[1]) {
      patch({ from: (dates[0] as Moment).format('YYYY-MM-DD'), to: (dates[1] as Moment).format('YYYY-MM-DD') });
    } else {
      patch({ from: undefined, to: undefined });
    }
  };

  const onExport = async () => {
    setExporting(true);
    try {
      await downloadNpsExport(filters);
    } catch (e) {
      message.error('Export failed');
    } finally {
      setExporting(false);
    }
  };

  const confirmToggleEnabled = () => {
    const next = !settings?.enabled;
    Modal.confirm({
      title: next ? 'Activer le NPS ?' : 'Désactiver le NPS ?',
      content: next
        ? 'Le sondage sera affiché aux utilisateurs ciblés (admin / RH / planning des comptes payants). Continuer ?'
        : 'Le sondage ne sera plus affiché à personne. Continuer ?',
      okText: next ? 'Activer' : 'Désactiver',
      cancelText: 'Annuler',
      okButtonProps: { danger: !next },
      onOk: () =>
        toggleEnabled
          .mutateAsync(next)
          .then(() => message.success(next ? 'NPS activé' : 'NPS désactivé')),
    });
  };

  const onSaveSettings = () => {
    updateSettings.mutate(
      { min_sample: minSample ?? 10, calc_window_days: calcWindow },
      {
        onSuccess: () => {
          message.success('Settings saved');
          setSettingsOpen(false);
        },
      },
    );
  };

  const columns: ColumnsType<NpsComment> = [
    {
      title: 'Date',
      dataIndex: 'responded_at',
      width: 130,
      defaultSortOrder: 'descend',
      sorter: (a, b) => moment(a.responded_at).valueOf() - moment(b.responded_at).valueOf(),
      render: (value: string) => (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span>{moment(value).tz('Europe/Brussels').format('L')}</span>
          <span style={{ fontSize: 11, color: colors.grey }}>{moment(value).tz('Europe/Brussels').format('HH:mm')}</span>
        </div>
      ),
    },
    {
      title: 'Score',
      dataIndex: 'score',
      width: 110,
      sorter: (a, b) => a.score - b.score,
      render: (value: number, row) => {
        const changed = row.score_changes_count > 0 && row.original_score != null && row.original_score !== row.score;
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Tag color={CATEGORY_COLOR[row.category]} style={{ fontWeight: 600, marginRight: 0 }}>
              {value}
            </Tag>
            {changed && (
              <Tooltip title={`Score initial : ${row.original_score}. Cliquez pour l'historique.`}>
                <span
                  style={{ fontSize: 11, color: colors.grey, cursor: 'pointer', whiteSpace: 'nowrap' }}
                  onClick={() => setScoreHistoryTarget(row.id)}
                >
                  <HistoryOutlined /> {row.original_score}
                </span>
              </Tooltip>
            )}
          </div>
        );
      },
    },
    {
      title: 'Category',
      dataIndex: 'category',
      width: 120,
      filters: [
        { text: 'detractor', value: 'detractor' },
        { text: 'passive', value: 'passive' },
        { text: 'promoter', value: 'promoter' },
      ],
      onFilter: (value, row) => row.category === value,
      sorter: (a, b) => a.category.localeCompare(b.category),
    },
    {
      title: 'Role',
      dataIndex: 'role',
      width: 110,
      filters: [
        { text: 'admin', value: 'admin' },
        { text: 'rh', value: 'rh' },
        { text: 'planning', value: 'planning' },
      ],
      onFilter: (value, row) => row.role === value,
      sorter: (a, b) => a.role.localeCompare(b.role),
    },
    {
      title: 'Respondent',
      dataIndex: 'respondent_email',
      width: 220,
      sorter: (a, b) =>
        `${a.respondent_lastname || ''}${a.respondent_firstname || ''}`.localeCompare(
          `${b.respondent_lastname || ''}${b.respondent_firstname || ''}`,
        ),
      render: (_: string | null, row) => (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span>{[row.respondent_firstname, row.respondent_lastname].filter(Boolean).join(' ') || '—'}</span>
          {row.respondent_email && (
            <a href={`mailto:${row.respondent_email}`} style={{ fontSize: 11 }}>
              {row.respondent_email}
            </a>
          )}
        </div>
      ),
    },
    {
      title: 'Account',
      dataIndex: 'account_company',
      sorter: (a, b) => (a.account_company || '').localeCompare(b.account_company || ''),
      render: (value: string | null, row) => {
        const label = value || `#${row.primary_account_id}`;
        const link = row.department_id ? (
          <a
            href={`/app/super-admin/accounts/${row.primary_account_id}/${row.department_id}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            {label}
          </a>
        ) : (
          label
        );
        const showOwners = row.sales_firstname || row.cx_firstname;
        return (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {link}
            {showOwners && (
              <span style={{ fontSize: 11, color: '#aab0bb' }}>
                {(row.sales_firstname || '—') + ' / ' + (row.cx_firstname || '—')}
              </span>
            )}
          </div>
        );
      },
    },
    { title: 'Comment', dataIndex: 'comment', render: (value: string | null) => value || <span style={{ color: colors.grey }}>—</span> },
    {
      title: 'Assignee',
      dataIndex: 'assignee_id',
      width: 150,
      render: (_: number | null, row) =>
        row.category === 'promoter' ? (
          <span style={{ color: colors.grey }}>—</span>
        ) : (
          <Select
            size="small"
            style={{ width: 130 }}
            value={row.assignee_type && row.assignee_id ? `${row.assignee_type}:${row.assignee_id}` : undefined}
            placeholder={shortName(row.assignee_firstname, row.assignee_lastname) || 'Assigner'}
            onChange={(val) => {
              const [type, id] = String(val).split(':');
              reassign.mutate({ responseId: row.id, type: type as 'cx' | 'sales', id: Number(id) });
            }}
            showSearch
            optionFilterProp="children"
          >
            {(assignees || []).map((p) => (
              <Select.Option key={`${p.type}:${p.id}`} value={`${p.type}:${p.id}`}>
                {p.label}
              </Select.Option>
            ))}
          </Select>
        ),
    },
    {
      title: 'Follow-up',
      dataIndex: 'followup_status',
      width: 150,
      filters: [
        { text: 'none', value: 'none' },
        { text: 'to_handle', value: 'to_handle' },
        { text: 'in_progress', value: 'in_progress' },
        { text: 'resolved', value: 'resolved' },
      ],
      onFilter: (value, row) => row.followup_status === value,
      render: (value: string, row) =>
        row.category === 'detractor' ? (
          <Select
            size="small"
            style={{ width: 130 }}
            value={value}
            // Changing the dropdown opens the modal to capture the mandatory comment.
            onChange={(status) => {
              setFollowupTarget(row.id);
              setFollowupStatus(status);
              // Pre-fill with the current verbatim (if any) as a starting point.
              setFollowupComment(row.comment || '');
              // Pre-fill the optional new score with the current one when resolving.
              setFollowupNewScore(status === 'resolved' ? row.score : null);
            }}
          >
            {FOLLOWUP_OPTIONS.map((opt) => (
              <Select.Option key={opt} value={opt}>
                {opt}
              </Select.Option>
            ))}
          </Select>
        ) : (
          <span style={{ color: colors.grey }}>—</span>
        ),
    },
    {
      title: '',
      key: 'actions',
      width: 80,
      align: 'center',
      render: (_: unknown, row) => (
        <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
          <Button
            type="text"
            size="small"
            title={row.notes_count > 0 ? `${row.notes_count} note(s)` : 'Ajouter une note'}
            icon={
              row.notes_count > 0 ? (
                <MessageFilled style={{ color: colors.green }} />
              ) : (
                <MessageOutlined style={{ color: colors.grey }} />
              )
            }
            onClick={() => {
              setNoteText('');
              setNotesTarget(row.id);
            }}
          />
          <Button
            type="text"
            danger
            size="small"
            icon={<DeleteOutlined />}
            onClick={() => {
              setDeleteReason('');
              setDeleteId(row.id);
            }}
          />
        </div>
      ),
    },
  ];

  return (
    <Container>
      <h2>NPS</h2>

      <Filters>
        <DatePicker.RangePicker
          getPopupContainer={(trigger) => trigger}
          format="L"
          value={filters.from && filters.to ? [moment(filters.from), moment(filters.to)] : null}
          onChange={onDatesChange}
        />
        <Select allowClear placeholder="Role" style={{ width: 140 }} value={filters.role} onChange={(role) => patch({ role })}>
          <Select.Option value="admin">admin</Select.Option>
          <Select.Option value="rh">rh</Select.Option>
          <Select.Option value="planning">planning</Select.Option>
        </Select>
        <Select
          allowClear
          placeholder="Category"
          style={{ width: 140 }}
          value={filters.category}
          onChange={(category) => patch({ category })}
        >
          <Select.Option value="detractor">detractor</Select.Option>
          <Select.Option value="passive">passive</Select.Option>
          <Select.Option value="promoter">promoter</Select.Option>
        </Select>
        <Select
          showSearch
          allowClear
          placeholder="Account"
          style={{ width: 260 }}
          filterOption={false}
          loading={accountsLoading}
          onSearch={(q) => fetchAccounts(q)}
          value={filters.account_id}
          onChange={(account_id) => patch({ account_id: (account_id as number) || undefined })}
        >
          {accountOptions.map((account) => (
            <Select.Option key={account.id} value={account.id}>
              {account.company || `#${account.id}`}
              {account.email ? ` (${account.email})` : ''}
            </Select.Option>
          ))}
        </Select>
        <Select style={{ width: 110 }} value={filters.bucket} onChange={(bucket) => patch({ bucket })}>
          <Select.Option value="day">day</Select.Option>
          <Select.Option value="week">week</Select.Option>
          <Select.Option value="month">month</Select.Option>
        </Select>
        <Button onClick={onExport} loading={exporting}>
          Export CSV
        </Button>
        <Button
          icon={<ReloadOutlined spin={refreshing} />}
          onClick={onRefresh}
          title="Rafraîchir les résultats"
        />
        <Button
          style={{ marginLeft: 'auto' }}
          type={settings?.enabled ? 'default' : 'primary'}
          danger={settings?.enabled}
          loading={toggleEnabled.isLoading}
          onClick={confirmToggleEnabled}
        >
          {settings?.enabled ? 'Désactiver le NPS' : 'Activer le NPS'}
        </Button>
        <Button icon={<SettingOutlined />} onClick={() => setSettingsOpen(true)} title="Settings" />
      </Filters>

      <Cards>
        <Card>
          <div className="label">NPS score</div>
          <div className="big" style={{ color: npsColor(score?.overall_score) }}>
            {scoreLoading ? <Spin /> : score?.overall_score != null ? score.overall_score.toFixed(1) : '—'}
          </div>
          <div className="target">
            Target 50 !
            <Tooltip title={NPS_SCALE_TOOLTIP} overlayStyle={{ maxWidth: 360 }}>
              <InfoCircleOutlined style={{ marginLeft: 6, cursor: 'help' }} />
            </Tooltip>
          </div>
          {score?.below_threshold && (
            <div className="hint">Sample below threshold ({score?.min_sample})</div>
          )}
        </Card>
        <Card>
          <div className="label">Responses</div>
          <div className="big">{score?.total ?? 0}</div>
        </Card>
        <Card>
          <div className="label">Open detractors</div>
          <div className="big">{detractors?.open_count ?? 0}</div>
        </Card>
        <Card>
          <div className="label">Avg close-the-loop</div>
          <div className="big">{detractors?.avg_close_hours != null ? `${detractors.avg_close_hours}h` : '—'}</div>
        </Card>
      </Cards>

      <Cards>
        <Card>
          <div className="label">Displays</div>
          <div className="big">{engagement?.displays ?? 0}</div>
          <div className="hint">{engagement?.invitations ?? 0} invitations</div>
        </Card>
        <Card>
          <div className="label">Response rate</div>
          <div className="big">{engagement?.response_rate != null ? `${engagement.response_rate.toFixed(1)}%` : '—'}</div>
          <div className="hint">{engagement?.answered ?? 0} answered</div>
        </Card>
        <Card>
          <div className="label">Dismissed (cross)</div>
          <div className="big">{engagement?.dismissed ?? 0}</div>
        </Card>
        <Card>
          <div className="label">Later (snoozed)</div>
          <div className="big">{engagement?.snoozed ?? 0}</div>
        </Card>
      </Cards>

      <Card title="Score over time" style={{ marginBottom: 20 }}>
        {score && score.series.length > 0 ? <ScoreChart series={score.series} /> : <Empty>No data</Empty>}
      </Card>

      <Card>
        <Table
          rowKey="id"
          loading={commentsLoading}
          columns={columns}
          dataSource={comments?.data || []}
          pagination={{
            current: comments?.current_page || 1,
            pageSize: comments?.per_page || 25,
            total: comments?.total || 0,
            showSizeChanger: true,
            pageSizeOptions: ['25', '50', '100'],
          }}
          onChange={(pagination) =>
            setFilters((prev) => ({ ...prev, page: pagination.current, per_page: pagination.pageSize }))
          }
        />
      </Card>

      <Modal
        visible={deleteId !== null}
        title="Supprimer cette réponse ?"
        okText="Supprimer"
        okType="danger"
        cancelText="Annuler"
        confirmLoading={deleteResponse.isLoading}
        onCancel={() => setDeleteId(null)}
        onOk={() => {
          if (deleteId === null) return;
          deleteResponse.mutateAsync({ id: deleteId, reason: deleteReason }).then(() => {
            message.success('Réponse supprimée');
            setDeleteId(null);
          });
        }}
      >
        <p>La réponse sera retirée des statistiques. Vous pouvez indiquer une raison (facultatif).</p>
        <Input.TextArea
          value={deleteReason}
          onChange={(e) => setDeleteReason(e.target.value)}
          placeholder="Raison de la suppression (facultatif)"
          maxLength={255}
          rows={3}
        />
      </Modal>

      <Modal
        title="Settings"
        visible={settingsOpen}
        okText="Save"
        cancelText="Annuler"
        confirmLoading={updateSettings.isLoading}
        onCancel={() => setSettingsOpen(false)}
        onOk={onSaveSettings}
      >
        <SettingsRow>
          <label>
            Min sample
            <InputNumber min={1} value={minSample ?? undefined} onChange={(v) => setMinSample(v as number)} />
          </label>
          <label>
            Calc window (days, empty = whole period)
            <InputNumber min={1} value={calcWindow ?? undefined} onChange={(v) => setCalcWindow((v as number) ?? null)} />
          </label>
        </SettingsRow>
      </Modal>

      <Modal
        title="Suivi détracteur"
        visible={followupTarget !== null}
        okText="Enregistrer"
        cancelText="Annuler"
        confirmLoading={updateFollowup.isLoading || updateScore.isLoading}
        onCancel={() => setFollowupTarget(null)}
        onOk={() => {
          if (followupTarget === null) return;
          if (!followupComment.trim()) {
            message.error('Un commentaire est obligatoire.');
            return;
          }
          const targetId = followupTarget;
          const comment = followupComment.trim();
          const row = comments?.data.find((c) => c.id === targetId);
          const wantsScoreChange =
            followupStatus === 'resolved' &&
            followupNewScore != null &&
            row != null &&
            followupNewScore !== row.score;
          updateFollowup.mutate(
            { responseId: targetId, status: followupStatus, comment },
            {
              onSuccess: () => {
                if (wantsScoreChange) {
                  updateScore.mutate(
                    { responseId: targetId, score: followupNewScore as number, reason: comment },
                    {
                      onSuccess: () => {
                        message.success('Suivi et score mis à jour');
                        setFollowupTarget(null);
                      },
                      onError: () => {
                        message.error("Suivi enregistré, mais le score n'a pas pu être mis à jour.");
                        setFollowupTarget(null);
                      },
                    },
                  );
                } else {
                  message.success('Suivi mis à jour');
                  setFollowupTarget(null);
                }
              },
            },
          );
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Select value={followupStatus} onChange={onFollowupStatusChange}>
            {FOLLOWUP_OPTIONS.map((opt) => (
              <Select.Option key={opt} value={opt}>
                {opt}
              </Select.Option>
            ))}
          </Select>
          <Input.TextArea
            value={followupComment}
            onChange={(e) => setFollowupComment(e.target.value)}
            placeholder="Commentaire (obligatoire)"
            maxLength={500}
            rows={3}
          />
          {followupStatus === 'resolved' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 12, fontWeight: 600 }}>Nouveau score après résolution (optionnel)</span>
              <InputNumber
                min={0}
                max={10}
                value={followupNewScore ?? undefined}
                onChange={(v) => setFollowupNewScore(v == null || v === '' ? null : Number(v))}
                style={{ width: 120 }}
                placeholder="0 - 10"
              />
              <span style={{ fontSize: 11, color: colors.grey }}>
                Le score le plus récent est pris en compte (graphe + catégorie) ; l'ancien reste dans l'historique.
              </span>
            </div>
          )}
        </div>
      </Modal>

      <Modal
        title="Notes CX"
        visible={notesTarget !== null}
        okText="Ajouter la note"
        cancelText="Fermer"
        confirmLoading={addNote.isLoading}
        onCancel={() => setNotesTarget(null)}
        onOk={() => {
          if (notesTarget === null) return;
          if (!noteText.trim()) {
            message.error('La note est vide.');
            return;
          }
          addNote.mutate(
            { responseId: notesTarget, comment: noteText.trim() },
            {
              onSuccess: () => {
                message.success('Note ajoutée');
                setNoteText('');
                setNotesTarget(null);
              },
            },
          );
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Input.TextArea
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="Nouvelle note (ex. compte-rendu d'appel)"
            maxLength={2000}
            rows={3}
          />
          <div style={{ maxHeight: 260, overflowY: 'auto' }}>
            {(notes || []).length === 0 ? (
              <span style={{ color: colors.grey, fontSize: 12 }}>Aucune note pour l'instant.</span>
            ) : (
              (notes || []).map((n) => (
                <div key={n.id} style={{ borderTop: '1px solid #eee', padding: '8px 0' }}>
                  <div style={{ fontSize: 11, color: colors.grey }}>
                    {(n.author || '—') + ' · ' + moment(n.created_at).tz('Europe/Brussels').format('L HH:mm')}
                  </div>
                  <div style={{ whiteSpace: 'pre-wrap' }}>{n.comment}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </Modal>

      <Modal
        title="Historique du score"
        visible={scoreHistoryTarget !== null}
        footer={null}
        onCancel={() => setScoreHistoryTarget(null)}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 12, color: colors.grey }}>
            Score initial : <b>{scoreHistory?.original_score ?? '—'}</b> &middot; Score actuel :{' '}
            <b>{scoreHistory?.current_score ?? '—'}</b>
          </div>
          <div style={{ maxHeight: 320, overflowY: 'auto' }}>
            {(scoreHistory?.changes || []).length === 0 ? (
              <span style={{ color: colors.grey, fontSize: 12 }}>Aucun changement de score.</span>
            ) : (
              (scoreHistory?.changes || []).map((c) => (
                <div key={c.id} style={{ borderTop: '1px solid #eee', padding: '8px 0' }}>
                  <div style={{ fontWeight: 600 }}>
                    {c.previous_score} &rarr; {c.new_score}{' '}
                    <span style={{ fontSize: 11, color: colors.grey, fontWeight: 400 }}>
                      ({c.previous_category} &rarr; {c.new_category})
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: colors.grey }}>
                    {(c.author || '—') + ' · ' + moment(c.created_at).tz('Europe/Brussels').format('L HH:mm')}
                  </div>
                  {c.reason && <div style={{ whiteSpace: 'pre-wrap', fontSize: 13 }}>{c.reason}</div>}
                </div>
              ))
            )}
          </div>
        </div>
      </Modal>
    </Container>
  );
};

const Container = styled.div`
  padding: 24px;

  h2 {
    color: ${colors.blue};
    font-weight: 700;
  }
`;

const Filters = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 20px;
  align-items: center;
`;

const Cards = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 20px;

  .label {
    font-size: 12px;
    color: ${colors.grey};
  }
  .big {
    font-size: 32px;
    font-weight: 700;
    color: ${colors.blue};
  }
  .hint {
    font-size: 11px;
    color: ${colors.orange};
  }
  .target {
    margin-top: 4px;
    font-size: 13px;
    font-weight: 600;
    color: ${colors.orange};
  }
`;

const SettingsRow = styled.div`
  display: flex;
  gap: 20px;
  align-items: flex-end;

  label {
    display: flex;
    flex-direction: column;
    font-size: 12px;
    color: ${colors.grey};
    gap: 4px;
  }
`;

const Empty = styled.div`
  color: ${colors.grey};
  text-align: center;
  padding: 40px 0;
`;

export default AppSuperAdminNpsPage;

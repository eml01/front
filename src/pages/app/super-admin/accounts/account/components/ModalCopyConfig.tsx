import { Checkbox, Form, message, Modal, Select, Button } from 'antd';
import Axios from 'axios';
import React, { useEffect, useRef, useState } from 'react';
import styled from 'styled-components';

interface Props {
  className?: string;
  visible: boolean;
  targetDepartmentId?: string;
  onClose: () => void;
}

interface IDepartmentResult {
  department_id: number;
  account_id: number;
  department_name: string;
  account_name: string;
  city?: string;
  country?: string;
}

type RowState = 'add' | 'overwrite' | 'identical' | 'skip' | 'keep' | 'replaced';

// Second level of the comparison: the settings of a parameter page that really
// change, or the entries of a list the copy replaces.
interface IPreviewDetail {
  label: string;
  source: string | null;
  target: string | null;
  state: RowState;
}

// One line of the source/target comparison: what the source holds, what the
// target holds, and what the copy will do to the target row.
interface IPreviewRow {
  source: string | null;
  target: string | null;
  state: RowState;
  source_color?: string | null;
  target_color?: string | null;
  details?: IPreviewDetail[];
  note?: string;
}

interface IPreviewGroup {
  domain: string;
  group: string | null;
  label: string;
  mode: 'overwrite' | 'add' | 'replace' | 'duplicate' | 'shared';
  totals: { source: number; target: number };
  counts: {
    source: number;
    target: number;
    add: number;
    overwrite: number;
    identical: number;
    skip: number;
    keep: number;
    replaced: number;
  };
  rows: IPreviewRow[];
  truncated: number;
  note?: string;
}

interface IPreviewSide {
  name: string;
  account_name: string;
}

interface IPreviewState {
  values: any;
  source: IPreviewSide;
  target: IPreviewSide;
  sameAccount: boolean;
  groups: IPreviewGroup[];
}

const { Option } = Select;

const DOMAIN_OPTIONS = [
  { value: 'catalogs', label: 'Catalogues (sections, compétences, catégories, absences, couleurs, raccourcis)' },
  { value: 'parameters', label: 'Paramètres du département (planning, pointeuse, alertes, jours fériés, pauses)' },
  { value: 'customFields', label: 'Champs personnalisés utilisateur (settings > champs personnalisés)' },
  { value: 'users', label: 'Utilisateurs (employés, profils, salaire, NISS, sections/compétences)' },
  { value: 'scheduleModels', label: "Modèles d'horaires des utilisateurs (nécessite Utilisateurs)" },
  { value: 'templates', label: 'Templates (shifts, packages, quotas)' },
  { value: 'checklists', label: 'Checklists (settings > planning > checklists)' },
  { value: 'pdfSchedules', label: 'Horaires PDF (settings > planning > horaires PDF)' },
  { value: 'turnoverTemplates', label: "Modèles de quota CA (settings > insights > turnover-templates)" },
  { value: 'rules', label: 'Règles HR' },
  { value: 'reports', label: 'Rapports (compteurs personnalisés, modèles de rapport)' },
  { value: 'secsoc', label: 'Secrétariat social (sans credentials ni référence partenaire)' },
  { value: 'modules', label: 'Modules' },
];

// Short titles for the comparison screen (the checkbox labels are too long).
const DOMAIN_TITLES: { [key: string]: string } = {
  catalogs: 'Catalogues',
  parameters: 'Paramètres du département',
  customFields: 'Champs personnalisés utilisateur',
  users: 'Utilisateurs',
  scheduleModels: "Modèles d'horaires des utilisateurs",
  templates: 'Templates',
  checklists: 'Checklists',
  pdfSchedules: 'Horaires PDF',
  turnoverTemplates: 'Modèles de quota CA',
  rules: 'Règles HR',
  reports: 'Rapports',
  secsoc: 'Secrétariat social',
  modules: 'Modules',
};

// What happens to the target row. Every state is described from the target's
// point of view so a line always reads the same way.
const STATE_LABELS: { [key: string]: string } = {
  add: 'ajouté',
  overwrite: 'écrasé',
  identical: 'identique',
  replaced: 'remplacé',
  skip: 'inchangé',
  keep: 'conservé',
};

// Readable text on an arbitrary catalog colour.
const textColor = (background: string): string => {
  const hex = background.replace('#', '');
  const full = hex.length === 3 ? hex.split('').map((char) => char + char).join('') : hex;
  if (full.length !== 6 || !/^[0-9a-f]{6}$/i.test(full)) {
    return 'rgba(0, 0, 0, 0.85)';
  }

  const [r, g, b] = [0, 2, 4].map((offset) => parseInt(full.substr(offset, 2), 16));
  return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? 'rgba(0, 0, 0, 0.85)' : '#fff';
};

// Copying users and their schedule models is sensitive (real employee data),
// so it must be requested explicitly. Modules too. All others are on by default.
const OPT_OUT_BY_DEFAULT = ['customFields', 'users', 'scheduleModels', 'modules'];
const DEFAULT_CHECKED = DOMAIN_OPTIONS
  .filter((option) => !OPT_OUT_BY_DEFAULT.includes(option.value))
  .map((option) => option.value);

// A group whose matched rows would take the source values (or whose target list
// would be wiped) can be preserved instead, through its checkbox.
const isOverwritable = (group: IPreviewGroup): boolean =>
  !!group.group && (group.counts.overwrite > 0 || group.counts.replaced > 0);

const summarise = (group: IPreviewGroup): string => {
  const parts: string[] = [];
  if (group.counts.add > 0) {
    parts.push(`${group.counts.add} ajouté(s)`);
  }
  if (group.counts.overwrite > 0) {
    parts.push(`${group.counts.overwrite} écrasé(s)`);
  }
  if (group.counts.identical > 0) {
    parts.push(`${group.counts.identical} identique(s)`);
  }
  if (group.counts.replaced > 0) {
    parts.push(`${group.counts.replaced} remplacé(s)`);
  }
  if (group.counts.skip > 0) {
    parts.push(`${group.counts.skip} inchangé(s)`);
  }
  if (group.counts.keep > 0) {
    parts.push(`${group.counts.keep} conservé(s)`);
  }

  return parts.length > 0 ? parts.join(' · ') : 'rien à copier';
};

const ModalCopyConfig: React.FC<Props> = ({ className, visible, targetDepartmentId, onClose }) => {
  const [form] = Form.useForm();
  const [departments, setDepartments] = useState<IDepartmentResult[]>([]);
  const [searching, setSearching] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [checkedList, setCheckedList] = useState<string[]>(DEFAULT_CHECKED);
  const [preview, setPreview] = useState<IPreviewState | null>(null);
  const [overwriteGroups, setOverwriteGroups] = useState<string[]>([]);
  const [expandedGroups, setExpandedGroups] = useState<string[]>([]);
  const [showEmpty, setShowEmpty] = useState<boolean>(false);
  const searchTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (visible) {
      form.resetFields();
      setCheckedList(DEFAULT_CHECKED);
      setPreview(null);
      setOverwriteGroups([]);
      setExpandedGroups([]);
      setShowEmpty(false);
      searchDepartments('');
    }
  }, [visible]);

  const searchDepartments = (query: string) => {
    setSearching(true);
    Axios.get(`${process.env.REACT_APP_API_URL}/v3/operations/copy-account-config/departments`, {
      params: { query },
    })
      .then(({ data }) => {
        setDepartments((data || []).filter((department: IDepartmentResult) => `${department.department_id}` !== `${targetDepartmentId}`));
      })
      .catch(() => {
        setDepartments([]);
      })
      .finally(() => {
        setSearching(false);
      });
  };

  const onSearch = (query: string) => {
    if (searchTimeout.current) {
      clearTimeout(searchTimeout.current);
    }
    searchTimeout.current = setTimeout(() => searchDepartments(query), 300);
  };

  const allChecked = checkedList.length === DOMAIN_OPTIONS.length;
  const indeterminate = checkedList.length > 0 && !allChecked;
  const usersChecked = checkedList.includes('users');

  // Schedule models cannot be copied without the users they belong to.
  const domainOptions = DOMAIN_OPTIONS.map((option) =>
    option.value === 'scheduleModels' ? { ...option, disabled: !usersChecked } : option,
  );

  const enforceDependencies = (values: string[]): string[] =>
    values.includes('users') ? values : values.filter((value) => value !== 'scheduleModels');

  const onChangeDomains = (values: string[]) => {
    setCheckedList(enforceDependencies(values));
  };

  const onCheckAll = (checked: boolean) => {
    setCheckedList(checked ? DOMAIN_OPTIONS.map((option) => option.value) : []);
  };

  const buildOptions = () =>
    DOMAIN_OPTIONS.reduce((acc, option) => ({ ...acc, [option.value]: checkedList.includes(option.value) }), {});

  const onFinish = (values: any) => {
    if (checkedList.length === 0) {
      message.error('Sélectionnez au moins un élément à copier');
      return;
    }

    const options = buildOptions();

    // The comparison screen is always shown: the operator must see what leaves
    // the source, what the target already holds and what the copy changes.
    setLoading(true);
    Axios.post(`${process.env.REACT_APP_API_URL}/v3/operations/copy-account-config/preview`, {
      source_department_id: values.sourceDepartmentId,
      target_department_id: parseInt(`${targetDepartmentId}`, 10),
      options,
    })
      .then(({ data }) => {
        const groups: IPreviewGroup[] = data?.groups || [];
        if (groups.length === 0) {
          doCopy(values, []);
          return;
        }

        setLoading(false);
        setPreview({
          values,
          source: { name: data?.source?.name || '', account_name: data?.source?.account_name || '' },
          target: { name: data?.target?.name || '', account_name: data?.target?.account_name || '' },
          sameAccount: !!data?.same_account,
          groups,
        });
        setOverwriteGroups(groups.filter(isOverwritable).map((group) => group.group as string));
        // What gets overwritten is the part that needs a decision: open it.
        setExpandedGroups(
          groups.map((group, index) => (isOverwritable(group) ? groupKey(group, index) : '')).filter((key) => key !== ''),
        );
        setShowEmpty(false);
      })
      .catch(() => {
        // If the preview fails, fall back to copying directly.
        doCopy(values, []);
      });
  };

  const doCopy = (values: any, preserve: string[]) => {
    const options = buildOptions();
    setLoading(true);
    Axios.post(`${process.env.REACT_APP_API_URL}/v3/operations/copy-account-config`, {
      source_department_id: values.sourceDepartmentId,
      target_department_id: parseInt(`${targetDepartmentId}`, 10),
      options,
      preserve,
    })
      .then(({ data }) => {
        const errors = data?.errors && typeof data.errors === 'object' ? Object.entries(data.errors) : [];
        const notes: string[] = data?.notes || [];

        if (errors.length > 0) {
          message.warning('Copie partielle : certains éléments n\'ont pas pu être copiés');
          Modal.warning({
            title: 'Copie partielle',
            content: (
              <>
                <p>Ces éléments n'ont pas pu être copiés :</p>
                <ul>
                  {errors.map(([domain, error]) => (
                    <li key={`copy_error_${domain}`}>
                      <strong>{domain}</strong> : {`${error}`}
                    </li>
                  ))}
                </ul>
                {notes.length > 0 && (
                  <ul>
                    {notes.map((note, index) => (
                      <li key={`copy_note_${index}`}>{note}</li>
                    ))}
                  </ul>
                )}
              </>
            ),
          });
        } else {
          message.success('La configuration a bien été copiée');
          if (notes.length > 0) {
            Modal.info({
              title: 'Remarques',
              content: (
                <ul>
                  {notes.map((note, index) => (
                    <li key={`copy_note_${index}`}>{note}</li>
                  ))}
                </ul>
              ),
            });
          }
        }
        onClose();
      })
      .catch(() => {
        message.error('Une erreur est survenue lors de la copie de la configuration');
      })
      .finally(() => {
        setLoading(false);
        setPreview(null);
      });
  };

  const onConfirmCopy = () => {
    if (!preview) {
      return;
    }

    // Unchecked overwritable groups keep their target data.
    const preserve = preview.groups
      .filter((group) => isOverwritable(group) && !overwriteGroups.includes(group.group as string))
      .map((group) => group.group as string);

    doCopy(preview.values, preserve);
  };

  const toggleOverwrite = (group: string, checked: boolean) => {
    setOverwriteGroups((prev) => (checked ? [...prev, group] : prev.filter((current) => current !== group)));
  };

  const groupKey = (group: IPreviewGroup, index: number) => `${group.domain}_${group.group || group.label}_${index}`;

  const toggleExpand = (key: string) => {
    setExpandedGroups((prev) => (prev.includes(key) ? prev.filter((current) => current !== key) : [...prev, key]));
  };

  // A domain can be checked while the source holds nothing for it: those groups
  // are hidden behind a toggle so the comparison stays readable.
  const isEmptyGroup = (group: IPreviewGroup) => group.totals.source === 0 && group.totals.target === 0;

  const overwriteCount = preview
    ? preview.groups.reduce(
        (total, group) =>
          isOverwritable(group) && overwriteGroups.includes(group.group as string)
            ? total + group.counts.overwrite + group.counts.replaced
            : total,
        0,
      )
    : 0;
  const addCount = preview ? preview.groups.reduce((total, group) => total + group.counts.add, 0) : 0;

  // Catalog entries (sections, skills, categories, tags...) are shown the way
  // the app shows them: a coloured tag.
  const renderItem = (label: string | null, color?: string | null) => {
    if (label === null) {
      return <span className="empty">—</span>;
    }

    if (!color) {
      return <span className="item">{label}</span>;
    }

    return (
      <span className="tag" style={{ background: color, color: textColor(color) }}>
        {label}
      </span>
    );
  };

  const renderRow = (row: IPreviewRow, key: string) => {
    const details = row.details || [];
    const expanded = expandedGroups.includes(key);

    return (
      <React.Fragment key={key}>
        <div className={`compare-row${details.length > 0 ? ' has-details' : ''}`} onClick={() => (details.length > 0 ? toggleExpand(key) : undefined)}>
          <div className="compare-col">
            {details.length > 0 && <span className="caret">{expanded ? '▾' : '▸'}</span>}
            {renderItem(row.source, row.source_color)}
            {details.length > 0 && (
              <span className="detail-count">
                {row.state === 'overwrite' ? `${details.length} différence(s)` : `${details.length} ligne(s)`}
              </span>
            )}
          </div>
          <div className="compare-col">
            {renderItem(row.target, row.target_color)}
            <span className={`state state-${row.state}`} title={row.note || ''}>
              {STATE_LABELS[row.state] || row.state}
            </span>
          </div>
        </div>
        {expanded &&
          details.map((detail, index) => (
            <div className="compare-row detail-row" key={`${key}_detail_${index}`}>
              <div className="compare-col">
                {detail.label !== detail.source && <span className="detail-label">{detail.label}</span>}
                {detail.source !== null ? <span className="item">{detail.source}</span> : <span className="empty">—</span>}
              </div>
              <div className="compare-col">
                {detail.target !== null ? <span className="item">{detail.target}</span> : <span className="empty">—</span>}
                <span className={`state state-${detail.state}`}>{STATE_LABELS[detail.state] || detail.state}</span>
              </div>
            </div>
          ))}
      </React.Fragment>
    );
  };

  const renderGroup = (group: IPreviewGroup, index: number) => {
    const key = groupKey(group, index);
    const expanded = expandedGroups.includes(key);
    const empty = isEmptyGroup(group);

    return (
      <div className={`compare-group${empty ? ' is-empty' : ''}`} key={key}>
        <div className="compare-row group-head" onClick={() => (group.rows.length > 0 ? toggleExpand(key) : undefined)}>
          <div className="compare-col">
            {group.rows.length > 0 && <span className="caret">{expanded ? '▾' : '▸'}</span>}
            <strong>{group.label}</strong>
            <span className="total">({group.totals.source})</span>
            {group.note && <span className="note">{group.note}</span>}
          </div>
          <div className="compare-col">
            <span className="total">({group.totals.target})</span>
            <span className="summary">{summarise(group)}</span>
            {isOverwritable(group) && (
              // Wrapped: antd forwards onClick to the input only, so a click on
              // the label would also fold the group.
              <span className="overwrite-toggle" onClick={(event) => event.stopPropagation()}>
                <Checkbox
                  checked={overwriteGroups.includes(group.group as string)}
                  onChange={(event) => toggleOverwrite(group.group as string, event.target.checked)}
                >
                  écraser
                </Checkbox>
              </span>
            )}
          </div>
        </div>
        {expanded && (
          <div className="compare-rows">
            {group.rows.map((row, rowIndex) => renderRow(row, `${key}_${rowIndex}`))}
            {group.truncated > 0 && (
              <div className="compare-row">
                <div className="compare-col">
                  <span className="empty">+ {group.truncated} ligne(s) non affichée(s)</span>
                </div>
                <div className="compare-col" />
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderComparison = () => {
    if (!preview) {
      return null;
    }

    const visible = preview.groups
      .map((group, index) => ({ group, index }))
      .filter((entry) => showEmpty || !isEmptyGroup(entry.group));
    const emptyCount = preview.groups.filter(isEmptyGroup).length;
    const domains = DOMAIN_OPTIONS.map((option) => option.value).filter((domain) =>
      visible.some((entry) => entry.group.domain === domain),
    );
    const keys = visible.filter((entry) => entry.group.rows.length > 0).map((entry) => groupKey(entry.group, entry.index));
    const allExpanded = keys.length > 0 && keys.every((key) => expandedGroups.includes(key));

    return (
      <div className="compare">
        <div className="compare-row compare-head">
          <div className="compare-col">
            <span className="side">Source</span>
            <strong>{preview.source.name}</strong>
            <span className="account">{preview.source.account_name}</span>
          </div>
          <div className="compare-col">
            <span className="side side-target">Cible</span>
            <strong>{preview.target.name}</strong>
            <span className="account">{preview.target.account_name}</span>
          </div>
        </div>

        <div className="compare-toolbar">
          <span>
            {addCount} élément(s) ajouté(s), {overwriteCount} écrasé(s) sur la cible
            {preview.sameAccount ? ' - même compte' : ' - comptes différents'}
          </span>
          <span>
            {emptyCount > 0 && (
              <span className="link" onClick={() => setShowEmpty(!showEmpty)}>
                {showEmpty ? `Masquer les ${emptyCount} groupe(s) vide(s)` : `Afficher les ${emptyCount} groupe(s) vide(s)`}
              </span>
            )}
            <span className="link" onClick={() => setExpandedGroups(allExpanded ? [] : keys)}>
              {allExpanded ? 'Tout replier' : 'Tout déplier'}
            </span>
          </span>
        </div>

        {domains.map((domain) => (
          <div className="compare-domain" key={`domain_${domain}`}>
            <div className="domain-title">{DOMAIN_TITLES[domain] || domain}</div>
            {visible
              .filter((entry) => entry.group.domain === domain)
              .map((entry) => renderGroup(entry.group, entry.index))}
          </div>
        ))}
      </div>
    );
  };

  return (
    <>
      <Modal
        className={className}
        forceRender={true}
        maskClosable={false}
        destroyOnClose={true}
        visible={visible}
        onCancel={() => onClose()}
        title="Prendre la configuration d'un autre compte"
        footer={[
          <Button key="back" onClick={onClose} disabled={loading}>
            Annuler
          </Button>,
          <Button key="submit" type="primary" loading={loading} onClick={() => form.submit()}>
            Comparer
          </Button>,
        ]}
      >
        <Form layout="vertical" form={form} onFinish={onFinish} size="large">
          <Form.Item
            name="sourceDepartmentId"
            label="Département source"
            rules={[{ required: true, message: 'Choisissez un département source' }]}
          >
            <Select
              getPopupContainer={(trigger) => trigger}
              showSearch
              placeholder="Rechercher un compte ou un département"
              filterOption={false}
              onSearch={onSearch}
              loading={searching}
              notFoundContent={searching ? 'Recherche...' : 'Aucun département trouvé'}
            >
              {departments.map((department) => (
                <Option key={`department_${department.department_id}`} value={department.department_id}>
                  {department.account_name} - {department.department_name}
                  {department.city ? ` (${department.city})` : ''}
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item label="Que voulez-vous copier ?">
            <Checkbox indeterminate={indeterminate} checked={allChecked} onChange={(e) => onCheckAll(e.target.checked)}>
              Tout sélectionner
            </Checkbox>
            <Checkbox.Group
              className="domains"
              options={domainOptions}
              value={checkedList}
              onChange={(values) => onChangeDomains(values as string[])}
            />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        className={className}
        width={1040}
        visible={!!preview}
        maskClosable={false}
        title="Ce qui sera copié"
        bodyStyle={{ maxHeight: '60vh', overflowY: 'auto' }}
        onCancel={() => setPreview(null)}
        footer={[
          <Button key="back" onClick={() => setPreview(null)} disabled={loading}>
            Annuler
          </Button>,
          <Button key="submit" type="primary" danger={overwriteCount > 0} loading={loading} onClick={onConfirmCopy}>
            {overwriteCount > 0 ? 'Écraser et copier' : 'Copier'}
          </Button>,
        ]}
      >
        {renderComparison()}
      </Modal>
    </>
  );
};

export default styled(ModalCopyConfig)`
  .domains {
    display: flex;
    flex-direction: column;
    margin-top: 10px;

    .ant-checkbox-wrapper {
      margin-left: 0;
      margin-bottom: 5px;
    }
  }

  .compare-row {
    display: flex;
    align-items: flex-start;
  }

  .compare-col {
    flex: 1 1 50%;
    min-width: 0;
    padding: 3px 12px;
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;

    &:first-child {
      border-right: 1px solid #f0f0f0;
    }
  }

  .compare-head {
    position: sticky;
    top: 0;
    z-index: 1;
    background: #fff;
    padding-bottom: 8px;
    border-bottom: 1px solid #f0f0f0;

    .side {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #fff;
      background: #00a651;
      border-radius: 3px;
      padding: 1px 6px;
      margin-right: 8px;
    }

    .side-target {
      background: #595959;
    }

    .account {
      margin-left: 8px;
      color: rgba(0, 0, 0, 0.45);
      font-size: 12px;
    }
  }

  .compare-toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 8px 12px;
    color: rgba(0, 0, 0, 0.55);
    font-size: 12px;

    .link {
      color: #1890ff;
      cursor: pointer;
      margin-left: 14px;
    }
  }

  .domain-title {
    margin: 12px 0 2px;
    padding: 0 12px;
    font-size: 12px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: rgba(0, 0, 0, 0.45);
  }

  .compare-group {
    border-top: 1px solid #f5f5f5;

    &.is-empty {
      opacity: 0.45;
    }

    .group-head {
      cursor: pointer;
      padding: 5px 0;

      &:hover {
        background: #fafafa;
      }

      .caret {
        margin-right: 6px;
        color: rgba(0, 0, 0, 0.45);
      }

      .total {
        margin-left: 6px;
        color: rgba(0, 0, 0, 0.45);
      }

      .summary {
        margin-left: 10px;
        font-size: 12px;
        color: rgba(0, 0, 0, 0.55);
        flex: 1 1 auto;
      }

      .note {
        margin-left: 10px;
        font-size: 12px;
        font-style: italic;
        color: rgba(0, 0, 0, 0.45);
      }

      .overwrite-toggle {
        margin-left: auto;
        padding-left: 10px;

        .ant-checkbox-wrapper {
          font-size: 12px;
        }
      }
    }
  }

  .compare-rows {
    padding-bottom: 6px;

    .compare-row:nth-child(even) {
      background: #fafafa;
    }

    .compare-row.has-details {
      cursor: pointer;

      &:hover {
        background: #f0f7ff;
      }
    }

    .caret {
      margin-right: 6px;
      color: rgba(0, 0, 0, 0.45);
    }

    .item {
      word-break: break-word;
    }

    .tag {
      display: inline-block;
      padding: 0 8px;
      border-radius: 10px;
      font-size: 12px;
      line-height: 20px;
      word-break: break-word;
    }

    .empty {
      color: rgba(0, 0, 0, 0.25);
    }

    .detail-count {
      margin-left: 8px;
      font-size: 11px;
      color: rgba(0, 0, 0, 0.35);
    }

    .compare-row.detail-row {
      background: #fbfbfb;
      font-size: 12px;

      .compare-col:first-child {
        padding-left: 32px;
      }

      .detail-label {
        margin-right: 8px;
        color: rgba(0, 0, 0, 0.45);
        font-family: monospace;
      }
    }

    .state {
      margin-left: auto;
      padding-left: 10px;
      font-size: 11px;
      white-space: nowrap;
    }

    .state-add {
      color: #00a651;
    }

    .state-overwrite {
      color: #fa8c16;
    }

    .state-replaced {
      color: #f5222d;
    }

    .state-identical,
    .state-skip,
    .state-keep {
      color: rgba(0, 0, 0, 0.35);
    }
  }
`;

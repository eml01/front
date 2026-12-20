import { faCheck, faLock, faLockOpen, faPlus, faTrash, faUsers } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { ClosingBatch } from '../api/closing';
import { formatStamp } from '../format';
import { Btn, Card, CardHead, Check, IconBtn, Inline, LinkBtn, Overline, Pill, SearchField, Stack } from './ui';

/**
 * Les lots d'un mois de paie.
 *
 * Un client envoie rarement sa paie en une fois : les etudiants partent d'abord,
 * les fixes quelques jours plus tard. Un lot porte les personnes qu'il couvre, se
 * cloture avec les memes controles restreints a ces gens, et s'exporte seul. Le
 * mois est cloture quand plus personne n'est hors lot.
 */

const Row = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 20px;
  border-top: 1px solid var(--border-1);
  flex-wrap: wrap;

  .name {
    font-size: 13px;
    font-weight: 600;
    color: var(--fg-1);
  }

  .detail {
    font-size: 12px;
    font-weight: 300;
    color: var(--fg-2);
  }
`;

const People = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 4px 18px;
  max-height: 260px;
  overflow-y: auto;
  padding: 4px 2px;
`;

const PersonRow = styled.button`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 4px 0;
  border: none;
  background: none;
  font: inherit;
  font-size: 12px;
  color: var(--fg-1);
  text-align: left;
  cursor: pointer;

  &:hover {
    color: var(--shy-green-dark);
  }
`;

const Creator = styled.div`
  padding: 16px 20px;
  border-top: 1px solid var(--border-1);
  background: #fbfcfe;
`;

interface Person {
  recordId: number;
  name: string | null;
}

interface Props {
  batches: ClosingBatch[];
  unbatched: Person[];
  /** Le lot dont l'ecran montre les controles, null pour le mois entier. */
  selectedId: number | null;
  monthClosed: boolean;
  busy: boolean;
  timezone?: string | null;
  onSelect: (batchId: number | null) => void;
  onCreate: (name: string, recordIds: number[]) => Promise<boolean>;
  onCloseBatch: (batch: ClosingBatch) => void;
  onReopenBatch: (batch: ClosingBatch) => void;
  onDeleteBatch: (batch: ClosingBatch) => void;
}

const ClosingBatches: React.FC<Props> = ({
  batches,
  unbatched,
  selectedId,
  monthClosed,
  busy,
  timezone,
  onSelect,
  onCreate,
  onCloseBatch,
  onReopenBatch,
  onDeleteBatch,
}) => {
  const { t } = useTranslation();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [search, setSearch] = useState('');
  const [picked, setPicked] = useState<number[]>([]);

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();

    return needle ? unbatched.filter((person) => (person.name ?? '').toLowerCase().includes(needle)) : unbatched;
  }, [unbatched, search]);

  const reset = () => {
    setCreating(false);
    setName('');
    setSearch('');
    setPicked([]);
  };

  const submit = async () => {
    if (!name.trim() || picked.length === 0) return;

    if (await onCreate(name.trim(), picked)) reset();
  };

  const toggle = (recordId: number) =>
    setPicked((current) =>
      current.includes(recordId) ? current.filter((id) => id !== recordId) : [...current, recordId],
    );

  if (batches.length === 0 && (monthClosed || unbatched.length === 0)) {
    return null;
  }

  return (
    <Card>
      <CardHead>
        <Overline>{t('payroll.batches.title')}</Overline>
        <span style={{ fontSize: 12, fontWeight: 300, color: 'var(--fg-2)' }}>
          {unbatched.length === 0
            ? t('payroll.batches.all-batched')
            : t(unbatched.length > 1 ? 'payroll.batches.remaining-many' : 'payroll.batches.remaining-one', {
                count: unbatched.length,
              })}
        </span>
      </CardHead>

      {batches.length === 0 && (
        <Row>
          <span className="detail">{t('payroll.batches.empty')}</span>
        </Row>
      )}

      {batches.map((batch) => {
        const closed = !!batch.closedAt;

        return (
          <Row key={batch.id} style={selectedId === batch.id ? { background: '#f4faf6' } : undefined}>
            <FontAwesomeIcon icon={faUsers} style={{ fontSize: 12, color: 'var(--shy-grey-300)' }} />
            <Stack gap={2} style={{ flex: 1, minWidth: 180 }}>
              <Inline gap={8}>
                <span className="name">{batch.name}</span>
                {closed ? (
                  <Pill tone="success">{t('payroll.batches.closed')}</Pill>
                ) : (
                  <Pill tone="warning">{t('payroll.batches.open')}</Pill>
                )}
                {batch.exportedAt && <Pill tone="neutral">{t('payroll.batches.exported')}</Pill>}
              </Inline>
              <span className="detail">
                {t(
                  batch.recordIds.length > 1 ? 'payroll.batches.people-many' : 'payroll.batches.people-one',
                  { count: batch.recordIds.length },
                )}
                {closed && batch.closedAt
                  ? `${t('payroll.batches.closed-stamp', { stamp: formatStamp(batch.closedAt, timezone) })}${
                      batch.closedBy ? t('payroll.batches.by', { name: batch.closedBy }) : ''
                    }`
                  : ''}
                {batch.exportedAt
                  ? t('payroll.batches.exported-stamp', { stamp: formatStamp(batch.exportedAt, timezone) })
                  : ''}
              </span>
            </Stack>

            <Inline gap={10}>
              <LinkBtn type="button" onClick={() => onSelect(selectedId === batch.id ? null : batch.id)}>
                {selectedId === batch.id ? t('payroll.batches.back-to-month') : t('payroll.batches.see-checks')}
              </LinkBtn>
              {closed ? (
                <Btn type="button" onClick={() => onReopenBatch(batch)} disabled={busy}>
                  <FontAwesomeIcon icon={faLockOpen} style={{ fontSize: 11 }} />
                  {t('payroll.batches.reopen')}
                </Btn>
              ) : (
                <>
                  <Btn type="button" variant="primary" onClick={() => onCloseBatch(batch)} disabled={busy}>
                    <FontAwesomeIcon icon={faLock} style={{ fontSize: 11 }} />
                    {t('payroll.batches.close-batch')}
                  </Btn>
                  <IconBtn type="button" title={t('payroll.batches.delete-batch')} onClick={() => onDeleteBatch(batch)} disabled={busy}>
                    <FontAwesomeIcon icon={faTrash} style={{ fontSize: 11 }} />
                  </IconBtn>
                </>
              )}
            </Inline>
          </Row>
        );
      })}

      {creating ? (
        <Creator>
          <Stack gap={12}>
            <Inline gap={12} style={{ flexWrap: 'wrap' }}>
              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder={t('payroll.batches.name-placeholder')}
                style={{
                  flex: 1,
                  minWidth: 240,
                  height: 38,
                  padding: '0 14px',
                  borderRadius: 10,
                  border: '1px solid var(--border-1)',
                  fontSize: 13,
                }}
              />
              <span style={{ fontSize: 12, fontWeight: 300, color: 'var(--fg-2)' }}>
                {t(picked.length > 1 ? 'payroll.batches.selected-many' : 'payroll.batches.selected-one', {
                  count: picked.length,
                  total: unbatched.length,
                })}
              </span>
            </Inline>

            <Inline gap={12} style={{ flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 220 }}>
                <SearchField value={search} onChange={setSearch} placeholder={t('payroll.batches.search')} />
              </div>
              <LinkBtn type="button" onClick={() => setPicked(visible.map((person) => person.recordId))}>
                {t('payroll.batches.select-all')}
              </LinkBtn>
              <LinkBtn type="button" onClick={() => setPicked([])}>
                {t('payroll.batches.deselect-all')}
              </LinkBtn>
            </Inline>

            <People>
              {visible.map((person) => (
                <PersonRow key={person.recordId} type="button" onClick={() => toggle(person.recordId)}>
                  <Check checked={picked.includes(person.recordId)} label={person.name ?? undefined} />
                  <span>{person.name ?? `#${person.recordId}`}</span>
                </PersonRow>
              ))}
            </People>

            <Inline gap={10}>
              <Btn
                type="button"
                variant={!name.trim() || picked.length === 0 ? 'disabled' : 'primary'}
                onClick={submit}
                disabled={busy || !name.trim() || picked.length === 0}
              >
                <FontAwesomeIcon icon={faCheck} style={{ fontSize: 11 }} />
                {t('payroll.batches.create')}
              </Btn>
              <LinkBtn type="button" onClick={reset}>
                {t('payroll.batches.cancel')}
              </LinkBtn>
            </Inline>
          </Stack>
        </Creator>
      ) : (
        !monthClosed &&
        unbatched.length > 0 && (
          <Row>
            <Btn type="button" onClick={() => setCreating(true)} disabled={busy}>
              <FontAwesomeIcon icon={faPlus} style={{ fontSize: 11 }} />
              {t('payroll.batches.create-batch')}
            </Btn>
            <span className="detail" style={{ flex: 1 }}>
              {t('payroll.batches.hint')}
            </span>
          </Row>
        )
      )}
    </Card>
  );
};

export default ClosingBatches;

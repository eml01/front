import { IHrSheetCode } from '@/types/reports/timesheets/code.model';
import { IHrSheet } from '@/types/reports/timesheets/sheet.model';
import { faMagnifyingGlass, faPlus, faXmark } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Modal } from 'antd';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { payrollTokens } from '../../styles/tokens';

/**
 * Choix d'un code de prestation a ajouter dans la section "Envoye en paie".
 *
 * La categorie affichee a droite est deduite de l'usage du code DANS cette
 * fiche (absence, regle interpretee, prestation) : le payload V4 ne renvoie
 * que id / code / name. La vraie famille existe cote base
 * (hr_timesheet_code_global.tag) mais n'est pas encore exposee.
 */

const Shell = styled.div`
  ${payrollTokens};
  display: flex;
  flex-direction: column;
  max-height: 78vh;
`;

const Header = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 24px 26px 18px;

  .titles {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .title {
    font-size: 18px;
    font-weight: 600;
  }

  .subtitle {
    font-size: 12px;
    font-weight: 300;
    color: var(--fg-2);
  }

  .close {
    flex: none;
    width: 28px;
    height: 28px;
    border: none;
    border-radius: 8px;
    background: none;
    color: var(--fg-2);
    font-size: 14px;
    cursor: pointer;

    &:hover {
      background: var(--shy-grey-50);
      color: var(--fg-1);
    }
  }
`;

const Search = styled.div`
  margin: 0 26px;
  display: flex;
  align-items: center;
  gap: 12px;
  height: 46px;
  padding: 0 16px;
  border: 1px solid var(--border-2);
  border-radius: 12px;
  color: var(--shy-grey-300);

  input {
    flex: 1;
    min-width: 0;
    border: none;
    outline: none;
    background: none;
    font-family: inherit;
    font-size: 13px;
    font-weight: 300;
    color: var(--fg-1);

    &::placeholder {
      color: var(--shy-grey-300);
    }
  }
`;

const Frequents = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  padding: 16px 26px 4px;

  .label {
    font-size: 12px;
    font-weight: 300;
    color: var(--fg-2);
    flex: none;
  }

  button {
    height: 28px;
    padding: 0 12px;
    border: none;
    border-radius: 999px;
    background: var(--shy-grey-100);
    font-family: inherit;
    font-size: 12px;
    font-weight: 300;
    color: var(--fg-1);
    cursor: pointer;
    white-space: nowrap;

    &:hover {
      background: var(--shy-green-light);
      color: var(--shy-green-dark);
    }
  }
`;

const List = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 10px 14px 6px;
  margin: 0 12px;
`;

const CodeRow = styled.button<{ selected?: boolean; disabled?: boolean }>`
  display: flex;
  align-items: center;
  gap: 16px;
  width: 100%;
  padding: 9px 12px;
  border: 1px solid ${({ selected }) => (selected ? 'var(--accent)' : 'transparent')};
  border-radius: 10px;
  background: ${({ selected }) => (selected ? 'var(--shy-green-light)' : 'transparent')};
  font-family: inherit;
  text-align: left;
  cursor: ${({ disabled }) => (disabled ? 'default' : 'pointer')};
  opacity: ${({ disabled }) => (disabled ? 0.45 : 1)};

  &:hover {
    background: ${({ selected, disabled }) =>
      disabled ? 'transparent' : selected ? 'var(--shy-green-light)' : 'var(--shy-grey-50)'};
  }

  .code {
    flex: none;
    min-width: 62px;
    padding: 5px 9px;
    border-radius: 8px;
    background: var(--shy-grey-100);
    font-size: 12px;
    font-weight: 600;
    color: var(--fg-1);
    font-variant-numeric: tabular-nums;
    text-align: center;
  }

  .name {
    flex: 1;
    min-width: 0;
    font-size: 13px;
    font-weight: 300;
    color: var(--fg-1);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .family {
    flex: none;
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--shy-grey-300);
    white-space: nowrap;
  }
`;

const Empty = styled.div`
  padding: 28px 12px;
  text-align: center;
  font-size: 13px;
  font-weight: 300;
  color: var(--fg-2);
`;

const Footer = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px 26px 22px;
  border-top: 1px solid var(--border-1);

  .hint {
    flex: 1;
    font-size: 12px;
    font-weight: 300;
    color: var(--fg-2);
  }

  button {
    height: 44px;
    padding: 0 22px;
    border-radius: 999px;
    font-family: inherit;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
  }

  .cancel {
    border: 1px solid var(--border-2);
    background: #fff;
    color: var(--fg-1);

    &:hover {
      background: var(--shy-grey-50);
    }
  }

  .confirm {
    display: flex;
    align-items: center;
    gap: 9px;
    border: 1px solid var(--accent);
    background: var(--accent);
    color: var(--shy-grey-900);

    &:disabled {
      border-color: var(--shy-grey-150);
      background: var(--shy-grey-150);
      color: var(--shy-grey-400);
      cursor: not-allowed;
    }
  }
`;

interface Props {
  open: boolean;
  sheet: IHrSheet;
  /** Codes deja presents dans "Envoye en paie" : on ne les ajoute pas deux fois. */
  usedCodes: string[];
  monthLabel: string;
  onClose: () => void;
  onAdd: (code: string) => void;
}

const FAMILIES: Record<string, string> = {
  dayoff: 'payroll.add-code.family-dayoff',
  rule: 'payroll.add-code.family-rule',
  worked: 'payroll.add-code.family-worked',
};

const AddCodeModal: React.FC<Props> = ({ open, sheet, usedCodes, monthLabel, onClose, onAdd }) => {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string | null>(null);

  /** Famille deduite de l'usage du code dans la fiche affichee. */
  const familyOf = (code: IHrSheetCode): string => {
    const id = String(code.id);
    if (Object.keys(sheet.DAYOFF ?? {}).some((key) => String(key) === id || Number(key) === Number(id))) {
      return t(FAMILIES.dayoff);
    }
    const rules = { ...(sheet.RULES?.PLANNED ?? {}), ...(sheet.RULES?.CLOCKIN ?? {}) };
    if (Object.keys(rules).some((key) => String(key) === id || Number(key) === Number(id))) {
      return t(FAMILIES.rule);
    }
    if (Object.keys({ ...sheet.PLANNED, ...sheet.CLOCKIN, ...sheet.TIMESHEETS }).includes(id)) {
      return t(FAMILIES.worked);
    }
    return '';
  };

  const codes = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return sheet.CODES.filter(
      (code) => !needle || String(code.id).toLowerCase().includes(needle) || code.name.toLowerCase().includes(needle),
    );
  }, [sheet.CODES, search]);

  /** Fréquents : les codes que cette fiche utilise déjà, ce sont les plus probables. */
  const frequents = useMemo(() => {
    const used = Object.keys({ ...sheet.TIMESHEETS, ...sheet.DAYOFF, ...sheet.PLANNED });
    return sheet.CODES.filter((code) => used.includes(String(code.id))).slice(0, 3);
  }, [sheet]);

  const close = () => {
    setSearch('');
    setSelected(null);
    onClose();
  };

  return (
    <Modal
      visible={open}
      onCancel={close}
      footer={null}
      closable={false}
      centered
      destroyOnClose
      width={560}
      bodyStyle={{ padding: 0, borderRadius: 16, overflow: 'hidden' }}
    >
      <Shell>
        <Header>
          <div className="titles">
            <span className="title">{t('payroll.add-code.title')}</span>
            <span className="subtitle">
              {sheet.user.name} · {monthLabel} · {t('payroll.add-code.subtitle')}
            </span>
          </div>
          <button type="button" className="close" onClick={close} aria-label={t('payroll.close')}>
            <FontAwesomeIcon icon={faXmark} />
          </button>
        </Header>

        <Search>
          <FontAwesomeIcon icon={faMagnifyingGlass} style={{ fontSize: 13 }} />
          <input
            autoFocus
            value={search}
            placeholder={t('payroll.add-code.search')}
            onChange={(event) => setSearch(event.target.value)}
          />
        </Search>

        {frequents.length > 0 && (
          <Frequents>
            <span className="label">{t('payroll.add-code.frequents')}</span>
            {frequents.map((code) => (
              <button key={code.id} type="button" onClick={() => setSelected(String(code.id))}>
                {code.id} · {code.name.toLowerCase()}
              </button>
            ))}
          </Frequents>
        )}

        <List>
          {codes.length === 0 ? (
            <Empty>{t('payroll.add-code.no-match', { search })}</Empty>
          ) : (
            codes.map((code) => {
              const id = String(code.id);
              const already = usedCodes.includes(id);
              return (
                <CodeRow
                  key={id}
                  type="button"
                  selected={selected === id}
                  disabled={already}
                  onClick={() => !already && setSelected(id)}
                  title={already ? t('payroll.add-code.already') : undefined}
                >
                  <span className="code">{code.id}</span>
                  <span className="name">{code.name}</span>
                  <span className="family">{already ? t('payroll.add-code.already-short') : familyOf(code)}</span>
                </CodeRow>
              );
            })
          )}
        </List>

        <Footer>
          <span className="hint">
            {selected
              ? t('payroll.add-code.will-add', { code: selected })
              : t('payroll.add-code.pick-one')}
          </span>
          <button type="button" className="cancel" onClick={close}>
            {t('payroll.add-code.cancel')}
          </button>
          <button
            type="button"
            className="confirm"
            disabled={!selected}
            onClick={() => {
              if (!selected) return;
              onAdd(selected);
              close();
            }}
          >
            <FontAwesomeIcon icon={faPlus} style={{ fontSize: 11 }} />
            {t('payroll.add-code.add')}
          </button>
        </Footer>
      </Shell>
    </Modal>
  );
};

export default AddCodeModal;

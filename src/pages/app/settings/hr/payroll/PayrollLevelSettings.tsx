import { useAppState } from '@/hooks/use-app-state';
import { useAuthState } from '@/hooks/use-auth-state';
import { hasPayrollTab, transmitsPayroll } from '@/pages/app/payroll/levels';
import {
  PayrollLevelEntry,
  PayrollLevelSettings as PayrollLevelSettingsData,
  PayrollRole,
  getLevelSettings,
  saveLevelSettings,
} from '@/pages/app/payroll/api/levelSettings';
import FormActions from '@/pages/app/settings/components/FormActions';
import { PayrollLevel } from '@/types/department.model';
import { handleError } from '@/utils';
import { faTrash } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Button, Checkbox, Form, Modal, Select, Spin, message } from 'antd';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

/**
 * Qui prepare la paie et qui la transmet, dans les parametres RH.
 *
 * Un etablissement se prepare rarement par la personne qui le cloture : les RH,
 * le planning et une partie des admins verifient le mois, une personne verrouille
 * les semaines et envoie le fichier. Le role Shyfter ne suffit donc pas, il faut
 * pouvoir descendre jusqu'a la personne.
 *
 * Le bloc parle au V4 (payroll/levels/settings), pas au PATCH /v3/settings du
 * reste de la page, et se lit juste sous celui des verrous : c'est la meme
 * question posee sur un autre sujet.
 */

/**
 * Pas de Partenaire ici : rien dans le produit ne permet de taguer quelqu'un comme
 * tel, la ligne serait decorative sur tous les comptes. Le back ne l'envoie plus
 * non plus, et ce role garde son defaut comme les autres.
 */
const ROLE_LABELS: { role: PayrollRole; labelKey: string; hintKey?: string }[] = [
  { role: PayrollRole.ADMIN, labelKey: 'SETTINGS.HR.PAYROLL_LEVEL.ROLES.ADMIN' },
  { role: PayrollRole.PLANNING, labelKey: 'SETTINGS.HR.PAYROLL_LEVEL.ROLES.PLANNING' },
  { role: PayrollRole.HR, labelKey: 'SETTINGS.HR.PAYROLL_LEVEL.ROLES.HR' },
];

const LEVEL_OPTIONS: { value: PayrollLevel; labelKey: string }[] = [
  { value: 'none', labelKey: 'SETTINGS.HR.PAYROLL_LEVEL.LEVELS.NONE' },
  { value: 'preparer', labelKey: 'SETTINGS.HR.PAYROLL_LEVEL.LEVELS.PREPARER' },
  { value: 'approver', labelKey: 'SETTINGS.HR.PAYROLL_LEVEL.LEVELS.APPROVER' },
];

/**
 * Le role tel que l'etablissement le nomme dans le payload, vers celui du reglage :
 * la carte sert a savoir quelle ligne de role s'applique a la personne qui lit.
 */
const ROLE_BY_DEPARTMENT_ROLE: Record<string, PayrollRole | undefined> = {
  ADMIN: PayrollRole.ADMIN,
  PLANNING: PayrollRole.PLANNING,
  HR: PayrollRole.HR,
};

/** Ce que chaque niveau permet, sous la ligne, pour ne pas avoir a le deviner. */
const LEVEL_HINT_KEYS: Record<PayrollLevel, string> = {
  none: 'SETTINGS.HR.PAYROLL_LEVEL.LEVEL_HINTS.NONE',
  preparer: 'SETTINGS.HR.PAYROLL_LEVEL.LEVEL_HINTS.PREPARER',
  approver: 'SETTINGS.HR.PAYROLL_LEVEL.LEVEL_HINTS.APPROVER',
};

/** Le titre et l'intro vivent au-dessus de la carte, comme les autres sections. */
const Section = styled.div`
  width: 100%;
  margin-top: 24px;

  h3 {
    margin: 0 0 10px;
    padding-top: 0;
  }

  .intro {
    font-size: 12px;
    font-weight: 300;
    color: #51657a;
    margin-bottom: 10px;
  }
`;

const Card = styled.div`
  background: #fff;
  border: 1px solid #eceff4;
  border-radius: 12px;
  padding: 20px 22px;
  width: 100%;

  .intro {
    font-size: 12px;
    font-weight: 300;
    color: #51657a;
    margin-bottom: 18px;
  }

  .row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 11px 0;
    border-bottom: 1px solid #f2f4f7;

    &:last-of-type {
      border-bottom: none;
    }
  }

  .row .name {
    flex: 1;
    min-width: 0;
    font-size: 13px;
  }

  .row .hint {
    display: block;
    font-size: 11px;
    font-weight: 300;
    color: #7b8ca0;
  }

  .row .state {
    font-size: 11px;
    font-weight: 300;
    color: #7b8ca0;
    width: 190px;
    text-align: right;
  }

  .section-title {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: #8b9bb0;
    margin: 22px 0 6px;
  }

  .add {
    display: flex;
    gap: 10px;
    align-items: center;
    margin-top: 12px;
    flex-wrap: wrap;
  }

  .apply-all {
    margin-top: 18px;
    padding-top: 16px;
    border-top: 1px solid #f2f4f7;
    font-size: 13px;
  }

  .apply-all .hint {
    display: block;
    margin-left: 24px;
    font-size: 11px;
    font-weight: 300;
    color: #7b8ca0;
  }
`;

const PayrollLevelSettings: React.FC = () => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const { users, activeDepartment } = useAppState();
  const { userDetails } = useAuthState();
  /**
   * Se retirer soi-meme le niveau de responsable est permis : passer la main et ne
   * garder que la preparation est une decision qui vous appartient. Mais cet ecran
   * est alors ferme, et il faudra un autre responsable pour vous remettre, donc on
   * le demande avant plutot que de le faire decouvrir apres.
   *
   * Le back refuse le seul cas irrattrapable, celui du dernier responsable.
   */
  const me = Number(userDetails?.id ?? 0);
  /**
   * Seulement pour qui transmet : ce bloc decide qui transmet, un preparateur qui
   * pourrait l'ouvrir se donnerait le droit lui-meme.
   */
  const available = hasPayrollTab(activeDepartment) && transmitsPayroll(activeDepartment);
  const [settings, setSettings] = useState<PayrollLevelSettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [pickedUser, setPickedUser] = useState<number | undefined>(undefined);
  const [applyToAll, setApplyToAll] = useState(false);

  /** Relit les reglages enregistres : c'est aussi ce que fait Annuler. */
  const reload = () => {
    setLoading(true);
    getLevelSettings()
      .then((next) => {
        setSettings(next);
        setDirty(false);
        setApplyToAll(false);
      })
      .catch((error) => handleError(error))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!available) {
      setLoading(false);

      return;
    }

    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [available, activeDepartment?.id]);

  /** Les utilisateurs se designent par leur login (mainId), pas par leur record. */
  const pickable = useMemo(
    () =>
      users
        .filter((user) => user.mainId && !settings?.users.some((entry) => entry.userId === Number(user.mainId)))
        .map((user) => ({
          value: Number(user.mainId),
          label: `${user.firstname ?? ''} ${user.lastname ?? ''}`.trim() || user.email || String(user.mainId),
        })),
    [users, settings],
  );

  const setRole = (role: PayrollRole, level: PayrollLevel) => {
    if (!settings) return;
    setDirty(true);
    setSettings({
      ...settings,
      roles: settings.roles.map((entry) => (entry.role === role ? { ...entry, level, default: false } : entry)),
    });
  };

  const setUser = (userId: number, level: PayrollLevel) => {
    if (!settings) return;
    setDirty(true);
    setSettings({
      ...settings,
      users: settings.users.map((entry) => (entry.userId === userId ? { ...entry, level } : entry)),
    });
  };

  const addUser = () => {
    if (!settings || !pickedUser) return;
    const label = pickable.find((option) => option.value === pickedUser)?.label;
    setDirty(true);
    setSettings({
      ...settings,
      users: [
        ...settings.users,
        {
          userId: pickedUser,
          userName: label,
          // Preparateur par defaut : c'est la raison meme pour laquelle on nomme
          // quelqu'un, le reste suit deja son role. Sauf soi, qu'on ne s'ajoute que
          // pour garder le niveau que le role vient de perdre.
          level: pickedUser === me ? 'approver' : 'preparer',
          default: false,
        },
      ],
    });
    setPickedUser(undefined);
  };

  /**
   * Le niveau que la sauvegarde me laisserait : ligne nominative, sinon ligne de mon
   * role, sinon le defaut. La meme cascade que PayrollLevelResolver cote V4, mais ici
   * seulement pour prevenir avant le clic.
   */
  const myLevelAfterSave = (): PayrollLevel => {
    const mine = settings?.users.find((entry) => entry.userId === me);

    if (mine) {
      return mine.level;
    }

    const myRole = ROLE_BY_DEPARTMENT_ROLE[activeDepartment?.role ?? ''];
    const forRole = myRole === undefined ? undefined : settings?.roles.find((entry) => entry.role === myRole);

    return forRole?.level ?? 'approver';
  };

  const removeUser = (userId: number) => {
    if (!settings) return;
    setDirty(true);
    setSettings({ ...settings, users: settings.users.filter((entry) => entry.userId !== userId) });
  };

  const save = () => {
    if (!settings) return;

    if (myLevelAfterSave() !== 'approver') {
      Modal.confirm({
        title: t('SETTINGS.HR.PAYROLL_LEVEL.LOSE_ACCESS.TITLE'),
        type: 'warning',
        content: t('SETTINGS.HR.PAYROLL_LEVEL.LOSE_ACCESS.CONTENT'),
        cancelText: t('GLOBAL.CANCEL'),
        okText: t('SETTINGS.HR.PAYROLL_LEVEL.LOSE_ACCESS.CONFIRM'),
        okType: 'danger',
        maskClosable: true,
        onOk: () => persist(),
      });

      return;
    }

    persist();
  };

  const persist = () => {
    if (!settings) return;
    setSaving(true);
    saveLevelSettings({
      applyToAllDepartments: applyToAll,
      roles: settings.roles
        .filter((entry) => entry.role !== undefined)
        .map((entry) => ({ role: entry.role as PayrollRole, level: entry.level })),
      users: settings.users
        .filter((entry) => entry.userId !== undefined)
        .map((entry) => ({ userId: entry.userId as number, level: entry.level })),
    })
      .then((next) => {
        setSettings(next);
        setDirty(false);
        setApplyToAll(false);
        message.success(t('SETTINGS.HR.PAYROLL_LEVEL.SAVED'));
      })
      // Le back refuse une configuration qui ne laisse personne pour clôturer : son
      // message dit quoi faire, il vaut mieux que le nôtre.
      .catch((error) => handleError(error))
      .finally(() => setSaving(false));
  };

  if (!available) {
    return null;
  }

  if (loading) {
    return (
      <Card>
        <Spin />
      </Card>
    );
  }

  if (!settings) {
    return null;
  }

  const roleEntry = (role: PayrollRole): PayrollLevelEntry | undefined =>
    settings.roles.find((entry) => entry.role === role);

  const group = settings.availableDepartments ?? [];
  const levelOptions = LEVEL_OPTIONS.map(({ value, labelKey }) => ({ value, label: t(labelKey) }));

  return (
    // Un vrai <form> : avec component="div", le bouton submit de la barre collante
    // n'a rien a soumettre et le clic ne declenche rien.
    <Form onFinish={save}>
      <Section>
        <h3>{t('SETTINGS.HR.PAYROLL_LEVEL.TITLE')}</h3>
        <Card>
          <div className="intro">{t('SETTINGS.HR.PAYROLL_LEVEL.INTRO')}</div>

          <div className="section-title">{t('SETTINGS.HR.PAYROLL_LEVEL.BY_ROLE')}</div>
          {ROLE_LABELS.map(({ role, labelKey, hintKey }) => {
            const entry = roleEntry(role);
            const level = entry?.level ?? 'approver';
            // Un role que personne ne porte ici ne repond de rien : le dire sous le
            // nom evite de donner le niveau a un role vide, puis de se voir refuser.
            const holders = entry?.holders;
            const nobody = holders === 0;

            return (
              <div className="row" key={role}>
                <span className="name">
                  {t(labelKey)}
                  {nobody ? (
                    <span className="hint">{t('SETTINGS.HR.PAYROLL_LEVEL.ROLE_EMPTY')}</span>
                  ) : (
                    hintKey && <span className="hint">{t(hintKey)}</span>
                  )}
                </span>
                <span className="state">
                  {nobody && level === 'approver'
                    ? t('SETTINGS.HR.PAYROLL_LEVEL.ROLE_EMPTY_APPROVER')
                    : t(LEVEL_HINT_KEYS[level])}
                  {entry?.default ? ` (${t('SETTINGS.HR.PAYROLL_LEVEL.DEFAULT')})` : ''}
                </span>
                <Select
                  style={{ minWidth: 160 }}
                  value={level}
                  options={levelOptions}
                  onChange={(value) => setRole(role, value as PayrollLevel)}
                />
              </div>
            );
          })}

          <div className="section-title">{t('SETTINGS.HR.PAYROLL_LEVEL.BY_PERSON')}</div>
          <div className="intro" style={{ marginBottom: 10 }}>
            {t('SETTINGS.HR.PAYROLL_LEVEL.BY_PERSON_INTRO')}
          </div>
          {settings.users.length === 0 && (
            <div className="intro" style={{ marginBottom: 0 }}>
              {t('SETTINGS.HR.PAYROLL_LEVEL.NO_EXCEPTION')}
            </div>
          )}
          {settings.users.map((entry) => {
            const itsYou = entry.userId === me;

            return (
              <div className="row" key={entry.userId}>
                <span className="name">
                  {entry.userName ?? t('SETTINGS.HR.PAYROLL_LEVEL.USER_FALLBACK', { id: entry.userId })}
                  <span className="hint">
                    {itsYou ? t('SETTINGS.HR.PAYROLL_LEVEL.USER_HINT_SELF') : t('SETTINGS.HR.PAYROLL_LEVEL.USER_HINT')}
                  </span>
                </span>
                <span className="state">{t(LEVEL_HINT_KEYS[entry.level])}</span>
                <Select
                  style={{ minWidth: 160 }}
                  value={entry.level}
                  options={levelOptions}
                  onChange={(value) => setUser(entry.userId as number, value as PayrollLevel)}
                />
                <Button
                  type="text"
                  size="small"
                  icon={<FontAwesomeIcon icon={faTrash} style={{ fontSize: 11 }} />}
                  onClick={() => removeUser(entry.userId as number)}
                />
              </div>
            );
          })}

          <div className="add">
            <Select
              showSearch
              allowClear
              style={{ minWidth: 260 }}
              placeholder={t('SETTINGS.HR.PAYROLL_LEVEL.ADD_EXCEPTION')}
              value={pickedUser}
              options={pickable}
              optionFilterProp="label"
              onChange={(value) => setPickedUser(value as number | undefined)}
            />
            <Button onClick={addUser} disabled={!pickedUser}>
              {t('SETTINGS.HR.PAYROLL_LEVEL.ADD')}
            </Button>
          </div>

          {/* Un seul etablissement : rien a recopier, donc pas de case du tout. */}
          {group.length > 1 && (
            <div className="apply-all">
              <Checkbox
                checked={applyToAll}
                onChange={(event) => {
                  setDirty(true);
                  setApplyToAll(event.target.checked);
                }}
              >
                {t('SETTINGS.HR.PAYROLL_LEVEL.APPLY_TO_ALL', { total: group.length })}
              </Checkbox>
              <span className="hint">{t('SETTINGS.HR.PAYROLL_LEVEL.APPLY_TO_ALL_HINT')}</span>
            </div>
          )}
        </Card>
      </Section>

      {/* La barre collante flotte au-dessus du contenu : sans cette reserve, elle
          recouvre la derniere ligne du bloc. */}
      <div style={{ height: 90 }} />

      <FormActions saving={saving} active={dirty} onReset={reload} />
    </Form>
  );
};

export default PayrollLevelSettings;

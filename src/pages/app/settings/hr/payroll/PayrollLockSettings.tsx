import { useAppState } from '@/hooks/use-app-state';
import { hasPayrollTab, transmitsPayroll } from '@/pages/app/payroll/levels';
import {
  LockAudienceEntry,
  LockRole,
  LockSettings,
  getLockSettings,
  saveLockSettings,
} from '@/pages/app/payroll/api/lockSettings';
import FormActions from '@/pages/app/settings/components/FormActions';
import { handleError } from '@/utils';
import { faTrash } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Button, Form, Select, Spin, Switch, message } from 'antd';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

/**
 * Qui le verrouillage de la paie bloque, dans les parametres RH.
 *
 * Un verrou qui bloque tout le monde empecherait un admin de corriger l'erreur
 * que le verrou vient de reveler, et un verrou qui ne bloque personne est
 * decoratif : c'est donc un reglage, par role, avec la possibilite de descendre
 * jusqu'a une personne.
 *
 * Le bloc parle au V4 (payroll/locks/settings), pas au PATCH /v3/settings du
 * reste de la page : le reglage vit avec le verrou, pas avec les parametres RH
 * historiques.
 */

const ROLE_LABELS: { role: LockRole; labelKey: string; hintKey?: string }[] = [
  {
    role: LockRole.ADMIN,
    labelKey: 'SETTINGS.HR.PAYROLL_LOCK.ROLES.ADMIN',
    hintKey: 'SETTINGS.HR.PAYROLL_LOCK.ROLES.ADMIN_HINT',
  },
  { role: LockRole.PLANNING, labelKey: 'SETTINGS.HR.PAYROLL_LOCK.ROLES.PLANNING' },
  { role: LockRole.HR, labelKey: 'SETTINGS.HR.PAYROLL_LOCK.ROLES.HR' },
  {
    role: LockRole.EMPLOYEE,
    labelKey: 'SETTINGS.HR.PAYROLL_LOCK.ROLES.EMPLOYEE',
    hintKey: 'SETTINGS.HR.PAYROLL_LOCK.ROLES.EMPLOYEE_HINT',
  },
];

/** Le titre et l'intro vivent au-dessus de la carte, comme les autres sections. */
const Section = styled.div`
  width: 100%;
  margin-top: 24px;

  /* Le vert majuscule vient de la page (.ant-layout-content h3) : on ne touche
     qu'aux marges, pour que ce titre se lise comme les autres sections. */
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
    width: 170px;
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

  /* Un interrupteur se lit comme les autres reglages de la page : titre, explication
     grise dessous, controle a droite, une ligne pour separer. Le fond gris en faisait
     un encart a part, alors que c'est le meme genre de reglage. */
  .enforce {
    display: flex;
    align-items: center;
    gap: 20px;
    padding: 16px 0;
    border-bottom: 1px solid #f2f4f7;
  }

  /* La carte porte deja son propre air en haut et en bas. */
  .enforce:first-child {
    padding-top: 0;
  }

  .enforce:last-child {
    border-bottom: none;
  }

  .enforce .text {
    flex: 1;
    font-size: 13px;
    font-weight: 300;
    line-height: 1.6;
    color: #8b9bb0;
  }

  .enforce strong {
    display: block;
    font-size: 14px;
    font-weight: 600;
    color: #1f2c3d;
    margin-bottom: 3px;
  }

  .add {
    display: flex;
    gap: 10px;
    align-items: center;
    margin-top: 12px;
    flex-wrap: wrap;
  }
`;

const PayrollLockSettings: React.FC = () => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const { users, activeDepartment } = useAppState();
  /**
   * Seulement pour qui transmet : un verrou decide de qui peut encore modifier le
   * mois, un preparateur n'a pas a se l'accorder. L'endpoint le refuse, donc l'appeler
   * ne ferait qu'un 403 de plus au chargement de la page.
   */
  const available = hasPayrollTab(activeDepartment) && transmitsPayroll(activeDepartment);
  const [settings, setSettings] = useState<LockSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [pickedUser, setPickedUser] = useState<number | undefined>(undefined);

  /** Relit les reglages enregistres : c'est aussi ce que fait Annuler. */
  const reload = () => {
    setLoading(true);
    getLockSettings()
      .then((next) => {
        setSettings(next);
        setDirty(false);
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

  const setRole = (role: LockRole, blocked: boolean) => {
    if (!settings) return;
    setDirty(true);
    setSettings({
      ...settings,
      roles: settings.roles.map((entry) => (entry.role === role ? { ...entry, blocked, default: false } : entry)),
    });
  };

  const setUser = (userId: number, blocked: boolean) => {
    if (!settings) return;
    setDirty(true);
    setSettings({
      ...settings,
      users: settings.users.map((entry) => (entry.userId === userId ? { ...entry, blocked } : entry)),
    });
  };

  const addUser = () => {
    if (!settings || !pickedUser) return;
    const label = pickable.find((option) => option.value === pickedUser)?.label;
    setDirty(true);
    setSettings({
      ...settings,
      users: [...settings.users, { userId: pickedUser, userName: label, blocked: false, default: false }],
    });
    setPickedUser(undefined);
  };

  const removeUser = (userId: number) => {
    if (!settings) return;
    setDirty(true);
    setSettings({ ...settings, users: settings.users.filter((entry) => entry.userId !== userId) });
  };

  const save = () => {
    if (!settings) return;
    setSaving(true);
    saveLockSettings({
      enforced: settings.enforced,
      strictClosing: settings.strictClosing,
      multiDepartmentExport: settings.multiDepartmentExport,
      multiDepartmentExportDepartments: settings.multiDepartmentExportDepartments,
      roles: settings.roles
        .filter((entry) => entry.role !== undefined)
        .map((entry) => ({ role: entry.role as LockRole, blocked: entry.blocked })),
      users: settings.users
        .filter((entry) => entry.userId !== undefined)
        .map((entry) => ({ userId: entry.userId as number, blocked: entry.blocked })),
    })
      .then((next) => {
        setSettings(next);
        setDirty(false);
        message.success(t('SETTINGS.HR.PAYROLL_LOCK.SAVED'));
      })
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

  const roleEntry = (role: LockRole): LockAudienceEntry | undefined =>
    settings.roles.find((entry) => entry.role === role);

  const group = settings.availableDepartments ?? [];
  const dossiers = new Set(
    group
      .filter((entry) => settings.multiDepartmentExportDepartments.includes(entry.departmentId))
      .map((e) => e.dossier),
  );

  return (
    // Un vrai <form> : avec component="div", le bouton submit de la barre collante
    // n'a rien a soumettre et le clic ne declenche rien.
    <Form onFinish={save}>
      <Section>
        <h3>{t('SETTINGS.HR.PAYROLL_LOCK.TITLE')}</h3>
        <Card>
          <div className="enforce">
            <div className="text">
              <strong>{t('SETTINGS.HR.PAYROLL_LOCK.ENFORCE.TITLE')}</strong>
              {t('SETTINGS.HR.PAYROLL_LOCK.ENFORCE.DESCRIPTION')}
            </div>
            <Switch
              checked={settings.enforced}
              onChange={(checked) => {
                setDirty(true);
                setSettings({ ...settings, enforced: checked });
              }}
            />
          </div>

          {/* Verrou desactive : le detail de qui il bloque ne veut rien dire, il n'y a
              rien a bloquer. On le cache plutot que de le laisser trompeusement lisible. */}
          {settings.enforced && (
            <>
              <div className="section-title">{t('SETTINGS.HR.PAYROLL_LOCK.BY_ROLE')}</div>
              {ROLE_LABELS.map(({ role, labelKey, hintKey }) => {
                const entry = roleEntry(role);

                return (
                  <div className="row" key={role}>
                    <span className="name">
                      {t(labelKey)}
                      {hintKey && <span className="hint">{t(hintKey)}</span>}
                    </span>
                    <span className="state">
                      {entry?.blocked
                        ? t('SETTINGS.HR.PAYROLL_LOCK.BLOCKED')
                        : t('SETTINGS.HR.PAYROLL_LOCK.NOT_BLOCKED')}
                      {entry?.default ? ` (${t('SETTINGS.HR.PAYROLL_LOCK.DEFAULT')})` : ''}
                    </span>
                    <Switch checked={Boolean(entry?.blocked)} onChange={(checked) => setRole(role, checked)} />
                  </div>
                );
              })}

              <div className="section-title">{t('SETTINGS.HR.PAYROLL_LOCK.BY_USER')}</div>
              {settings.users.length === 0 && (
                <div className="intro" style={{ marginBottom: 0 }}>
                  {t('SETTINGS.HR.PAYROLL_LOCK.NO_EXCEPTION')}
                </div>
              )}
              {settings.users.map((entry) => (
                <div className="row" key={entry.userId}>
                  <span className="name">
                    {entry.userName ?? t('SETTINGS.HR.PAYROLL_LOCK.USER_FALLBACK', { id: entry.userId })}
                    <span className="hint">{t('SETTINGS.HR.PAYROLL_LOCK.USER_HINT')}</span>
                  </span>
                  <span className="state">
                    {entry.blocked ? t('SETTINGS.HR.PAYROLL_LOCK.BLOCKED') : t('SETTINGS.HR.PAYROLL_LOCK.NOT_BLOCKED')}
                  </span>
                  <Switch checked={entry.blocked} onChange={(checked) => setUser(entry.userId as number, checked)} />
                  <Button
                    type="text"
                    size="small"
                    icon={<FontAwesomeIcon icon={faTrash} style={{ fontSize: 11 }} />}
                    onClick={() => removeUser(entry.userId as number)}
                  />
                </div>
              ))}

              <div className="add">
                <Select
                  showSearch
                  allowClear
                  style={{ minWidth: 260 }}
                  placeholder={t('SETTINGS.HR.PAYROLL_LOCK.ADD_EXCEPTION')}
                  value={pickedUser}
                  options={pickable}
                  optionFilterProp="label"
                  onChange={(value) => setPickedUser(value as number | undefined)}
                />
                <Button onClick={addUser} disabled={!pickedUser}>
                  {t('SETTINGS.HR.PAYROLL_LOCK.ADD')}
                </Button>
              </div>
            </>
          )}

          <div className="enforce">
            <div className="text">
              <strong>{t('SETTINGS.HR.PAYROLL_LOCK.STRICT_CLOSING.TITLE')}</strong>
              {t('SETTINGS.HR.PAYROLL_LOCK.STRICT_CLOSING.DESCRIPTION')}
            </div>
            <Switch
              checked={settings.strictClosing}
              onChange={(checked) => {
                setDirty(true);
                setSettings({ ...settings, strictClosing: checked });
              }}
            />
          </div>

          {/* Un seul etablissement : rien a regrouper, donc pas de bloc du tout. */}
          {group.length > 1 && (
            <>
              <div className="section-title">{t('SETTINGS.HR.PAYROLL_LOCK.MULTI.TITLE')}</div>
              <div className="intro" style={{ marginBottom: 12 }}>
                {t('SETTINGS.HR.PAYROLL_LOCK.MULTI.INTRO', { total: group.length })}
              </div>
              <div className="enforce">
                <div className="text">
                  <strong>{t('SETTINGS.HR.PAYROLL_LOCK.MULTI.TOGGLE_TITLE')}</strong>
                  {t('SETTINGS.HR.PAYROLL_LOCK.MULTI.TOGGLE_DESCRIPTION')}
                </div>
                <Switch
                  checked={settings.multiDepartmentExport}
                  onChange={(checked) => {
                    setDirty(true);
                    setSettings({ ...settings, multiDepartmentExport: checked });
                  }}
                />
              </div>

              {settings.multiDepartmentExport && (
                <>
                  <div className="section-title">{t('SETTINGS.HR.PAYROLL_LOCK.MULTI.SELECTED_TITLE')}</div>
                  {group.map((entry) => (
                    <div className="row" key={entry.departmentId}>
                      <span className="name">
                        {entry.name}
                        <span className="hint">
                          {t('SETTINGS.HR.PAYROLL_LOCK.MULTI.DOSSIER', {
                            dossier: entry.dossier || t('SETTINGS.HR.PAYROLL_LOCK.MULTI.DOSSIER_MISSING'),
                          })}
                        </span>
                      </span>
                      <Switch
                        checked={settings.multiDepartmentExportDepartments.includes(entry.departmentId)}
                        onChange={(checked) => {
                          setDirty(true);
                          setSettings({
                            ...settings,
                            multiDepartmentExportDepartments: checked
                              ? [...settings.multiDepartmentExportDepartments, entry.departmentId]
                              : settings.multiDepartmentExportDepartments.filter((id) => id !== entry.departmentId),
                          });
                        }}
                      />
                    </div>
                  ))}
                  {dossiers.size > 1 && (
                    <div className="intro" style={{ marginTop: 14, marginBottom: 0, color: '#c0392b' }}>
                      {t('SETTINGS.HR.PAYROLL_LOCK.MULTI.MULTIPLE_DOSSIERS', { dossiers: dossiers.size })}
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </Card>
      </Section>

      {/* Pas de reserve de hauteur ici : ce bloc n'est plus le dernier de la page, et
          celle du bloc suivant suffit. Elle creusait un trou entre les deux titres. */}

      {/* La meme barre collante que le reste de la page : un reglage se confirme au
          meme endroit, quelle que soit la section qu'on vient de toucher. */}
      <FormActions saving={saving} active={dirty} onReset={reload} />
    </Form>
  );
};

export default PayrollLockSettings;

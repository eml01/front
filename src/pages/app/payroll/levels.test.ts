import { IDepartment, PayrollLevel } from '@/types/department.model';
import { payrollTabsFor } from './components/PayrollShell';
import { canAccessPayroll, hasPayrollTab, isApproverScreen, transmitsPayroll } from './levels';

/** Un etablissement reduit a ce que la question demande. */
const department = (level?: PayrollLevel, lockEnforced = true): IDepartment =>
  (({ params: { payrollLevel: level, payrollLockEnforced: lockEnforced } } as unknown) as IDepartment);

const paths = (value: IDepartment): string[] => payrollTabsFor(value).map((tab) => tab.path);

/** Un etablissement reduit a son pays. */
const inCountry = (countryCode?: string): IDepartment => (({ countryCode } as unknown) as IDepartment);

describe('hasPayrollTab', () => {
  /**
   * Le parcours est ecrit autour de la paie belge : la dimona, le secretariat
   * social, le numero SSA. Ailleurs il ne dirait rien de juste.
   */
  it("n'existe qu'en Belgique", () => {
    expect(hasPayrollTab(inCountry('BE'))).toBe(true);
    expect(hasPayrollTab(inCountry('FR'))).toBe(false);
    expect(hasPayrollTab(inCountry('LU'))).toBe(false);
    expect(hasPayrollTab(inCountry('NL'))).toBe(false);
  });

  /** Pays inconnu, on se tait plutot que d'ouvrir un onglet qui ne s'applique pas. */
  it('se ferme quand le pays est inconnu', () => {
    expect(hasPayrollTab(inCountry(undefined))).toBe(false);
    expect(hasPayrollTab(undefined)).toBe(false);
  });
});

describe('canAccessPayroll', () => {
  const belgianDepartment: IDepartment = {
    countryCode: 'BE',
    accountType: 'PRO',
    access: { reports: true, timesheets: true },
  };

  it.each(['ADMIN', 'PLANNING', 'HR'] as const)('requires Reports access for %s', (role) => {
    const value = { ...belgianDepartment, role };

    expect(canAccessPayroll(value)).toBe(true);
    expect(canAccessPayroll({ ...value, access: { reports: false, timesheets: true } })).toBe(false);
    expect(canAccessPayroll({ ...value, access: { timesheets: true } })).toBe(false);
  });

  it('still requires timesheets access', () => {
    expect(canAccessPayroll({ ...belgianDepartment, access: { reports: true, timesheets: false } })).toBe(false);
    expect(canAccessPayroll({ ...belgianDepartment, access: { reports: true } })).toBe(false);
  });

  it('keeps the existing country and account restrictions', () => {
    expect(canAccessPayroll({ ...belgianDepartment, countryCode: 'FR' })).toBe(false);
    expect(canAccessPayroll({ ...belgianDepartment, countryCode: undefined })).toBe(false);
    expect(canAccessPayroll({ ...belgianDepartment, accountType: 'RGPD' })).toBe(false);
  });

  it('denies access before department permissions are available', () => {
    expect(canAccessPayroll({ ...belgianDepartment, access: undefined })).toBe(false);
    expect(canAccessPayroll(undefined)).toBe(false);
  });
});

describe('transmitsPayroll', () => {
  /**
   * Le defaut est celui du back : tout manager transmet tant que le compte n'a rien
   * configure. Un compte qui n'a jamais ouvert le reglage ne doit rien perdre.
   */
  it('transmet quand le niveau est absent', () => {
    expect(transmitsPayroll(department(undefined))).toBe(true);
    expect(transmitsPayroll(undefined)).toBe(true);
  });

  it('ne transmet pas quand la personne prepare', () => {
    expect(transmitsPayroll(department('preparer'))).toBe(false);
    expect(transmitsPayroll(department('none'))).toBe(false);
  });
});

describe('payrollTabsFor', () => {
  it('donne les six onglets a qui transmet', () => {
    expect(paths(department('approver'))).toHaveLength(6);
  });

  it('retire le verrouillage, l’export et le rapport complet a un preparateur', () => {
    expect(paths(department('preparer'))).toEqual([
      '/app/payroll/closing',
      '/app/payroll/period-summary',
      '/app/payroll/hours-balance',
    ]);
  });

  /** Le verrou non applique n'empeche rien : le proposer ferait croire a une protection. */
  it('retire le verrouillage au responsable d’un compte qui ne l’applique pas', () => {
    expect(paths(department('approver', false))).not.toContain('/app/payroll/locking');
    expect(paths(department('approver', false))).toContain('/app/payroll/export');
  });
});

describe('isApproverScreen', () => {
  it('reconnait les ecrans reserves, sous-chemins compris', () => {
    expect(isApproverScreen('/app/payroll/locking')).toBe(true);
    expect(isApproverScreen('/app/payroll/full-report?month=2026-08')).toBe(true);
  });

  it('laisse passer les ecrans que tout le monde a', () => {
    expect(isApproverScreen('/app/payroll/closing')).toBe(false);
    expect(isApproverScreen('/app/team/collaborators')).toBe(false);
  });
});

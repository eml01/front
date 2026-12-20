import { chapterFor } from './PayrollVideo';

const NONE = new Set<string>();

describe('chapterFor', () => {
  it('opens on the introduction, whichever screen one lands on', () => {
    expect(chapterFor('/app/payroll/closing', 'fr', [], NONE)?.notice).toBe('payroll-intro');
    expect(chapterFor('/app/payroll/hours-balance', 'fr', [], NONE)?.notice).toBe('payroll-intro');
  });

  it('gives the screen its own video once the introduction is behind', () => {
    const dismissed = ['payroll-intro'];

    expect(chapterFor('/app/payroll/closing', 'fr', dismissed, NONE)?.notice).toBe('payroll-closing');
    expect(chapterFor('/app/payroll/period-summary/all', 'fr', dismissed, NONE)?.notice).toBe('payroll-period-summary');
    expect(chapterFor('/app/payroll/export', 'fr', dismissed, NONE)?.notice).toBe('payroll-export');
    expect(chapterFor('/app/payroll/full-report', 'fr', dismissed, NONE)?.notice).toBe('payroll-full-report');
    expect(chapterFor('/app/payroll/hours-balance', 'fr', dismissed, NONE)?.notice).toBe('payroll-hours-balance');
  });

  it('follows a sheet down to its detail, which is the same screen', () => {
    expect(chapterFor('/app/payroll/period-summary/42/1767222000', 'fr', ['payroll-intro'], NONE)?.notice).toBe(
      'payroll-period-summary',
    );
  });

  // Le commentaire est parlé : une voix française sous une interface anglaise
  // n'apprend rien, donc pas de fenêtre du tout.
  it('stays shut for a language nothing was recorded in', () => {
    expect(chapterFor('/app/payroll/closing', 'en', [], NONE)).toBeUndefined();
    expect(chapterFor('/app/payroll/closing', 'es', ['payroll-intro'], NONE)).toBeUndefined();
  });

  it('reads a regional language as its language', () => {
    expect(chapterFor('/app/payroll/closing', 'fr-BE', [], NONE)?.notice).toBe('payroll-intro');
    expect(chapterFor('/app/payroll/closing', 'NL-be', [], NONE)?.notice).toBe('payroll-intro');
  });

  it('says nothing on a screen that has no recording', () => {
    expect(chapterFor('/app/payroll/locking', 'fr', ['payroll-intro'], NONE)).toBeUndefined();
  });

  it('respects what was dismissed for good, and what was merely closed', () => {
    const seen = ['payroll-intro', 'payroll-closing'];

    expect(chapterFor('/app/payroll/closing', 'fr', seen, NONE)).toBeUndefined();
    expect(chapterFor('/app/payroll/closing', 'fr', ['payroll-intro'], new Set(['payroll-closing']))).toBeUndefined();
  });
});

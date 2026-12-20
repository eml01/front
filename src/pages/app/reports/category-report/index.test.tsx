import { cleanup, render, within } from '@testing-library/react';
import i18next from 'i18next';
import React from 'react';
import { initReactI18next } from 'react-i18next';
import fr from '../../../../../public/locales/fr/translation.json';
import CategoryReport from './index';
import { useCategoryReport } from './hooks/use-category-report';

i18next.use(initReactI18next).init({ lng: 'fr', resources: { fr: { translation: fr } } });

jest.mock('@/layouts/TableView', () => ({ __esModule: true, default: ({ children }: any) => <div>{children}</div> }));
jest.mock('@/pages/app/context', () => ({
  __esModule: true,
  default: require('react').createContext({ state: { activeDepartmentId: '8190' } }),
}));
jest.mock('./components/Header', () => () => null);
jest.mock('./components/CollaboratorActions', () => ({ displayName }: any) => <span>{displayName}</span>);
jest.mock('./components/RecalculationBanner', () => () => null);
jest.mock('./api', () => ({ exportCategoryReport: jest.fn() }));
jest.mock('./hooks/use-category-report', () => ({ useCategoryReport: jest.fn() }));
jest.mock('./hooks/use-category-report-recalculation', () => ({ useCategoryReportRecalculation: () => ({}) }));

const totals = { headcount: 2, workedDays: 1, absenceDays: 1, totalMinutes: 780, contractedMinutes: 780, deltaMinutes: 0 };
const row = { contractDaysWeek: 5, contractHoursWeek: 38, workingTimeRegime: null, withoutWork: false, deltaMinutes: 0 };

afterEach(cleanup);

test('uses each employee calculation basis and displays an absence-only clocked employee', () => {
  (useCategoryReport as jest.Mock).mockReturnValue({
    isLoading: false,
    report: {
      totals, withoutWorkCount: 0,
      groups: [{ id: '1', name: 'Equipe', totals, rows: [
        { ...row, recordId: '1', displayName: 'Kevin', calculationSource: 'CLOCKED', workedDays: 0, absenceDays: 1, totalMinutes: 300, contractedMinutes: 300 },
        { ...row, recordId: '2', displayName: 'Sandra', calculationSource: 'PLANNED', workedDays: 1, absenceDays: 0, totalMinutes: 480, contractedMinutes: 480 },
      ] }],
    },
  });
  const view = render(<CategoryReport />);
  expect(useCategoryReport).toHaveBeenCalledWith('8190', expect.objectContaining({ source: 'PROFILE' }));
  const kevin = within(view.getByText('Kevin').closest('tr')!);
  const sandra = within(view.getByText('Sandra').closest('tr')!);
  expect(kevin.getByText(fr.GLOBAL.CLOCKING_HOURS)).toBeTruthy();
  expect(sandra.getByText(fr.GLOBAL.PLANNED_HOURS)).toBeTruthy();
  expect(kevin.getAllByText('05:00')).toHaveLength(2);
  expect(sandra.getAllByText('08:00')).toHaveLength(2);
  expect(kevin.queryByText(fr.REPORTS.CATEGORY_REPORT.NO_PRESTATION)).toBeNull();
});

import { IBalanceDay } from './balance-sheet-day.model';
import { IBalanceSheet } from './balance-sheet.model';

export interface IBalanceSheetData {
  days: {
    [key: string]: IBalanceDay[];
  };
  months: IBalanceSheet[];
  norm?: string;
}

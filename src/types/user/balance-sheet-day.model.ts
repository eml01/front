export interface IBalanceDay {
  date: string;
  type: 'SHIFT' | 'DAYOFF';
  planned: number;
  clocking: number;
  counter: number;
}

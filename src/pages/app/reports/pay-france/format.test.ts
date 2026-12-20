import { compareNumbers, payrollNumber } from './format';

test('reports payroll counters with two decimals, in French', () => {
    expect(payrollNumber(7.5)).toBe('7,5');
    expect(payrollNumber(0.333333333)).toBe('0,33');
    expect(payrollNumber(null)).toBe('—');
    expect(payrollNumber(undefined, 'aucun')).toBe('aucun');
});

test('there is one zero on a payroll counter', () => {
    // A subtraction landing on zero hands back -0, which printed as "-0" in a confirmation and
    // read like a figure somebody had gone into the red on.
    expect(payrollNumber(-0)).toBe('0');
    expect(payrollNumber(-(0))).toBe('0');
    expect(payrollNumber(0)).toBe('0');
});

test('counters with nothing in them sort before the rest', () => {
    expect([3, null, 1].sort(compareNumbers)).toEqual([null, 1, 3]);
    expect(compareNumbers(null, null)).toBe(0);
});

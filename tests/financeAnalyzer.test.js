import { summarizeTransactions, analyzeFinance } from '../server/services/financeAnalyzer.js';

describe('Finance Analyzer Service', () => {
  test('summarizeTransactions computes income, expense, savings, budgetRemaining, and breakdown', () => {
    const transactions = [
      { type: 'income', amount: 50000, baseAmount: 50000, category: 'Salary', transactionDate: '2026-12-01' },
      { type: 'expense', amount: 8000, baseAmount: 8000, category: 'Food', transactionDate: '2026-12-02' },
      { type: 'expense', amount: 12000, baseAmount: 12000, category: 'Rent', transactionDate: '2026-12-03' },
    ];
    const budget = {
      monthlyBudget: 30000,
      categoryBudgets: [{ category: 'Food', limit: 10000 }],
    };

    const summary = summarizeTransactions(transactions, budget);
    expect(summary.totalIncome).toBe(50000);
    expect(summary.totalExpense).toBe(20000);
    expect(summary.savings).toBe(30000);
    expect(summary.monthlyBudget).toBe(30000);
    expect(summary.budgetRemaining).toBe(10000);
    expect(summary.categoryBreakdown[0]).toEqual({ category: 'Rent', amount: 12000 });
    expect(summary.monthlyTrend).toHaveLength(1);
  });

  test('analyzeFinance generates helpful insights for empty and populated transactions', () => {
    const emptyResult = analyzeFinance({ transactions: [], budget: null, baseCurrency: 'INR' });
    expect(emptyResult.insights.length).toBeGreaterThan(0);
    expect(emptyResult.predictedExpense).toBe(0);

    const populated = analyzeFinance({
      transactions: [
        { type: 'income', amount: 40000, baseAmount: 40000, category: 'Salary', transactionDate: '2026-12-01' },
        { type: 'expense', amount: 25000, baseAmount: 25000, category: 'Food', transactionDate: '2026-12-05' },
      ],
      budget: { monthlyBudget: 20000, categoryBudgets: [{ category: 'Food', limit: 15000 }] },
      baseCurrency: 'INR',
    });
    expect(populated.insights.some((i) => i.title.includes('Budget Alert'))).toBe(true);
    expect(populated.insights.some((i) => i.title.includes('Category Over Limit'))).toBe(true);
    expect(populated.predictedExpense).toBe(25000);

    const nearLimit = analyzeFinance({
      transactions: [
        { type: 'income', amount: 145000, baseAmount: 145000, category: 'Salary', transactionDate: '2026-12-01' },
        { type: 'expense', amount: 44850, baseAmount: 44850, category: 'Food', transactionDate: '2026-12-05' },
      ],
      budget: { monthlyBudget: 45000, categoryBudgets: [] },
      baseCurrency: 'INR',
    });
    expect(nearLimit.insights.some((i) => i.title.includes('Budget Alert'))).toBe(false);
    expect(nearLimit.insights.some((i) => i.description.includes('99%'))).toBe(true);
  });
});

import { useEffect, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts'
import { getDashboardSummary } from '../services/dashboardService'
import { createTransaction } from '../services/transactionService'
import { setBudget } from '../services/budgetService'
import { createGoal } from '../services/goalService'
import { createSubscription } from '../services/subscriptionService'
import { formatCurrency, formatDate, getCurrencySymbol } from '../utils/format'
import { useSelector, useDispatch } from 'react-redux'
import { paySubscription } from '../redux/slices/subscriptionSlice'
import toast from 'react-hot-toast'

const COLORS = ['#2563eb', '#059669', '#f59e0b', '#dc2626', '#7c3aed', '#0891b2']

function Dashboard() {
  const dispatch = useDispatch()
  const { user } = useSelector((state) => state.auth)
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [seedingDemo, setSeedingDemo] = useState(false)
  const [error, setError] = useState('')

  const fetchSummary = async () => {
    setLoading(true)
    setError('')
    try {
      const response = await getDashboardSummary()
      const data = response?.data?.data
      if (!data || typeof data !== 'object') {
        throw new Error('Invalid dashboard response from server')
      }
      setSummary(data)
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to load dashboard data'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSummary()
  }, [])

  const handlePaySubscription = async (id) => {
    try {
      await dispatch(paySubscription(id)).unwrap()
      toast.success('Subscription Paid Successfully!')
      await fetchSummary()
    } catch (err) {
      toast.error(err || 'Failed to pay subscription')
    }
  }

  const handleLoadDemoData = async () => {
    setSeedingDemo(true)
    try {
      const currency = user?.baseCurrency || 'INR'
      const today = new Date().toISOString().slice(0, 10)
      const lastMonth = new Date(new Date().setMonth(new Date().getMonth() - 1)).toISOString().slice(0, 10)
      const nextWeek = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10)
      const nextYear = new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().slice(0, 10)

      await setBudget({
        monthlyBudget: 40000,
        categoryBudgets: [
          { category: 'Food', limit: 8000 },
          { category: 'Rent', limit: 15000 },
          { category: 'Transport', limit: 4000 },
          { category: 'Entertainment', limit: 3000 },
        ],
      })

      await Promise.all([
        createTransaction({ type: 'income', title: 'Monthly Salary', amount: 75000, currency, category: 'Salary', paymentMethod: 'bank_transfer', transactionDate: today }),
        createTransaction({ type: 'income', title: 'Previous Salary', amount: 70000, currency, category: 'Salary', paymentMethod: 'bank_transfer', transactionDate: lastMonth }),
        createTransaction({ type: 'expense', title: 'Apartment Rent', amount: 15000, currency, category: 'Rent', paymentMethod: 'bank_transfer', transactionDate: today }),
        createTransaction({ type: 'expense', title: 'Groceries & Dining', amount: 5200, currency, category: 'Food', paymentMethod: 'upi', transactionDate: today }),
        createTransaction({ type: 'expense', title: 'Metro & Fuel', amount: 2400, currency, category: 'Transport', paymentMethod: 'upi', transactionDate: today }),
        createTransaction({ type: 'expense', title: 'Last Month Expenses', amount: 22000, currency, category: 'Food', paymentMethod: 'card', transactionDate: lastMonth }),
        createGoal({ title: 'Emergency Fund', targetAmount: 100000, deadline: nextYear, color: '#4f46e5', icon: '🎯' }),
        createSubscription({ title: 'Netflix Premium', amount: 649, currency, category: 'Entertainment', frequency: 'monthly', nextDueDate: nextWeek }),
      ])

      toast.success('Sample demo data loaded!')
      await fetchSummary()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load demo data')
    } finally {
      setSeedingDemo(false)
    }
  }

  if (loading) return <div className="text-center py-20 text-xl font-medium text-gray-500">Loading dashboard...</div>
  if (error || !summary) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 text-red-700 rounded-2xl max-w-2xl mx-auto mt-10 text-center space-y-4">
        <p className="font-bold text-lg">Failed to load dashboard data</p>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          onClick={fetchSummary}
          className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition"
        >
          Retry
        </button>
      </div>
    )
  }

  const trend = summary.monthlyTrend || []
  const categories = summary.categoryBreakdown || []
  const totalExpenseVal = categories.reduce((sum, c) => sum + c.amount, 0)
  const formattedCategories = categories.map(c => ({
    ...c,
    categoryName: c.category || c._id || 'Other',
    percentageVal: c.percentage || (totalExpenseVal ? (c.amount / totalExpenseVal) * 100 : 0)
  }))
  const incomeExpense = trend.map(t => ({
    month: t.month,
    Income: t.income,
    Expense: t.expense
  }))

  const isDashboardEmpty =
    (summary.totalIncome || 0) === 0 &&
    (summary.totalExpense || 0) === 0 &&
    (summary.monthlyBudget || 0) === 0 &&
    (!summary.recentTransactions || summary.recentTransactions.length === 0)

  return (
    <div className="space-y-8 max-w-7xl mx-auto p-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 mt-1">Your financial overview</p>
        </div>
        {isDashboardEmpty && (
          <button
            type="button"
            onClick={handleLoadDemoData}
            disabled={seedingDemo}
            className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl shadow-sm transition disabled:opacity-50 w-max"
          >
            {seedingDemo ? 'Loading Demo Data...' : '✨ Load Sample Demo Data'}
          </button>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col justify-between">
          <p className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Total Income</p>
          <p className="text-3xl font-bold text-green-600 mt-2">{formatCurrency(summary.totalIncome, user?.baseCurrency)}</p>
        </div>
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col justify-between">
          <p className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Total Expense</p>
          <p className="text-3xl font-bold text-red-600 mt-2">{formatCurrency(summary.totalExpense, user?.baseCurrency)}</p>
        </div>
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col justify-between">
          <p className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Remaining Budget</p>
          <p className="text-3xl font-bold text-indigo-600 mt-2">{formatCurrency(summary.budgetRemaining, user?.baseCurrency)}</p>
        </div>
        <div className="bg-indigo-50 dark:bg-indigo-950 rounded-2xl shadow-sm border border-indigo-100 dark:border-indigo-900 p-6 flex flex-col justify-between">
          <p className="text-sm font-semibold text-indigo-800 dark:text-indigo-300 uppercase tracking-wider">Net Savings</p>
          <p className="text-3xl font-bold text-indigo-900 dark:text-indigo-200 mt-2">{formatCurrency(summary.savings, user?.baseCurrency)}</p>
        </div>
      </div>

      {/* Upcoming Bills Reminder */}
      {summary.upcomingBills && summary.upcomingBills.length > 0 && (
        <section className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-3 mb-3">
            <span className="text-2xl">⚠️</span>
            <h2 className="text-lg font-bold text-amber-900">Upcoming Bills Reminder</h2>
          </div>
          <div className="space-y-3">
            {summary.upcomingBills.map(bill => {
              const dueDate = new Date(bill.nextDueDate);
              const tomorrow = new Date();
              tomorrow.setDate(tomorrow.getDate() + 1);
              const dueTomorrow = dueDate.getDate() === tomorrow.getDate() && dueDate.getMonth() === tomorrow.getMonth();
              
              return (
                <div key={bill._id} className="bg-white/60 rounded-xl p-3 flex justify-between items-center border border-amber-100">
                  <div>
                    <p className="font-bold text-amber-900">{bill.title} {dueTomorrow && <span className="bg-red-100 text-red-600 text-xs px-2 py-0.5 rounded-full ml-2">Due Tomorrow!</span>}</p>
                    <p className="text-xs text-amber-700">Due on: {formatDate(bill.nextDueDate)}</p>
                  </div>
                  <div className="text-right flex flex-col items-end gap-2">
                    <p className="font-bold text-gray-900">{formatCurrency(bill.baseAmount, user?.baseCurrency)}</p>
                    <button 
                      onClick={() => handlePaySubscription(bill._id)}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-1.5 px-3 rounded-lg shadow-sm transition"
                    >
                      Pay Now
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
          <div className="mt-4 pt-4 border-t border-amber-200/50 flex justify-between items-center">
            <span className="text-sm font-semibold text-amber-800">Projected Savings After Deductions:</span>
            <span className="text-lg font-black text-amber-900">{formatCurrency(summary.projectedBalance, user?.baseCurrency)}</span>
          </div>
        </section>
      )}

      {/* Monthly Budget Progress Bar */}
      {summary.monthlyBudget > 0 && (() => {
        const spent = summary.totalExpense || 0
        const budget = summary.monthlyBudget || 0
        const exceeded = spent > budget
        const percentage = exceeded
          ? 100
          : Math.min(99, Math.floor((spent / budget) * 100))
        const remaining = Math.max(0, budget - spent)

        let barGradient = 'linear-gradient(90deg, #4ade80, #22c55e)'
        let statusColor = 'text-green-600'
        let statusBg = 'bg-green-50'
        let statusBorder = 'border-green-200'
        let statusEmoji = '✅'
        let statusText = 'On Track'
        let glowColor = 'shadow-green-100'

        if (exceeded) {
          barGradient = 'linear-gradient(90deg, #f87171, #dc2626)'
          statusColor = 'text-red-600'
          statusBg = 'bg-red-50'
          statusBorder = 'border-red-200'
          statusEmoji = '🔴'
          statusText = 'Budget Exceeded!'
          glowColor = 'shadow-red-100'
        } else if (percentage >= 80) {
          barGradient = 'linear-gradient(90deg, #fbbf24, #f59e0b)'
          statusColor = 'text-amber-600'
          statusBg = 'bg-amber-50'
          statusBorder = 'border-amber-200'
          statusEmoji = '⚠️'
          statusText = 'Warning - Almost Full'
          glowColor = 'shadow-amber-100'
        } else if (percentage >= 50) {
          barGradient = 'linear-gradient(90deg, #60a5fa, #3b82f6)'
          statusColor = 'text-blue-600'
          statusBg = 'bg-blue-50'
          statusBorder = 'border-blue-200'
          statusEmoji = '📊'
          statusText = 'Moderate'
          glowColor = 'shadow-blue-100'
        }

        return (
          <section className={`rounded-2xl border ${statusBorder} bg-white p-6 shadow-lg ${glowColor}`}>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-5">
              <div>
                <h2 className="text-lg font-bold text-gray-800">Monthly Budget Overview</h2>
                <p className="text-sm text-gray-500 mt-0.5">How much of your budget is used this month</p>
              </div>
              <span className={`inline-flex items-center gap-1.5 text-sm font-bold px-4 py-1.5 rounded-full border ${statusBg} ${statusColor} ${statusBorder}`}>
                {statusEmoji} {statusText}
              </span>
            </div>

            {/* Bar */}
            <div className="relative h-6 bg-gray-100 rounded-full overflow-hidden shadow-inner">
              <div
                className="h-full rounded-full transition-all duration-700 ease-out"
                style={{ width: `${percentage}%`, background: barGradient }}
              />
              {/* Percentage Label inside bar */}
              {percentage > 10 && (
                <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white drop-shadow">
                  {percentage}% used
                </span>
              )}
            </div>

            {/* Stats below bar */}
            <div className="flex flex-col sm:flex-row justify-between mt-4 gap-3">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-red-400 inline-block"></span>
                <span className="text-sm text-gray-600">Spent: <span className="font-bold text-gray-800">{formatCurrency(spent, user?.baseCurrency)}</span></span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-green-400 inline-block"></span>
                <span className="text-sm text-gray-600">Remaining: <span className="font-bold text-gray-800">{formatCurrency(remaining, user?.baseCurrency)}</span></span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-indigo-400 inline-block"></span>
                <span className="text-sm text-gray-600">Total Budget: <span className="font-bold text-gray-800">{formatCurrency(budget, user?.baseCurrency)}</span></span>
              </div>
            </div>
          </section>
        )
      })()}

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm xl:col-span-2 min-w-0">
          <h2 className="text-lg font-bold text-gray-800 border-b pb-4 mb-4">Monthly Spending Trend</h2>
          <div className="h-80 w-full">
            {trend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <LineChart data={trend} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: '#888'}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#888'}} tickFormatter={(value) => `${getCurrencySymbol(user?.baseCurrency)}${value}`} />
                  <Tooltip cursor={{fill: '#f5f5f5'}} contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}/>
                  <Line type="monotone" dataKey="expense" stroke="#ef4444" strokeWidth={3} dot={{r: 4, fill: '#ef4444'}} activeDot={{r: 6}} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-400">Add transactions to see your spending trend</div>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm min-w-0">
          <h2 className="text-lg font-bold text-gray-800 border-b pb-4 mb-4">Category Distribution</h2>
          <div className="h-80 w-full">
            {formattedCategories.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <PieChart>
                  <Pie
                    data={formattedCategories}
                    cx="50%"
                    cy="50%"
                    innerRadius={80}
                    outerRadius={110}
                    paddingAngle={5}
                    dataKey="amount"
                    nameKey="categoryName"
                  >
                    {formattedCategories.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-400">No expense data yet</div>
            )}
          </div>
          <div className="flex flex-wrap gap-2 mt-4 justify-center">
            {formattedCategories.map((c, i) => (
              <div key={i} className="flex items-center text-xs text-gray-600">
                <span className="w-3 h-3 rounded-full mr-1" style={{backgroundColor: COLORS[i % COLORS.length]}}></span>
                {c.categoryName} ({Math.round(c.percentageVal)}%)
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm xl:col-span-2 min-w-0">
          <h2 className="text-lg font-bold text-gray-800 border-b pb-4 mb-4">Income vs Expense</h2>
          <div className="h-80 w-full">
            {incomeExpense.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart data={incomeExpense} margin={{ top: 5, right: 20, bottom: 5, left: 0 }} barGap={8}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: '#888'}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#888'}} tickFormatter={(value) => `${getCurrencySymbol(user?.baseCurrency)}${value}`} />
                  <Tooltip cursor={{fill: '#f5f5f5'}} contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}/>
                  <Bar dataKey="Income" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={50} />
                  <Bar dataKey="Expense" fill="#ef4444" radius={[4, 4, 0, 0]} maxBarSize={50} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-400">No monthly data yet</div>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-gray-800 border-b pb-4 mb-4">Recent Transactions</h2>
          <div className="mt-2 space-y-4 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
            {summary.recentTransactions?.length > 0 ? (
              summary.recentTransactions.map((t) => (
                <div key={t._id} className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-xl transition">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${t.type === 'income' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                      {t.type === 'income' ? '↓' : '↑'}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-800 truncate max-w-[150px]">{t.title}</p>
                      <p className="text-xs text-gray-500">{t.category} • {formatDate(t.transactionDate)}</p>
                    </div>
                  </div>
                  <div className={`font-bold ${t.type === 'income' ? 'text-green-600' : 'text-gray-800'}`}>
                    {t.type === 'income' ? '+' : '-'}{formatCurrency(t.baseAmount || t.amount, user?.baseCurrency)}
                  </div>
                </div>
              ))
            ) : (
              <p className="text-gray-500 text-sm text-center py-10">No recent transactions.</p>
            )}
          </div>
        </section>
      </div>

      {/* Category Budgets Visualizer Section */}
      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm w-full">
        <h2 className="text-lg font-bold text-gray-800 border-b pb-4 mb-6 flex justify-between items-center">
          <span>Category Budget Limits</span>
          <span className="text-xs bg-indigo-50 text-indigo-600 font-semibold px-2.5 py-1 rounded-full uppercase tracking-wider">Live Track</span>
        </h2>
        
        {summary.categoryBudgets && summary.categoryBudgets.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {summary.categoryBudgets.map((cat, idx) => {
              const spentObj = summary.categoryBreakdown?.find(c => (c.category || c._id)?.toLowerCase() === cat.category?.toLowerCase())
              const spent = spentObj ? spentObj.amount : 0
              const percentage = cat.limit ? Math.min(100, Math.round((spent / cat.limit) * 100)) : 0
              
              // Dynamic status colors based on percentage
              let barColor = 'bg-indigo-600'
              let textColor = 'text-indigo-600'
              let bgTagColor = 'bg-indigo-50'
              let statusText = 'Safe'
              
              if (percentage >= 100) {
                barColor = 'bg-red-500'
                textColor = 'text-red-600'
                bgTagColor = 'bg-red-50'
                statusText = 'Exceeded!'
              } else if (percentage >= 80) {
                barColor = 'bg-amber-500'
                textColor = 'text-amber-600'
                bgTagColor = 'bg-amber-50'
                statusText = 'Warning!'
              }
              
              return (
                <div key={idx} className="bg-gray-50 rounded-xl p-5 border border-gray-100 flex flex-col justify-between">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-bold text-gray-800 text-base">{cat.category}</h3>
                      <p className="text-xs text-gray-400 mt-0.5">Budget Target: {formatCurrency(cat.limit, user?.baseCurrency)}</p>
                    </div>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${bgTagColor} ${textColor}`}>
                      {statusText}
                    </span>
                  </div>
                  
                  <div className="space-y-2 mt-2">
                    <div className="flex justify-between text-xs font-semibold text-gray-500">
                      <span>Spent: {formatCurrency(spent, user?.baseCurrency)}</span>
                      <span>{percentage}%</span>
                    </div>
                    <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-500 ${barColor}`} 
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="text-center py-10 border border-dashed border-gray-200 rounded-xl bg-gray-50">
            <svg className="w-12 h-12 mx-auto text-gray-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
            </svg>
            <p className="text-sm font-medium text-gray-500">No Category Budgets set yet.</p>
            <p className="text-xs text-gray-400 mt-1">Go to the <strong>Budget</strong> tab in the sidebar to set custom category limits!</p>
          </div>
        )}
      </section>
    </div>
  )
}

export default Dashboard
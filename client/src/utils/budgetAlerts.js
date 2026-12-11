// Budget limit alert computation.
//
// Compares this calendar month's expense spending against the user's
// monthly budget limits (overall + per-category) and returns an alert
// for every limit that is close (>= 80%) or exceeded (>= 100%).

export const EXPENSE_CATEGORIES = ["food", "movie", "bills", "medical", "fee", "tax"];

export const BUDGET_SCOPES = ["overall", ...EXPENSE_CATEGORIES];

const round2 = (value) => Math.round(value * 100) / 100;

const monthKey = (date) => `${date.getFullYear()}-${date.getMonth()}`;

export const computeAlerts = (transactions = [], budgets = [], now = new Date()) => {
  const currentMonth = monthKey(now);
  const byCategory = {};
  let totalSpent = 0;

  transactions.forEach((transaction) => {
    if (transaction.type !== "expense") return;
    const date = new Date(transaction.date);
    if (Number.isNaN(date.getTime()) || monthKey(date) !== currentMonth) return;
    const amount = Number(transaction.amount) || 0;
    totalSpent += amount;
    byCategory[transaction.category] =
      (byCategory[transaction.category] || 0) + amount;
  });

  const alerts = [];
  budgets.forEach((budget) => {
    const limit = Number(budget.amount);
    if (!limit || limit <= 0) return;
    const spent =
      budget.category === "overall"
        ? totalSpent
        : byCategory[budget.category] || 0;
    const percent = round2((spent / limit) * 100);
    if (percent < 80) return;
    alerts.push({
      scope: budget.category,
      spent: round2(spent),
      limit,
      percent,
      level: percent >= 100 ? "exceeded" : "warning",
    });
  });

  return alerts;
};

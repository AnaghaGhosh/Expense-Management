const budgetModel = require("../models/budgetModel");

// Expense categories that can have a budget (mirrors the client category list);
// "overall" is the sentinel for the single all-expenses monthly limit.
const EXPENSE_CATEGORIES = ["food", "movie", "bills", "medical", "fee", "tax"];
const ALLOWED_CATEGORIES = ["overall", ...EXPENSE_CATEGORIES];

const getBudgets = async (req, res) => {
  try {
    const budgets = await budgetModel.find({ userid: req.userId });
    res.status(200).json({ success: true, budgets });
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, error: error.message });
  }
};

const setBudget = async (req, res) => {
  try {
    const { category, amount } = req.body;
    const numericAmount = Number(amount);
    if (!ALLOWED_CATEGORIES.includes(category)) {
      return res.status(400).json({
        success: false,
        message: `Invalid category. Must be one of: ${ALLOWED_CATEGORIES.join(", ")}`,
      });
    }
    if (amount === undefined || amount === null || amount === "" || Number.isNaN(numericAmount) || numericAmount < 0) {
      return res.status(400).json({
        success: false,
        message: "amount must be a non-negative number",
      });
    }
    const budget = await budgetModel.findOneAndUpdate(
      { userid: req.userId, category },
      { userid: req.userId, category, amount: numericAmount },
      { upsert: true, new: true, runValidators: true }
    );
    res.status(200).json({ success: true, message: "Budget saved", budget });
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, error: error.message });
  }
};

const deleteBudget = async (req, res) => {
  try {
    const { category } = req.body;
    const deleted = await budgetModel.findOneAndDelete({
      userid: req.userId,
      category,
    });
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Budget not found" });
    }
    res.status(200).json({ success: true, message: "Budget deleted", deleted });
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, error: error.message });
  }
};

module.exports = {
  getBudgets,
  setBudget,
  deleteBudget,
};

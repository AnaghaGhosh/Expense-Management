const mongoose = require("mongoose");

const budgetSchema = new mongoose.Schema(
  {
    userid: {
      type: String,
      required: true,
    },
    // Expense category name, or "overall" for the single all-expenses limit
    category: {
      type: String,
      required: true,
    },
    amount: {
      type: Number,
      required: [true, "budget amount is required"],
      min: [0, "budget amount cannot be negative"],
    },
  },
  { timestamps: true }
);

// One limit per user per category (including the overall limit)
budgetSchema.index({ userid: 1, category: 1 }, { unique: true });

const budgetModel = mongoose.model("budgets", budgetSchema);
module.exports = budgetModel;

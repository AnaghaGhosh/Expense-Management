const express = require("express");
const {
  getBudgets,
  setBudget,
  deleteBudget,
} = require("../controllers/budgetCtrl");
const { authenticateUser } = require("../middleware/auth");

//router object
const router = express.Router();

//routes (all protected - require x-user-id header)
//get budgets
router.post("/get-budgets", authenticateUser, getBudgets);
//set (create/update) a budget limit
router.post("/set-budget", authenticateUser, setBudget);
//delete a budget limit
router.post("/delete-budget", authenticateUser, deleteBudget);

module.exports = router;

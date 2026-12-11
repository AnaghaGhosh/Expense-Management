const express = require("express");
const {
  addTransection,
  getAllTransection,
  editTransection,
  deleteTransection,
} = require("../controllers/transectionCtrl");
const { authenticateUser } = require("../middleware/auth");

//router object
const router = express.Router();

//routes
//add transection POST MEthod (protected - requires x-user-id header)
router.post("/add-transection", authenticateUser, addTransection);
//Edit transection POST MEthod (protected - requires x-user-id header)
router.post("/edit-transection", authenticateUser, editTransection);
//Delete transection POST MEthod (protected - requires x-user-id header)
router.post("/delete-transection", authenticateUser, deleteTransection);

//get transections (protected - requires x-user-id header)
router.post("/get-transection", authenticateUser, getAllTransection);

module.exports = router;

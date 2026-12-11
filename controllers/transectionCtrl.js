const transectionModel = require("../models/transectionModel");
const moment = require("moment");
const getAllTransection = async (req, res) => {
  try {
    const { frequency, selectedDate, type } = req.body;
    const transections = await transectionModel.find({
      ...(frequency !== "custom"
        ? {
            date: {
              $gt: moment().subtract(Number(frequency), "d").toDate(),
            },
          }
        : {
            date: {
              $gte: selectedDate[0],
              $lte: selectedDate[1],
            },
          }),
      userid: req.userId,
      ...(type !== "all" && { type }),
    });
    res.status(200).json(transections);
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, error: error.message });
  }
};

const deleteTransection = async (req, res) => {
  try {
    const deleted = await transectionModel.findOneAndDelete({ _id: req.body.transacationId, userid: req.userId });
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Transaction not found" });
    }
    res.status(200).json({ success: true, message: "Transaction Deleted!", deleted });
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, error: error.message });
  }
};
const editTransection = async (req, res) => {
  try {
    const { transacationId, payload } = req.body;
    // Remove userId from payload if present to prevent overwriting userid
    const { userId, ...updateData } = payload;
    const updated = await transectionModel.findOneAndUpdate(
      { _id: transacationId, userid: req.userId },
      updateData,
      { new: true, runValidators: true }
    );
    if (!updated) {
      return res.status(404).json({ success: false, message: "Transaction not found" });
    }
    res.status(200).json({ success: true, message: "Edit Successfully", updated });
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, error: error.message });
  }
};

const addTransection = async (req, res) => {
  try {
    const newTransection = new transectionModel({ ...req.body, userid: req.userId });
    await newTransection.save();
    res.status(201).json({ success: true, message: "Transaction Created", transaction: newTransection });
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, error: error.message });
  }
};

module.exports = {
  getAllTransection,
  addTransection,
  editTransection,
  deleteTransection,
};

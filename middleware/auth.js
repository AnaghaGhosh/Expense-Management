// Simple auth middleware for transaction routes.
// The client sends the logged-in user's id in the "x-user-id" header.
const authenticateUser = (req, res, next) => {
  const userId = req.headers["x-user-id"];
  if (!userId) {
    return res.status(401).json({ success: false, message: "Not authenticated" });
  }
  req.userId = userId;
  next();
};

module.exports = { authenticateUser };

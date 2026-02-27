exports.staffOnly = (req, res, next) => {
  if (req.user.role !== "staff" && req.user.role !== "admin") {
    return res.status(403).json({
      message: "Staff access only",
    });
  }
  next();
};
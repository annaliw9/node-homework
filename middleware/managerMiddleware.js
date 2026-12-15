function managerMiddleware(req, res, next) {
  if (!req.user || !req.user.roles) {
    return res.status(401).json({
      message: "Unauthorized",
    });
  }

  const roles = req.user.roles.split(",");

  if (!roles.includes("manager")) {
    return res.status(401).json({
      message: "Unauthorized",
    });
  }

  next();
}

module.exports = managerMiddleware;

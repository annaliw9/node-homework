const express = require("express");
const analyticsController = require("../controllers/analyticsController");
const jwtMiddleware = require("../middleware/jwtMiddleware");
const managerMiddleware = require("../middleware/managerMiddleware");

const router = express.Router();

router.use(jwtMiddleware);
router.use(managerMiddleware);

router.get("/users/:id", analyticsController.getUserAnalytics);
router.get("/users", analyticsController.getUsersWithStats);
router.get("/tasks/search", analyticsController.searchTasks);

module.exports = router;

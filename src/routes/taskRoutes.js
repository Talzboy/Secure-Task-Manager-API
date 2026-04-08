const express = require('express');
const taskController = require('../controllers/taskController');
const verifyToken = require('../middleware/verifyToken');

const router = express.Router();

// All task routes require a valid JWT
router.use(verifyToken);

router.post('/', taskController.createTask);
router.get('/', taskController.getTasks);
router.delete('/:id', taskController.deleteTask);

module.exports = router;

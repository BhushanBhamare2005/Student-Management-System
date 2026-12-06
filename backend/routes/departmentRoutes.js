const express = require('express');
const controller = require('../controllers/departmentController');

const router = express.Router();
router.route('/').get(controller.listDepartments).post(controller.createDepartment);

module.exports = router;
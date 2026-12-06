const express = require('express');
const controller = require('../controllers/studentController');
const { validateUuid } = require('../middleware/validationMiddleware');

const router = express.Router();

router.get('/stats', controller.getStats);
router.get('/search', controller.listStudents);
router.route('/').get(controller.listStudents).post(controller.createStudent);
router.get('/:id/photo', validateUuid, controller.getStudentPhoto);
router.route('/:id').all(validateUuid).get(controller.getStudent).put(controller.updateStudent).delete(controller.deleteStudent);

module.exports = router;
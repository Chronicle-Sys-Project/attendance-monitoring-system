import express from 'express';
import { protect, adminOnly } from '../middleware/auth_middleware.js';
import {getStudents, announcements, getStudentAvailability, getStudentsFilter} from '../controllers/admin_controllers.js';

const router = express.Router();

router.get('/students', protect, adminOnly, getStudents);
router.get('/', getStudentsFilter);
router.get('/', getStudentAvailability);
router.post('/announcements', protect, adminOnly, announcements);
router.patch('/', status); // real-time update

export default router;  
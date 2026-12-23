import express from 'express';
import { protect } from '../middleware/auth_middleware.js';
import { dashboard, postSchedule, recommendation} from '../controllers/student_controllers.js';

const router = express.Router();

router.get('/dashboard', protect, dashboard);
router.get('/recommendation', recommendation)
router.post('/postSchedule', postSchedule);



export default router;
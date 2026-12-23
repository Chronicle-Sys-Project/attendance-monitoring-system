import express from 'express';
import { getTestData, createTestData, updateTestData, deleteTestData} from '../controllers/1_test_controllers.js';

const router = express.Router();


router.get('/', getTestData);
router.post('/', createTestData);
router.put('/:id', updateTestData);
router.delete('/:id', deleteTestData);


export default router;
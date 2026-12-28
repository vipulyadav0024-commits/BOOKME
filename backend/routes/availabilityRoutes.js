import express from 'express';
import auth from '../middleware/auth.js';
import { getAvailability, saveAvailability } from '../controllers/availabilityController.js';

const router = express.Router();

router.get('/', auth, getAvailability);
router.put('/', auth, saveAvailability);

export default router;

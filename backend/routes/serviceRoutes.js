import express from 'express';
import auth from '../middleware/auth.js';
import { createService, deleteService, listServices, updateService } from '../controllers/serviceController.js';

const router = express.Router();

router.get('/', auth, listServices);
router.post('/', auth, createService);
router.put('/:id', auth, updateService);
router.delete('/:id', auth, deleteService);

export default router;

import express from 'express';
import {
  getPreviousRecords,
  createPreviousRecord,
  updatePreviousRecord,
  deletePreviousRecord,
} from '../controllers/previousRecordController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.get('/', protect, getPreviousRecords);
router.post('/', protect, createPreviousRecord);
router.put('/:id', protect, updatePreviousRecord);
router.delete('/:id', protect, deletePreviousRecord);

export default router;

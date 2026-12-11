import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  uploadMemory,
  listReports,
  createReport,
  getReport,
  previewReport,
  downloadReport,
  submitReport,
  reviewReport,
  resubmitReport,
  reportHistory
} from '../controllers/reportController.js';

const router = Router();
router.use(requireAuth);
router.get('/', listReports);
router.post('/', uploadMemory.single('file'), createReport);
router.get('/:id', getReport);
router.get('/:id/preview', previewReport);
router.get('/:id/download', downloadReport);
router.post('/:id/submit', submitReport);
router.post('/:id/review', reviewReport);
router.post('/:id/resubmit', uploadMemory.single('file'), resubmitReport);
router.get('/:id/history', reportHistory);

export default router;

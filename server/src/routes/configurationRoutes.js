import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  templateUpload,
  listCategories, upsertCategory,
  listAssignments, createAssignment,
  listTemplates, uploadTemplate
} from '../controllers/configurationController.js';

const router = Router();
router.use(requireAuth);
router.get('/report-categories', listCategories);
router.post('/report-categories', upsertCategory);
router.patch('/report-categories/:id', upsertCategory);
router.get('/assignments', listAssignments);
router.post('/assignments', createAssignment);
router.get('/templates', listTemplates);
router.post('/templates', templateUpload.single('file'), uploadTemplate);

export default router;

import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  listDesignations, createDesignation, updateDesignation,
  listDepartments, createDepartment, updateDepartment,
  listUsers, updateReportingManagers, getHierarchy
} from '../controllers/authorityController.js';

const router = Router();
router.use(requireAuth);
router.get('/designations', listDesignations);
router.post('/designations', createDesignation);
router.patch('/designations/:id', updateDesignation);
router.get('/departments', listDepartments);
router.post('/departments', createDepartment);
router.patch('/departments/:id', updateDepartment);
router.get('/users', listUsers);
router.patch('/users/:id/reporting-managers', updateReportingManagers);
router.get('/hierarchy', getHierarchy);

export default router;

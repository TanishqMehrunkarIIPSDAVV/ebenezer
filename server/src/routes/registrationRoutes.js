import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { listRegistrations, approveRegistration, rejectRegistration } from '../controllers/registrationController.js';

const router = Router();
router.use(requireAuth);
router.get('/', listRegistrations);
router.patch('/:id/approve', approveRegistration);
router.patch('/:id/reject', rejectRegistration);

export default router;

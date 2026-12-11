import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { dashboardSummary, dashboardAnalytics, auditLogs } from '../controllers/dashboardController.js';
import {
  listNotifications, markNotificationRead, markAllRead,
  listHolidays, createHoliday, getSettings, updateSettings
} from '../controllers/notificationController.js';

const router = Router();
router.use(requireAuth);
router.get('/dashboard/summary', dashboardSummary);
router.get('/dashboard/analytics', dashboardAnalytics);
router.get('/audit-logs', auditLogs);
router.get('/notifications', listNotifications);
router.patch('/notifications/:id/read', markNotificationRead);
router.patch('/notifications/read-all', markAllRead);
router.get('/holidays', listHolidays);
router.post('/holidays', createHoliday);
router.get('/settings', getSettings);
router.patch('/settings', updateSettings);

export default router;

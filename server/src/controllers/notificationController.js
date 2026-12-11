import { Notification } from '../models/Notification.js';
import { Holiday } from '../models/Holiday.js';
import { Setting } from '../models/Setting.js';
import { AppError } from '../utils/errors.js';

export async function listNotifications(req, res, next) {
  try {
    const items = await Notification.find({ recipientId: req.user.id }).sort({ createdAt: -1 }).limit(100);
    const unreadCount = await Notification.countDocuments({ recipientId: req.user.id, isRead: false });
    res.json({ success: true, message: 'Notifications', data: { items, unreadCount } });
  } catch (error) { next(error); }
}

export async function markNotificationRead(req, res, next) {
  try {
    const item = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipientId: req.user.id },
      { isRead: true },
      { new: true }
    );
    if (!item) throw new AppError('Notification not found', 404, 'NOT_FOUND');
    res.json({ success: true, message: 'Notification marked read', data: item });
  } catch (error) { next(error); }
}

export async function markAllRead(req, res, next) {
  try {
    await Notification.updateMany({ recipientId: req.user.id, isRead: false }, { isRead: true });
    res.json({ success: true, message: 'All notifications marked read', data: {} });
  } catch (error) { next(error); }
}

export async function listHolidays(req, res, next) {
  try {
    const items = await Holiday.find().sort({ date: 1 });
    res.json({ success: true, message: 'Holidays', data: items });
  } catch (error) { next(error); }
}

export async function createHoliday(req, res, next) {
  try {
    if (!['DIRECTOR', 'PRINCIPAL'].includes(req.user.designationId?.code)) {
      throw new AppError('Top-level authority required', 403, 'FORBIDDEN');
    }
    const item = await Holiday.create(req.body);
    res.status(201).json({ success: true, message: 'Holiday created', data: item });
  } catch (error) { next(error); }
}

export async function getSettings(req, res, next) {
  try {
    const item = await Setting.findOne() || new Setting();
    res.json({ success: true, message: 'Settings', data: item });
  } catch (error) { next(error); }
}

export async function updateSettings(req, res, next) {
  try {
    if (!['DIRECTOR', 'PRINCIPAL'].includes(req.user.designationId?.code)) {
      throw new AppError('Top-level authority required', 403, 'FORBIDDEN');
    }
    let item = await Setting.findOne();
    item = item
      ? await Setting.findByIdAndUpdate(item.id, req.body, { new: true, runValidators: true })
      : await Setting.create(req.body);
    res.json({ success: true, message: 'Settings updated', data: item });
  } catch (error) { next(error); }
}

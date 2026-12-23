import Notification, { NOTIFICATION_TYPES } from '../models/Notification.js';
import User from '../models/User.js';
import { broadcastToUser } from './sseManager.js';

const NOTIFICATION_LIMIT = 30;
const TYPE_TO_PREFERENCE = {
  comment: 'reply',
  like: 'like',
  banned: 'reportResult',
  unbanned: 'reportResult',
};

async function shouldCreateNotification(recipient, type) {
  const preferenceKey = TYPE_TO_PREFERENCE[type];
  if (!preferenceKey) return true;

  const user = await User.findById(recipient)
    .select(`notificationPreferences.${preferenceKey}`)
    .lean();

  if (!user) return false;

  return user.notificationPreferences?.[preferenceKey] !== false;
}

function emitNotificationUpdated(recipient, notification) {
  try {
    broadcastToUser(recipient, 'notification-updated', {
      notificationId: notification?._id?.toString?.() || null,
      type: notification?.type || null,
      createdAt: notification?.createdAt || new Date().toISOString(),
    });
  } catch (error) {
    console.error('SSE broadcast failed after notification update:', error);
  }
}

// ─── Notification Creation ───

export async function createNotification(data) {
  const { recipient, type, title, content, relatedId, relatedType, relatedData } = data;

  if (!(await shouldCreateNotification(recipient, type))) {
    return null;
  }

  const notification = await Notification.create({
    recipient,
    type,
    title,
    content: content || '',
    relatedId: relatedId || null,
    relatedType: relatedType || null,
    relatedData: relatedData || null,
    read: false,
  });

  // Async cleanup: keep only latest 30 notifications
  cleanupOldNotifications(recipient).catch(() => {});
  emitNotificationUpdated(recipient, notification);

  return notification;
}

// ─── Notification Queries ───

function currentNotificationsFor(userId) {
  return { recipient: userId, type: { $in: NOTIFICATION_TYPES } };
}

export async function getNotifications(userId) {
  return Notification.find(currentNotificationsFor(userId))
    .sort({ createdAt: -1 })
    .limit(NOTIFICATION_LIMIT)
    .lean();
}

export async function getUnreadCount(userId) {
  return Notification.countDocuments({ ...currentNotificationsFor(userId), read: false });
}

// ─── Mark as Read ───

export async function markAsRead(notificationId, userId) {
  const notification = await Notification.findOneAndUpdate(
    { ...currentNotificationsFor(userId), _id: notificationId },
    { read: true },
    { new: true }
  );
  return notification;
}

export async function markAllAsRead(userId) {
  const result = await Notification.updateMany(
    { ...currentNotificationsFor(userId), read: false },
    { read: true }
  );
  return result.modifiedCount;
}

// ─── Cleanup ───

async function cleanupOldNotifications(userId) {
  const filter = currentNotificationsFor(userId);
  const count = await Notification.countDocuments(filter);
  if (count > NOTIFICATION_LIMIT) {
    const toDelete = count - NOTIFICATION_LIMIT;
    const oldNotifications = await Notification.find(filter)
      .sort({ createdAt: 1 })
      .limit(toDelete)
      .select('_id');

    const ids = oldNotifications.map((n) => n._id);
    await Notification.deleteMany({ _id: { $in: ids } });
  }
}

// ─── Trigger Helpers ───

export async function notifyComment(postAuthorId, commenterName, postTitle, postId) {
  return createNotification({
    recipient: postAuthorId,
    type: 'comment',
    title: '收到新评论',
    content: `${commenterName} 评论了你的帖子《${postTitle}》`,
    relatedId: postId,
    relatedType: 'post',
    relatedData: { postTitle },
  });
}

export async function notifyLike(postAuthorId, postTitle, postId) {
  return createNotification({
    recipient: postAuthorId,
    type: 'like',
    title: '收到新点赞',
    content: `有人赞了你的帖子《${postTitle}》`,
    relatedId: postId,
    relatedType: 'post',
    relatedData: { postTitle },
  });
}

export async function notifyBanned(userId, reason) {
  return createNotification({
    recipient: userId,
    type: 'banned',
    title: '账号被封禁',
    content: reason || '你的账号已被封禁，请联系管理员了解详情',
  });
}

export async function notifyUnbanned(userId) {
  return createNotification({
    recipient: userId,
    type: 'unbanned',
    title: '账号已解封',
    content: '你的账号已解封，欢迎回来',
  });
}

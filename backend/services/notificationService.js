const Notification = require('../models/Notification');
const User = require('../models/User');

const createNotification = async ({
  recipientId,
  recipientRole,
  title,
  message,
  type = 'system',
  relatedId = null,
  link = '',
}) => {
  try {
    if (!recipientId || !recipientRole) return null;
    return await Notification.create({
      recipientId,
      recipientRole,
      title,
      message,
      type,
      relatedId,
      link,
    });
  } catch (err) {
    console.error('Notification creation error:', err.message);
    return null;
  }
};

const notifyAdmins = async ({ title, message, type = 'system', relatedId = null, link = '' }) => {
  try {
    const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
    if (!admins.length) return [];
    const docs = admins.map((admin) => ({
      recipientId: admin._id,
      recipientRole: 'admin',
      title,
      message,
      type,
      relatedId,
      link,
    }));
    return await Notification.insertMany(docs);
  } catch (err) {
    console.error('Notify admins error:', err.message);
    return [];
  }
};

module.exports = {
  createNotification,
  notifyAdmins,
};

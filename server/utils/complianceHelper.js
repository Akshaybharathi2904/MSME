const UserCompliance = require('../models/UserCompliance');

async function autoMarkOverdue(userId) {
  try {
    await UserCompliance.updateMany(
      {
        user: userId,
        status: { $in: ['pending', 'in_progress'] },
        dueDate: { $lt: new Date() },
      },
      { $set: { status: 'overdue' } }
    );
  } catch (error) {
    console.error(`Error in autoMarkOverdue helper: ${error.message}`);
  }
}

module.exports = { autoMarkOverdue };

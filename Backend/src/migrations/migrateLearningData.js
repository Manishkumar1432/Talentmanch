const User = require('../models/User');
const LearningData = require('../models/LearningData');

const legacyFields = ['subject', 'topics', 'availability', 'minAmount', 'maxAmount', 'address'];
const legacyQuery = {
  $or: legacyFields.map((field) => ({ [field]: { $exists: true } })),
};

async function migrateLearningData() {
  const legacyUsers = await User.collection.find(legacyQuery, {
    projection: { _id: 1, ...Object.fromEntries(legacyFields.map((field) => [field, 1])) },
  }).toArray();

  if (!legacyUsers.length) return;

  await LearningData.collection.bulkWrite(legacyUsers.map((user) => {
    const learningFields = Object.fromEntries(
      legacyFields
        .filter((field) => field !== 'address' && Object.prototype.hasOwnProperty.call(user, field))
        .map((field) => [field, user[field]]),
    );
    const update = { $setOnInsert: { userId: user._id, ...learningFields } };
    if (user.address && typeof user.address === 'object' && !Array.isArray(user.address)) {
      update.$set = { address: user.address };
    }
    return {
      updateOne: {
        filter: { userId: user._id },
        update,
        upsert: true,
      },
    };
  }), { ordered: true });

  await User.collection.updateMany(legacyQuery, {
    $unset: Object.fromEntries(legacyFields.map((field) => [field, ''])),
  });
  console.log(`Migrated legacy learning profiles: ${legacyUsers.length}`);
}

module.exports = migrateLearningData;

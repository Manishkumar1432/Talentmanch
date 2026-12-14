require('./src/config/env');

const mongoose = require('mongoose');
const app = require('./src/app');
const LearningData = require('./src/models/LearningData');
const migrateLearningData = require('./src/migrations/migrateLearningData');

const port = Number(process.env.PORT || 5000);

async function start() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log(`MongoDB connected: ${mongoose.connection.name}`);
  await LearningData.init();
  await migrateLearningData();
  app.listen(port, '0.0.0.0', () => {
    console.log(`GuruSaathi API listening on port ${port}`);
  });
}

start().catch((error) => {
  console.error('Unable to start GuruSaathi API:', error.message);
  process.exit(1);
});
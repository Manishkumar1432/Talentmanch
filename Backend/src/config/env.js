const path = require('node:path');
const fs = require('node:fs');
const { randomBytes } = require('node:crypto');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env'), override: false });

if (!process.env.MONGO_URI) {
  throw new Error('MONGO_URI is required. Configure it in the workspace or Backend .env file.');
}

const hasValidJwtSecret = process.env.JWT_SECRET
  && process.env.JWT_SECRET.length >= 32
  && process.env.JWT_SECRET !== 'your_super_secret_key';
const isHostedEnvironment = process.env.NODE_ENV === 'production'
  || process.env.RENDER === 'true'
  || Boolean(process.env.RENDER_SERVICE_ID);

if (!hasValidJwtSecret) {
  if (isHostedEnvironment) {
    throw new Error('JWT_SECRET must be a stable, unique random secret of at least 32 characters in hosted environments.');
  }

  const secretPath = path.resolve(__dirname, '../../.jwt-secret');
  try {
    const savedSecret = fs.readFileSync(secretPath, 'utf8').trim();
    if (savedSecret.length >= 32) process.env.JWT_SECRET = savedSecret;
  } catch {}

  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32 || process.env.JWT_SECRET === 'your_super_secret_key') {
    const generatedSecret = randomBytes(48).toString('base64url');
    try {
      fs.writeFileSync(secretPath, `${generatedSecret}\n`, { flag: 'wx', mode: 0o600 });
      process.env.JWT_SECRET = generatedSecret;
      console.warn('JWT_SECRET is unset or weak; created a private persistent development secret.');
    } catch (error) {
      if (error.code === 'EEXIST') {
        const savedSecret = fs.readFileSync(secretPath, 'utf8').trim();
        if (savedSecret.length >= 32) process.env.JWT_SECRET = savedSecret;
        else throw new Error('The local development JWT secret file is invalid. Remove Backend/.jwt-secret and restart.');
      } else {
        throw new Error(`Unable to persist a development JWT secret: ${error.message}`);
      }
    }
  }
}
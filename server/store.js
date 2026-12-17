const crypto = require('crypto');
const fs = require('fs').promises;
const path = require('path');

const dataDirectory = process.env.THANEFIX_DATA_DIR || path.join(__dirname, 'data');
const dataFile = path.join(dataDirectory, 'store.json');
const secretFile = path.join(dataDirectory, 'jwt-secret');
let pendingWrite = Promise.resolve();
let generatedSecret;

const emptyStore = () => ({ users: [], issues: [] });

async function loadStore() {
  try {
    const data = JSON.parse(await fs.readFile(dataFile, 'utf8'));
    if (!Array.isArray(data.users) || !Array.isArray(data.issues)) {
      throw new Error('Local data store has an invalid format.');
    }
    return data;
  } catch (error) {
    if (error.code === 'ENOENT') return emptyStore();
    throw error;
  }
}

async function readStore() {
  await pendingWrite;
  return loadStore();
}

async function updateStore(update) {
  const operation = pendingWrite.then(async () => {
    const data = await loadStore();
    const result = await update(data);
    await fs.mkdir(dataDirectory, { recursive: true });
    const temporaryFile = dataFile + '.tmp';
    await fs.writeFile(temporaryFile, JSON.stringify(data, null, 2), 'utf8');
    await fs.rename(temporaryFile, dataFile);
    return result;
  });
  pendingWrite = operation.then(() => undefined, () => undefined);
  return operation;
}

async function getJwtSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (!generatedSecret) {
    generatedSecret = (async () => {
      await fs.mkdir(dataDirectory, { recursive: true });
      try {
        return await fs.readFile(secretFile, 'utf8');
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }

      const secret = crypto.randomBytes(48).toString('hex');
      try {
        await fs.writeFile(secretFile, secret, { encoding: 'utf8', flag: 'wx', mode: 0o600 });
        return secret;
      } catch (error) {
        if (error.code !== 'EEXIST') throw error;
        return fs.readFile(secretFile, 'utf8');
      }
    })();
  }
  return generatedSecret;
}

module.exports = { getJwtSecret, readStore, updateStore };

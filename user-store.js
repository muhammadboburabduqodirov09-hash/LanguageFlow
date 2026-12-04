const fs = require("node:fs/promises");
const path = require("node:path");

const filePath = process.env.MINI_APP_STORE_PATH ||
  path.join(__dirname, "data", "miniapp-users.json");

let state;
let loading;
let writeQueue = Promise.resolve();

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

async function load() {
  if (!loading) {
    loading = (async () => {
      await fs.mkdir(path.dirname(filePath), { recursive: true });
      try {
        const content = await fs.readFile(filePath, "utf8");
        state = JSON.parse(content);
      } catch (error) {
        if (error.code !== "ENOENT") {
          throw error;
        }
        state = { users: {} };
      }

      if (!state || typeof state.users !== "object" || Array.isArray(state.users)) {
        throw new Error("Mini App user store has an invalid format.");
      }
    })();
  }
  await loading;
}

async function getUser(userId, createDefault) {
  await load();
  await writeQueue;
  const key = String(userId);
  return clone(state.users[key] || createDefault());
}

async function updateUser(userId, createDefault, update) {
  await load();
  const key = String(userId);
  const operation = writeQueue.then(async () => {
    const current = clone(state.users[key] || createDefault());
    const updated = await update(current);
    const nextState = {
      ...state,
      users: { ...state.users, [key]: updated }
    };
    const tempPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    try {
      await fs.writeFile(tempPath, JSON.stringify(nextState), "utf8");
      await fs.rename(tempPath, filePath);
    } catch (error) {
      await fs.rm(tempPath, { force: true });
      throw error;
    }
    state = nextState;
    return clone(updated);
  });
  writeQueue = operation.then(() => undefined, () => undefined);
  return operation;
}

module.exports = { getUser, updateUser };

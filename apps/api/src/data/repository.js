const { env } = require("../config/env");
const mock = require("./mockStore");
const postgres = require("./postgres");

const repository = env.storageMode === "postgres" ? postgres : mock;

async function initializeRepository() {
  if (env.storageMode === "postgres") {
    await postgres.runMigrations();
  }
}

module.exports = {
  repository,
  initializeRepository
};

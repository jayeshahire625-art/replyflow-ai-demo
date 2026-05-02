const { app } = require("./app");
const { env } = require("./config/env");
const { initializeRepository } = require("./data/repository");

async function start() {
  try {
    await initializeRepository();
    app.listen(env.port, () => {
      console.log(`ReplyFlow API listening on port ${env.port}`);
    });
  } catch (error) {
    console.error("Failed to start API", error);
    process.exit(1);
  }
}

start();

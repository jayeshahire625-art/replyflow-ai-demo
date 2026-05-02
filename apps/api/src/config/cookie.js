const { env } = require("./env");

const cookieName = "replyflow_token";

function getCookieOptions() {
  return {
    httpOnly: true,
    sameSite: env.nodeEnv === "production" ? "none" : "lax",
    secure: env.cookieSecure,
    maxAge: 1000 * 60 * 60 * 24 * 7,
    path: "/"
  };
}

module.exports = {
  cookieName,
  getCookieOptions
};

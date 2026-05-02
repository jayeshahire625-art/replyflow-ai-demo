const { cookieName } = require("../config/cookie");
const { verifySession } = require("../lib/jwt");

function requireAuth(request, response, next) {
  try {
    const token = request.cookies[cookieName];
    if (!token) {
      return response.status(401).json({ error: "Please sign in to continue." });
    }
    request.user = verifySession(token);
    return next();
  } catch (error) {
    return response.status(401).json({ error: "Your session has expired. Please sign in again." });
  }
}

module.exports = { requireAuth };

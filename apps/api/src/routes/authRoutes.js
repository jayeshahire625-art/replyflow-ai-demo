const express = require("express");
const { repository } = require("../data/repository");
const { cookieName, getCookieOptions } = require("../config/cookie");
const { signSession } = require("../lib/jwt");
const { AppError } = require("../lib/appError");

const router = express.Router();

router.post("/signup", async (request, response, next) => {
  try {
    const { name, email, password } = request.body;
    if (!name || !email || !password) {
      throw new AppError("Name, email, and password are required.", 400);
    }
    if (password.length < 8) {
      throw new AppError("Password must be at least 8 characters long.", 400);
    }

    const user = await repository.createUser({ name, email, password });
    const token = signSession(user);
    response.cookie(cookieName, token, getCookieOptions());
    response.status(201).json({ user });
  } catch (error) {
    next(error);
  }
});

router.post("/login", async (request, response, next) => {
  try {
    const { email, password } = request.body;
    if (!email || !password) {
      throw new AppError("Email and password are required.", 400);
    }

    const user = await repository.getUserByEmail(email);
    if (!user) {
      throw new AppError("Invalid email or password.", 401);
    }

    const validPassword = await repository.verifyPassword(user, password);
    if (!validPassword) {
      throw new AppError("Invalid email or password.", 401);
    }

    const publicUser = await repository.getUserById(user.id);
    const token = signSession(publicUser);
    response.cookie(cookieName, token, getCookieOptions());
    response.status(200).json({ user: publicUser });
  } catch (error) {
    next(error);
  }
});

router.post("/logout", async (request, response) => {
  response.clearCookie(cookieName, {
    ...getCookieOptions(),
    maxAge: undefined
  });
  response.status(200).json({ success: true });
});

module.exports = { authRoutes: router };

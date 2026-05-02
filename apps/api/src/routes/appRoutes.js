const express = require("express");
const { requireAuth } = require("../middleware/auth");
const { repository } = require("../data/repository");
const {
  previewReply,
  sendGeneratedReply,
  sendFollowUp,
  ingestIncomingMessage
} = require("../services/conversationService");

const router = express.Router();

router.use(requireAuth);

router.get("/bootstrap", async (request, response, next) => {
  try {
    const data = await repository.getBootstrapData(request.user.sub);
    response.status(200).json(data);
  } catch (error) {
    next(error);
  }
});

router.post("/reply-preview", async (request, response, next) => {
  try {
    const result = await previewReply(request.user.sub, request.body.conversationId, request.body.tone);
    response.status(200).json(result);
  } catch (error) {
    next(error);
  }
});

router.post("/send-reply", async (request, response, next) => {
  try {
    const result = await sendGeneratedReply(request.user.sub, request.body.conversationId, request.body.tone);
    response.status(200).json(result);
  } catch (error) {
    next(error);
  }
});

router.post("/send-follow-up", async (request, response, next) => {
  try {
    const result = await sendFollowUp(request.user.sub, request.body.conversationId);
    response.status(200).json(result);
  } catch (error) {
    next(error);
  }
});

router.post("/demo-message", async (request, response, next) => {
  try {
    const result = await ingestIncomingMessage(request.user.sub, request.body.conversationId, request.body.text);
    response.status(200).json(result);
  } catch (error) {
    next(error);
  }
});

router.post("/settings", async (request, response, next) => {
  try {
    const result = await repository.updateSettings(request.user.sub, request.body);
    response.status(200).json(result);
  } catch (error) {
    next(error);
  }
});

module.exports = { appRoutes: router };

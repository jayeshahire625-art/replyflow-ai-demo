const { repository } = require("../data/repository");
const { generateReply, detectTag, summarizeConversation } = require("./aiService");
const { AppError } = require("../lib/appError");

async function previewReply(userId, conversationId, tone) {
  const conversation = await repository.getConversation(userId, conversationId);
  if (!conversation) {
    throw new AppError("Conversation not found.", 404);
  }
  const latestIncoming = [...conversation.messages].reverse().find((message) => message.direction === "incoming");
  return generateReply(latestIncoming?.text || "", tone);
}

async function sendGeneratedReply(userId, conversationId, tone) {
  const preview = await previewReply(userId, conversationId, tone);
  await repository.appendMessage(userId, conversationId, {
    direction: "outgoing",
    text: preview.reply
  });
  const conversation = await repository.updateConversationMeta(userId, conversationId, {
    tag: preview.tag,
    summary: preview.summary,
    unread: false
  });
  return { conversation, generatedReply: preview };
}

async function sendFollowUp(userId, conversationId) {
  const conversation = await repository.getConversation(userId, conversationId);
  if (!conversation) {
    throw new AppError("Conversation not found.", 404);
  }
  await repository.appendMessage(userId, conversationId, {
    direction: "outgoing",
    text: "Just checking in! Let us know if you're still interested."
  });
  return repository.updateConversationMeta(userId, conversationId, {
    tag: conversation.tag,
    summary: conversation.summary,
    unread: false
  });
}

async function ingestIncomingMessage(userId, conversationId, text) {
  const conversation = await repository.getConversation(userId, conversationId);
  if (!conversation) {
    throw new AppError("Conversation not found.", 404);
  }
  await repository.appendMessage(userId, conversationId, {
    direction: "incoming",
    text
  });
  return repository.updateConversationMeta(userId, conversationId, {
    tag: detectTag(text),
    summary: summarizeConversation(text),
    unread: true
  });
}

module.exports = {
  previewReply,
  sendGeneratedReply,
  sendFollowUp,
  ingestIncomingMessage
};

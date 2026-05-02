const bcrypt = require("bcryptjs");
const crypto = require("node:crypto");
const { demoConversations } = require("./seed");
const { detectTag, summarizeConversation } = require("../services/aiService");

const DEMO_EMAIL = "demo@replyflow.ai";
const DEMO_PASSWORD = "Demo@12345";

function createId(prefix) {
  return `${prefix}_${crypto.randomUUID()}`;
}

function minutesAgo(minutes) {
  return new Date(Date.now() - minutes * 60 * 1000).toISOString();
}

function buildSeedConversations() {
  return demoConversations.map((conversation) => {
    const messages = conversation.messages.map((message) => ({
      id: createId("msg"),
      direction: message.direction,
      text: message.text,
      timestamp: minutesAgo(message.timestampOffsetMinutes)
    }));
    const latestIncoming = [...messages].reverse().find((message) => message.direction === "incoming");
    return {
      id: createId("conv"),
      channel: conversation.channel,
      senderName: conversation.senderName,
      senderHandle: conversation.senderHandle,
      tag: detectTag(latestIncoming?.text || ""),
      summary: summarizeConversation(latestIncoming?.text || ""),
      unread: latestIncoming ? latestIncoming.direction === "incoming" : false,
      messages
    };
  });
}

function createDemoUser() {
  const passwordHash = bcrypt.hashSync(DEMO_PASSWORD, 10);
  return {
    id: createId("user"),
    name: "Avery from ReplyFlow",
    email: DEMO_EMAIL,
    passwordHash,
    settings: {
      autoReplyEnabled: true,
      darkMode: false
    },
    conversations: buildSeedConversations()
  };
}

const store = {
  users: [createDemoUser()]
};

function shapeConversation(conversation) {
  const lastMessage = conversation.messages.at(-1);
  return {
    id: conversation.id,
    channel: conversation.channel,
    senderName: conversation.senderName,
    senderHandle: conversation.senderHandle,
    tag: conversation.tag,
    summary: conversation.summary,
    unread: conversation.unread,
    lastMessage: lastMessage?.text || "",
    timestamp: lastMessage?.timestamp || new Date().toISOString(),
    messages: conversation.messages
  };
}

function getAnalytics(conversations) {
  const totalMessages = conversations.reduce((sum, conversation) => sum + conversation.messages.length, 0);
  const leadsGenerated = conversations.filter((conversation) => conversation.tag !== "General Query").length;
  return {
    totalMessages,
    averageResponseTime: "2m 14s",
    leadsGenerated
  };
}

async function createUser({ name, email, password }) {
  const existing = store.users.find((user) => user.email.toLowerCase() === email.toLowerCase());
  if (existing) {
    const error = new Error("An account with this email already exists.");
    error.statusCode = 409;
    throw error;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = {
    id: createId("user"),
    name,
    email,
    passwordHash,
    settings: {
      autoReplyEnabled: true,
      darkMode: false
    },
    conversations: buildSeedConversations()
  };

  store.users.push(user);
  return sanitizeUser(user);
}

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email
  };
}

async function getUserByEmail(email) {
  return store.users.find((user) => user.email.toLowerCase() === email.toLowerCase()) || null;
}

async function getUserById(userId) {
  return store.users.find((user) => user.id === userId) || null;
}

async function verifyPassword(user, password) {
  return bcrypt.compare(password, user.passwordHash);
}

async function getBootstrapData(userId) {
  const user = await getUserById(userId);
  return {
    user: sanitizeUser(user),
    settings: user.settings,
    analytics: getAnalytics(user.conversations),
    inbox: user.conversations.map(shapeConversation),
    contacts: user.conversations.map((conversation) => ({
      id: conversation.id,
      name: conversation.senderName,
      lastMessage: conversation.messages.at(-1)?.text || "",
      tag: conversation.tag,
      channel: conversation.channel
    }))
  };
}

async function updateSettings(userId, nextSettings) {
  const user = await getUserById(userId);
  user.settings = { ...user.settings, ...nextSettings };
  return user.settings;
}

async function getConversation(userId, conversationId) {
  const user = await getUserById(userId);
  return user.conversations.find((conversation) => conversation.id === conversationId) || null;
}

async function appendMessage(userId, conversationId, message) {
  const conversation = await getConversation(userId, conversationId);
  conversation.messages.push({
    id: createId("msg"),
    timestamp: new Date().toISOString(),
    ...message
  });
  return conversation;
}

async function updateConversationMeta(userId, conversationId, patch) {
  const conversation = await getConversation(userId, conversationId);
  Object.assign(conversation, patch);
  return shapeConversation(conversation);
}

module.exports = {
  DEMO_EMAIL,
  DEMO_PASSWORD,
  sanitizeUser,
  createUser,
  getUserByEmail,
  getUserById,
  verifyPassword,
  getBootstrapData,
  updateSettings,
  getConversation,
  appendMessage,
  updateConversationMeta,
  shapeConversation
};

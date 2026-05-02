const { Pool } = require("pg");
const bcrypt = require("bcryptjs");
const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const path = require("node:path");
const { env } = require("../config/env");
const { detectTag, summarizeConversation } = require("../services/aiService");
const { demoConversations } = require("./seed");

const pool = env.databaseUrl
  ? new Pool({
      connectionString: env.databaseUrl,
      ssl: env.nodeEnv === "production" ? { rejectUnauthorized: false } : false
    })
  : null;

function createId() {
  return crypto.randomUUID();
}

async function runMigrations() {
  if (!pool || !env.autoMigrate) {
    return;
  }
  const schemaPath = path.resolve(process.cwd(), "database", "schema.sql");
  const schema = await fs.readFile(schemaPath, "utf8");
  await pool.query(schema);
  await ensureDemoUser();
}

async function ensureDemoUser() {
  const email = "demo@replyflow.ai";
  const existing = await pool.query("select id from users where email = $1", [email]);
  if (existing.rows[0]) {
    return;
  }

  const passwordHash = await bcrypt.hash("Demo@12345", 10);
  const userResult = await pool.query(
    "insert into users (name, email, password_hash) values ($1, $2, $3) returning id, name, email",
    ["Avery from ReplyFlow", email, passwordHash]
  );
  const userId = userResult.rows[0].id;
  await pool.query("insert into user_settings (user_id) values ($1) on conflict (user_id) do nothing", [userId]);
  await seedConversationsForUser(userId);
}

async function seedConversationsForUser(userId) {
  const existing = await pool.query("select id from conversations where user_id = $1 limit 1", [userId]);
  if (existing.rows[0]) {
    return;
  }

  for (const template of demoConversations) {
    const latestIncoming = [...template.messages].reverse().find((message) => message.direction === "incoming");
    const conversationId = createId();
    await pool.query(
      `insert into conversations (id, user_id, channel, sender_name, sender_handle, tag, summary, unread)
       values ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        conversationId,
        userId,
        template.channel,
        template.senderName,
        template.senderHandle,
        detectTag(latestIncoming?.text || ""),
        summarizeConversation(latestIncoming?.text || ""),
        true
      ]
    );

    for (const message of template.messages) {
      await pool.query(
        "insert into messages (id, conversation_id, direction, text, timestamp) values ($1, $2, $3, $4, now() - ($5::text || ' minutes')::interval)",
        [createId(), conversationId, message.direction, message.text, message.timestampOffsetMinutes]
      );
    }
  }
}

function sanitizeUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email
  };
}

async function createUser({ name, email, password }) {
  const passwordHash = await bcrypt.hash(password, 10);
  try {
    const result = await pool.query(
      "insert into users (name, email, password_hash) values ($1, $2, $3) returning id, name, email",
      [name, email, passwordHash]
    );
    await pool.query("insert into user_settings (user_id) values ($1)", [result.rows[0].id]);
    await seedConversationsForUser(result.rows[0].id);
    return sanitizeUser(result.rows[0]);
  } catch (error) {
    if (error.code === "23505") {
      const conflict = new Error("An account with this email already exists.");
      conflict.statusCode = 409;
      throw conflict;
    }
    throw error;
  }
}

async function getUserByEmail(email) {
  const result = await pool.query("select * from users where lower(email) = lower($1)", [email]);
  return result.rows[0] || null;
}

async function getUserById(userId) {
  const result = await pool.query("select id, name, email from users where id = $1", [userId]);
  return result.rows[0] || null;
}

async function verifyPassword(user, password) {
  const result = await pool.query("select password_hash from users where id = $1", [user.id]);
  return bcrypt.compare(password, result.rows[0].password_hash);
}

async function getConversationDetails(userId) {
  const result = await pool.query(
    `select
       c.id,
       c.channel,
       c.sender_name as "senderName",
       c.sender_handle as "senderHandle",
       c.tag,
       c.summary,
       c.unread,
       m.id as message_id,
       m.direction,
       m.text,
       m.timestamp
     from conversations c
     left join messages m on m.conversation_id = c.id
     where c.user_id = $1
     order by c.created_at asc, m.timestamp asc`,
    [userId]
  );

  const byConversation = new Map();
  for (const row of result.rows) {
    if (!byConversation.has(row.id)) {
      byConversation.set(row.id, {
        id: row.id,
        channel: row.channel,
        senderName: row.senderName,
        senderHandle: row.senderHandle,
        tag: row.tag,
        summary: row.summary,
        unread: row.unread,
        messages: []
      });
    }
    if (row.message_id) {
      byConversation.get(row.id).messages.push({
        id: row.message_id,
        direction: row.direction,
        text: row.text,
        timestamp: row.timestamp
      });
    }
  }
  return [...byConversation.values()];
}

function shapeConversation(conversation) {
  const lastMessage = conversation.messages.at(-1);
  return {
    ...conversation,
    lastMessage: lastMessage?.text || "",
    timestamp: lastMessage?.timestamp || new Date().toISOString()
  };
}

async function getBootstrapData(userId) {
  const user = await getUserById(userId);
  const settingsResult = await pool.query(
    "select auto_reply_enabled as \"autoReplyEnabled\", dark_mode as \"darkMode\" from user_settings where user_id = $1",
    [userId]
  );
  const conversations = (await getConversationDetails(userId)).map(shapeConversation);
  return {
    user,
    settings: settingsResult.rows[0] || { autoReplyEnabled: true, darkMode: false },
    analytics: {
      totalMessages: conversations.reduce((sum, conversation) => sum + conversation.messages.length, 0),
      averageResponseTime: "2m 14s",
      leadsGenerated: conversations.filter((conversation) => conversation.tag !== "General Query").length
    },
    inbox: conversations,
    contacts: conversations.map((conversation) => ({
      id: conversation.id,
      name: conversation.senderName,
      lastMessage: conversation.lastMessage,
      tag: conversation.tag,
      channel: conversation.channel
    }))
  };
}

async function updateSettings(userId, nextSettings) {
  const current = await pool.query(
    "select auto_reply_enabled as \"autoReplyEnabled\", dark_mode as \"darkMode\" from user_settings where user_id = $1",
    [userId]
  );
  const merged = {
    autoReplyEnabled: nextSettings.autoReplyEnabled ?? current.rows[0]?.autoReplyEnabled ?? true,
    darkMode: nextSettings.darkMode ?? current.rows[0]?.darkMode ?? false
  };

  await pool.query(
    `insert into user_settings (user_id, auto_reply_enabled, dark_mode)
     values ($1, $2, $3)
     on conflict (user_id)
     do update set auto_reply_enabled = excluded.auto_reply_enabled, dark_mode = excluded.dark_mode, updated_at = now()`,
    [userId, merged.autoReplyEnabled, merged.darkMode]
  );
  return merged;
}

async function getConversation(userId, conversationId) {
  const conversations = await getConversationDetails(userId);
  return conversations.find((conversation) => conversation.id === conversationId) || null;
}

async function appendMessage(userId, conversationId, message) {
  const conversation = await getConversation(userId, conversationId);
  if (!conversation) {
    return null;
  }
  await pool.query(
    "insert into messages (id, conversation_id, direction, text, timestamp) values ($1, $2, $3, $4, now())",
    [createId(), conversationId, message.direction, message.text]
  );
  return getConversation(userId, conversationId);
}

async function updateConversationMeta(userId, conversationId, patch) {
  await pool.query(
    `update conversations
     set tag = $1, summary = $2, unread = $3
     where id = $4 and user_id = $5`,
    [patch.tag, patch.summary, patch.unread, conversationId, userId]
  );
  return getConversation(userId, conversationId).then(shapeConversation);
}

module.exports = {
  pool,
  runMigrations,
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

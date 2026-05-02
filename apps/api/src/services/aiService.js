const baseRules = [
  {
    keyword: "price",
    baseReply: "Our pricing starts from ₹999. Let me know your requirements.",
    tag: "Pricing Inquiry"
  },
  {
    keyword: "available",
    baseReply: "Yes, it's currently available.",
    tag: "Product Inquiry"
  },
  {
    keyword: "location",
    baseReply: "We are based in your city and offer delivery.",
    tag: "Product Inquiry"
  },
  {
    keyword: "details",
    baseReply: "Sure, I’ll share the complete details with you.",
    tag: "Product Inquiry"
  }
];

function getMatchingRules(messageText = "") {
  const lower = messageText.toLowerCase();
  return baseRules.filter((rule) => lower.includes(rule.keyword));
}

function detectTag(messageText = "") {
  const matches = getMatchingRules(messageText);
  if (!matches.length) {
    return "General Query";
  }
  if (matches.some((rule) => rule.tag === "Pricing Inquiry")) {
    return "Pricing Inquiry";
  }
  return "Product Inquiry";
}

function summarizeConversation(messageText = "") {
  const lower = messageText.toLowerCase();
  const parts = [];
  if (lower.includes("price")) parts.push("price");
  if (lower.includes("available")) parts.push("availability");
  if (lower.includes("details")) parts.push("details");
  if (lower.includes("location")) parts.push("location");

  if (!parts.length) {
    return "Customer sent a general inquiry";
  }
  if (parts.length === 1) {
    return `Customer asking about ${parts[0]}`;
  }
  return `Customer asking about ${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;
}

function applyTone(baseReply, tone) {
  switch (tone) {
    case "Friendly":
      return `${baseReply} Happy to help with anything else too.`;
    case "Sales":
      return `${baseReply} If you'd like, I can help you pick the best option for your needs today.`;
    case "Professional":
    default:
      return `${baseReply} Please feel free to share any additional context.`;
  }
}

function generateReply(messageText, tone = "Professional") {
  const matches = getMatchingRules(messageText);
  const baseReply = matches.length
    ? matches.map((match) => match.baseReply).join(" ")
    : "Thanks for reaching out! We'll get back to you shortly.";

  return {
    reply: applyTone(baseReply, tone),
    tag: detectTag(messageText),
    summary: summarizeConversation(messageText)
  };
}

module.exports = {
  detectTag,
  summarizeConversation,
  generateReply
};

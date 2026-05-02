const demoConversations = [
  {
    channel: "WhatsApp",
    senderName: "Priya Sharma",
    senderHandle: "+91 98765 43210",
    messages: [
      {
        direction: "incoming",
        text: "Hi, can you share the price and let me know if this is available this week?",
        timestampOffsetMinutes: 41
      },
      {
        direction: "outgoing",
        text: "Absolutely. I can help with that.",
        timestampOffsetMinutes: 37
      }
    ]
  },
  {
    channel: "Email",
    senderName: "Rohan Mehta",
    senderHandle: "rohan@northstarretail.com",
    messages: [
      {
        direction: "incoming",
        text: "Could you send the details and your location? We may need delivery support.",
        timestampOffsetMinutes: 90
      }
    ]
  },
  {
    channel: "WhatsApp",
    senderName: "Sneha Patel",
    senderHandle: "+91 98111 22334",
    messages: [
      {
        direction: "incoming",
        text: "Hey there, I saw your post. Interested in learning more.",
        timestampOffsetMinutes: 12
      }
    ]
  },
  {
    channel: "Email",
    senderName: "Arjun Verma",
    senderHandle: "arjun@urbanliving.in",
    messages: [
      {
        direction: "incoming",
        text: "What would the price look like for 20 units?",
        timestampOffsetMinutes: 210
      },
      {
        direction: "outgoing",
        text: "Thanks for reaching out! I can share a quick estimate.",
        timestampOffsetMinutes: 204
      }
    ]
  }
];

module.exports = { demoConversations };

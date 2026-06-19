(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.CustomerServiceBot = api.CustomerServiceBot;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const INTENTS = [
    {
      name: "greeting",
      patterns: ["hello", "hi", "hey", "good morning", "good afternoon", "good evening"],
      keywords: ["hello", "hi", "hey", "greetings"],
      responses: [
        "Hello! 👋 How can I help you today?",
        "Hi there! What can I help you with?"
      ],
      suggestions: ["Track my order", "Return an item", "Payment issue"]
    },
    {
      name: "track_order",
      patterns: ["track my order", "where is my order", "order status", "track package", "delivery status"],
      keywords: ["track", "order", "package", "shipment", "status", "where", "delivery"],
      requiredAny: ["order", "package", "shipment", "delivery"],
      response:
        "I can help with that. Please enter your order number (for example, ORD-12345), and I’ll check its status.",
      followUp: "awaiting_order_number",
      suggestions: ["ORD-12345", "Where is my package?", "Main menu"]
    },
    {
      name: "return",
      patterns: ["return an item", "how do i return", "return policy", "send item back", "request a refund"],
      keywords: ["return", "refund", "exchange", "send", "back", "policy"],
      response:
        "Most unused items can be returned within 30 days of delivery. Keep the item in its original packaging and use the return option in your order history. Refunds usually appear within 5–7 business days after inspection.",
      suggestions: ["Start a return", "Refund status", "Talk to an agent"]
    },
    {
      name: "shipping",
      patterns: ["shipping information", "how long is shipping", "delivery time", "shipping cost", "do you ship"],
      keywords: ["shipping", "ship", "delivery", "cost", "fee", "arrive", "long"],
      response:
        "Standard shipping usually takes 3–5 business days. Express shipping takes 1–2 business days. Available options and exact costs appear at checkout.",
      suggestions: ["Track my order", "Express shipping", "Main menu"]
    },
    {
      name: "payment",
      patterns: ["payment issue", "card declined", "payment failed", "charged twice", "payment methods"],
      keywords: ["payment", "card", "charged", "charge", "declined", "failed", "billing", "pay"],
      response:
        "For a failed payment, first confirm your card details and billing address, then try again. If you see a duplicate or unfamiliar charge, please contact an agent so it can be reviewed securely.",
      suggestions: ["Card was declined", "Duplicate charge", "Talk to an agent"]
    },
    {
      name: "cancel_order",
      patterns: ["cancel my order", "order cancellation", "stop my order"],
      keywords: ["cancel", "cancellation", "stop", "order"],
      requiredAny: ["cancel", "cancellation", "stop"],
      response:
        "Orders can be cancelled before they enter packing. Open your order history and choose “Cancel order.” If that option is unavailable, the order is already being prepared and may need to be returned after delivery.",
      suggestions: ["Return an item", "Track my order", "Talk to an agent"]
    },
    {
      name: "product",
      patterns: ["product information", "is this in stock", "product availability", "tell me about product"],
      keywords: ["product", "item", "stock", "available", "availability", "size", "color"],
      response:
        "Product pages show current stock, available sizes or colors, specifications, and customer reviews. Tell me the product name if you need help finding something specific.",
      suggestions: ["Check availability", "Shipping information", "Main menu"]
    },
    {
      name: "hours",
      patterns: ["business hours", "opening hours", "when are you open", "support hours"],
      keywords: ["hours", "open", "opening", "close", "support", "time"],
      response:
        "This virtual assistant is available 24/7. Human support is available Monday–Saturday, 9:00 AM–6:00 PM.",
      suggestions: ["Talk to an agent", "Main menu"]
    },
    {
      name: "agent",
      patterns: ["talk to an agent", "human support", "speak to someone", "customer service representative"],
      keywords: ["agent", "human", "representative", "person", "someone", "support"],
      response:
        "Of course. I’ll mark this conversation for a support agent. Human support is available Monday–Saturday, 9:00 AM–6:00 PM. In a real deployment, this step would open a live-chat ticket.",
      suggestions: ["Business hours", "Main menu"]
    },
    {
      name: "thanks",
      patterns: ["thank you", "thanks", "that helps", "appreciate it"],
      keywords: ["thanks", "thank", "helpful", "appreciate"],
      responses: [
        "You’re welcome! Is there anything else I can help with?",
        "Happy to help! Let me know if you have another question."
      ],
      suggestions: ["Track my order", "Return an item", "No, that's all"]
    },
    {
      name: "goodbye",
      patterns: ["goodbye", "bye", "no thats all", "no that's all", "done"],
      keywords: ["bye", "goodbye", "done"],
      response:
        "Thanks for chatting with us. Have a wonderful day! 👋",
      suggestions: ["Start over"]
    }
  ];

  const ORDER_STATUSES = [
    {
      status: "Confirmed",
      detail: "Your order has been received and is waiting to be packed.",
      eta: "Estimated delivery: 4–5 business days."
    },
    {
      status: "In transit",
      detail: "Your package has left our distribution center and is on its way.",
      eta: "Estimated delivery: 2–3 business days."
    },
    {
      status: "Out for delivery",
      detail: "Your package is with the local courier and should arrive today.",
      eta: "Estimated delivery: Today by 8:00 PM."
    }
  ];

  const DEFAULT_SUGGESTIONS = [
    "Track my order",
    "Return an item",
    "Shipping information",
    "Payment issue"
  ];

  function normalize(text) {
    return String(text || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9\s'-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function tokenize(text) {
    return normalize(text)
      .split(" ")
      .filter((word) => word.length > 1);
  }

  function levenshtein(a, b) {
    const rows = a.length + 1;
    const cols = b.length + 1;
    const matrix = Array.from({ length: rows }, () => Array(cols).fill(0));

    for (let i = 0; i < rows; i += 1) matrix[i][0] = i;
    for (let j = 0; j < cols; j += 1) matrix[0][j] = j;

    for (let i = 1; i < rows; i += 1) {
      for (let j = 1; j < cols; j += 1) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        matrix[i][j] = Math.min(
          matrix[i - 1][j] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j - 1] + cost
        );
      }
    }

    return matrix[a.length][b.length];
  }

  function similarity(a, b) {
    const left = normalize(a);
    const right = normalize(b);
    if (!left || !right) return 0;
    if (left === right) return 1;
    return 1 - levenshtein(left, right) / Math.max(left.length, right.length);
  }

  function deterministicPick(items, seed) {
    if (!items || !items.length) return "";
    const hash = Array.from(seed).reduce((total, char) => total + char.charCodeAt(0), 0);
    return items[hash % items.length];
  }

  class CustomerServiceBot {
    constructor() {
      this.context = null;
    }

    reset() {
      this.context = null;
    }

    welcome() {
      return {
        intent: "welcome",
        text:
          "Hi there! 👋 I’m your virtual support assistant.\n\nHow can I help you today?",
        suggestions: DEFAULT_SUGGESTIONS,
        confidence: 1
      };
    }

    getOrderStatus(orderNumber) {
      const digits = orderNumber.replace(/\D/g, "");
      const index = Number(digits.slice(-1) || 0) % ORDER_STATUSES.length;
      const result = ORDER_STATUSES[index];
      return {
        intent: "order_status_result",
        text:
          `Order ${orderNumber.toUpperCase()}\n\nStatus: ${result.status}\n${result.detail}\n${result.eta}`,
        suggestions: ["Track another order", "Return an item", "Main menu"],
        confidence: 1
      };
    }

    scoreIntent(message, intent) {
      const normalized = normalize(message);
      const words = tokenize(message);
      const wordSet = new Set(words);

      if (intent.requiredAny && !intent.requiredAny.some((word) => wordSet.has(word))) {
        return 0;
      }

      let score = 0;

      for (const pattern of intent.patterns) {
        const normalizedPattern = normalize(pattern);
        if (normalized === normalizedPattern) score = Math.max(score, 1);
        else if (normalized.includes(normalizedPattern)) score = Math.max(score, .86);
        else score = Math.max(score, similarity(normalized, normalizedPattern) * .74);
      }

      const hits = intent.keywords.filter((keyword) => {
        if (wordSet.has(keyword)) return true;
        return words.some((word) => word.length > 3 && similarity(word, keyword) >= .82);
      }).length;

      if (hits) {
        score += Math.min(.48, hits * .16);
      }

      return Math.min(score, 1);
    }

    reply(message) {
      const clean = normalize(message);

      if (!clean) {
        return {
          intent: "empty",
          text: "Please type a question so I can help.",
          suggestions: DEFAULT_SUGGESTIONS,
          confidence: 1
        };
      }

      if (clean === "main menu" || clean === "start over") {
        this.reset();
        return this.welcome();
      }

      const orderMatch = String(message).match(/\b(?:ORD[-\s]?)?\d{4,10}\b/i);
      if (this.context === "awaiting_order_number") {
        if (orderMatch) {
          this.context = null;
          return this.getOrderStatus(orderMatch[0].replace(/\s/g, ""));
        }
        return {
          intent: "invalid_order_number",
          text:
            "I couldn’t recognize that order number. Please use a format like ORD-12345 or enter 4–10 digits.",
          suggestions: ["ORD-12345", "Talk to an agent", "Main menu"],
          confidence: 1
        };
      }

      if (orderMatch && (clean.includes("order") || clean.startsWith("ord"))) {
        return this.getOrderStatus(orderMatch[0].replace(/\s/g, ""));
      }

      const ranked = INTENTS
        .map((intent) => ({ intent, score: this.scoreIntent(message, intent) }))
        .sort((a, b) => b.score - a.score);
      const best = ranked[0];

      if (!best || best.score < .42) {
        return {
          intent: "fallback",
          text:
            "I’m not quite sure I understood that. I can help with orders, returns, shipping, payments, products, or connecting you with an agent.",
          suggestions: DEFAULT_SUGGESTIONS,
          confidence: best ? best.score : 0
        };
      }

      if (best.intent.followUp) {
        this.context = best.intent.followUp;
      }

      const text = best.intent.responses
        ? deterministicPick(best.intent.responses, clean)
        : best.intent.response;

      return {
        intent: best.intent.name,
        text,
        suggestions: best.intent.suggestions || DEFAULT_SUGGESTIONS,
        confidence: Number(best.score.toFixed(2))
      };
    }
  }

  return {
    CustomerServiceBot,
    normalize,
    similarity
  };
});

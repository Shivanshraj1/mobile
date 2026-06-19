"use strict";

const assert = require("node:assert/strict");
const { CustomerServiceBot, normalize, similarity } = require("./chatbot.js");

const tests = [];

function test(name, run) {
  tests.push({ name, run });
}

test("normalizes punctuation and casing", () => {
  assert.equal(normalize("  HELLO, There!  "), "hello there");
});

test("recognizes a greeting", () => {
  const bot = new CustomerServiceBot();
  assert.equal(bot.reply("Hello!").intent, "greeting");
});

test("recognizes an order tracking request", () => {
  const bot = new CustomerServiceBot();
  assert.equal(bot.reply("Where is my order?").intent, "track_order");
});

test("uses context to accept an order number", () => {
  const bot = new CustomerServiceBot();
  bot.reply("Track my package");
  const response = bot.reply("ORD-12345");
  assert.equal(response.intent, "order_status_result");
  assert.match(response.text, /ORD-12345/);
});

test("rejects an invalid order number while awaiting one", () => {
  const bot = new CustomerServiceBot();
  bot.reply("Track my order");
  assert.equal(bot.reply("I do not know it").intent, "invalid_order_number");
});

test("recognizes a misspelled payment query", () => {
  const bot = new CustomerServiceBot();
  assert.equal(bot.reply("My paymant failed").intent, "payment");
});

test("recognizes returns and refunds", () => {
  const bot = new CustomerServiceBot();
  assert.equal(bot.reply("How can I get a refund?").intent, "return");
});

test("falls back for an unrelated message", () => {
  const bot = new CustomerServiceBot();
  assert.equal(bot.reply("Tell me about black holes").intent, "fallback");
});

test("resets to the main menu", () => {
  const bot = new CustomerServiceBot();
  bot.reply("Track my order");
  assert.equal(bot.reply("main menu").intent, "welcome");
});

test("calculates useful fuzzy similarity", () => {
  assert.ok(similarity("payment", "paymant") > 0.8);
});

let failures = 0;
for (const { name, run } of tests) {
  try {
    run();
    console.log(`✓ ${name}`);
  } catch (error) {
    failures += 1;
    console.error(`✗ ${name}`);
    console.error(error.message);
  }
}

console.log(`\n${tests.length - failures}/${tests.length} tests passed.`);
process.exitCode = failures ? 1 : 0;

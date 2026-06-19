# Customer Service Chatbot

A responsive customer-service chatbot built with HTML, CSS, and vanilla JavaScript. It uses simple NLP techniques to understand common customer questions without an API or external backend.

## Features

- Answers questions about order tracking, returns, shipping, payments, products, cancellations, and support hours
- Uses intent patterns, keyword scoring, fuzzy string matching, and conversation context
- Accepts sample order numbers and returns a simulated status
- Offers quick-reply suggestions and a responsive chat interface
- Includes fallback responses and a human-agent handoff simulation
- Works locally with no dependencies

## Run the project

Open `index.html` in a modern browser.

For the most consistent local experience, you can also serve the folder:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Run the tests

Node.js is only needed for tests:

```bash
npm test
```

## How the NLP works

The engine in `chatbot.js`:

1. Normalizes text by converting it to lowercase and removing punctuation.
2. Compares the message with sample phrases for each intent.
3. Scores matching keywords, including close misspellings using Levenshtein similarity.
4. Selects the highest-scoring intent when it exceeds a confidence threshold.
5. Saves short-term context when it needs a follow-up answer, such as an order number.
6. Uses a fallback response when no intent is confident enough.

## Customize it

Edit the `INTENTS` array in `chatbot.js` to add:

- New customer topics
- Example phrases
- Keywords
- Responses
- Suggested quick replies

The order lookup is intentionally simulated for this educational project. A production version would connect to a secure order-management API and a real live-chat system.

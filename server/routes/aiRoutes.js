const express = require('express');
const router = express.Router();
const { createPlan, chat, aiRateLimit } = require('../controllers/aiController');

// AI Trip Planner (public; rate-limited per IP to protect the LLM key).
// Works with no key via the built-in offline planner.
router.use(aiRateLimit);
router.post('/plan', createPlan);
router.post('/chat', chat);

module.exports = router;

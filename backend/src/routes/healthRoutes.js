import { Router } from 'express';
import { getDatabaseStatus } from '../config/db.js';
import { isOpenAIConfigured } from '../config/openai.js';
import ApiResponse from '../utils/ApiResponse.js';

const router = Router();

router.get('/', (_req, res) => {
  res.status(200).json(
    new ApiResponse(200, {
      service: 'SmartStock AI API',
      status: 'operational',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
      database: getDatabaseStatus(),
      openaiConfigured: isOpenAIConfigured(),
    })
  );
});

export default router;


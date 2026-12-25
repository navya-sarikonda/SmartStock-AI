import ChatMessage from '../models/ChatMessage.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { isOpenAIConfigured } from '../config/openai.js';
import { getUserCompanyName } from '../utils/companyScope.js';
import { generateInventoryAssistantReply } from '../services/aiService.js';

const MAX_PROMPT_LENGTH = 1000;
const MAX_STORED_MESSAGES = 100;

export const getChatHistory = asyncHandler(async (req, res) => {
  const companyName = getUserCompanyName(req.user);
  const messages = await ChatMessage.find({
    user: req.user._id,
    companyName,
  })
    .sort({ createdAt: 1 })
    .limit(MAX_STORED_MESSAGES)
    .lean();

  res.status(200).json(
    new ApiResponse(200, {
      messages,
      openaiConfigured: isOpenAIConfigured(),
      companyScope: companyName || 'Default Workspace',
    })
  );
});

export const sendChatMessage = asyncHandler(async (req, res) => {
  const prompt = String(req.body.message || '').trim();
  if (!prompt) {
    throw new ApiError(400, 'Please enter an inventory question.');
  }
  if (prompt.length > MAX_PROMPT_LENGTH) {
    throw new ApiError(400, `Message cannot exceed ${MAX_PROMPT_LENGTH} characters.`);
  }

  const companyName = getUserCompanyName(req.user);
  const recentHistory = await ChatMessage.find({
    user: req.user._id,
    companyName,
  })
    .sort({ createdAt: -1 })
    .limit(8)
    .lean();

  const userMessage = await ChatMessage.create({
    user: req.user._id,
    companyName,
    role: 'user',
    content: prompt,
  });

  const aiReply = await generateInventoryAssistantReply({
    user: req.user,
    prompt,
    history: recentHistory.reverse(),
  });

  const assistantMessage = await ChatMessage.create({
    user: req.user._id,
    companyName,
    role: 'assistant',
    content: aiReply.content,
    metadata: aiReply.metadata,
  });

  // Enforce conversation history cap per user/company
  const totalCount = await ChatMessage.countDocuments({
    user: req.user._id,
    companyName,
  });
  if (totalCount > MAX_STORED_MESSAGES) {
    const oldest = await ChatMessage.find({ user: req.user._id, companyName })
      .sort({ createdAt: 1 })
      .limit(totalCount - MAX_STORED_MESSAGES)
      .select('_id')
      .lean();
    await ChatMessage.deleteMany({ _id: { $in: oldest.map((m) => m._id) } });
  }

  res.status(201).json(
    new ApiResponse(
      201,
      {
        userMessage,
        assistantMessage,
        openaiConfigured: isOpenAIConfigured(),
      },
      'AI response generated'
    )
  );
});

export const clearChatHistory = asyncHandler(async (req, res) => {
  const companyName = getUserCompanyName(req.user);
  await ChatMessage.deleteMany({ user: req.user._id, companyName });
  res.status(200).json(new ApiResponse(200, null, 'Chat history cleared'));
});

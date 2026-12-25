import crypto from 'crypto';
import env from '../config/env.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { generateToken } from '../utils/generateToken.js';
import logger from '../utils/logger.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[\d\s\-()]{7,20}$/;

const hashResetToken = (rawToken) =>
  crypto.createHash('sha256').update(rawToken).digest('hex');

export const register = asyncHandler(async (req, res) => {
  const {
    name,
    companyName = '',
    email,
    phone = '',
    password,
    confirmPassword,
    role,
    department,
  } = req.body;

  const trimmedName = String(name || '').trim();
  const trimmedCompany = String(companyName || '').trim();
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const trimmedPhone = String(phone || '').trim();

  if (trimmedName.length < 2) {
    throw new ApiError(400, 'Full name must be at least 2 characters.');
  }
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    throw new ApiError(400, 'Please provide a valid email address.');
  }
  if (trimmedPhone && !PHONE_REGEX.test(trimmedPhone)) {
    throw new ApiError(400, 'Please provide a valid phone number.');
  }
  if (typeof password !== 'string' || password.length < 8) {
    throw new ApiError(400, 'Password must be at least 8 characters long.');
  }
  if (confirmPassword !== undefined && password !== confirmPassword) {
    throw new ApiError(400, 'Passwords do not match.');
  }

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  // Self-registered accounts default to manager (or operator if explicitly selected)
  const allowedRole = ['manager', 'operator'].includes(role) ? role : 'manager';
  const user = await User.create({
    name: trimmedName,
    companyName: trimmedCompany,
    email: normalizedEmail,
    phone: trimmedPhone,
    password,
    role: allowedRole,
    department: department || 'Warehouse Operations',
  });

  const token = generateToken({ id: user._id, role: user.role }, env.jwtExpiresIn);

  res.status(201).json(
    new ApiResponse(
      201,
      { user: user.toSafeObject(), token },
      'Account created successfully'
    )
  );
});

export const login = asyncHandler(async (req, res) => {
  const { email, password, rememberMe = false } = req.body;
  const normalizedEmail = String(email || '').trim().toLowerCase();

  if (!EMAIL_REGEX.test(normalizedEmail)) {
    throw new ApiError(400, 'Please enter a valid email address.');
  }

  const user = await User.findOne({ email: normalizedEmail }).select('+password');
  if (!user || !user.isActive) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const isPasswordValid = await user.comparePassword(String(password || ''));
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const tokenExpiry = rememberMe ? '30d' : '1d';
  const token = generateToken({ id: user._id, role: user.role }, tokenExpiry);

  res.status(200).json(
    new ApiResponse(
      200,
      { user: user.toSafeObject(), token, rememberMe: Boolean(rememberMe) },
      'Logged in successfully'
    )
  );
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const normalizedEmail = String(req.body.email || '').trim().toLowerCase();
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    throw new ApiError(400, 'Please enter a valid email address.');
  }

  const genericMessage =
    'If an account matches that email, password reset instructions have been prepared.';

  const user = await User.findOne({ email: normalizedEmail });
  if (!user || !user.isActive) {
    return res.status(200).json(new ApiResponse(200, null, genericMessage));
  }

  const rawResetToken = crypto.randomBytes(32).toString('hex');
  user.resetPasswordToken = hashResetToken(rawResetToken);
  user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  logger.info(
    `Password reset requested for ${normalizedEmail}. Token expires in 30 minutes.`
  );

  res.status(200).json(
    new ApiResponse(
      200,
      !env.isProduction ? { devResetToken: rawResetToken } : null,
      genericMessage
    )
  );
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password, confirmPassword } = req.body;
  const rawToken = String(token || '').trim();

  if (!rawToken) {
    throw new ApiError(400, 'Reset token is required.');
  }
  if (typeof password !== 'string' || password.length < 8) {
    throw new ApiError(400, 'New password must be at least 8 characters long.');
  }
  if (confirmPassword !== undefined && password !== confirmPassword) {
    throw new ApiError(400, 'Passwords do not match.');
  }

  const hashedToken = hashResetToken(rawToken);
  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+resetPasswordToken +resetPasswordExpires');

  if (!user) {
    throw new ApiError(400, 'Invalid or expired password reset token.');
  }

  user.password = password;
  user.resetPasswordToken = null;
  user.resetPasswordExpires = null;
  await user.save();

  res
    .status(200)
    .json(new ApiResponse(200, null, 'Password updated successfully. You can now sign in.'));
});

export const getCurrentUser = asyncHandler(async (req, res) => {
  res.status(200).json(new ApiResponse(200, { user: req.user.toSafeObject() }));
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, companyName, phone, department } = req.body;
  if (name !== undefined && String(name).trim().length >= 2) {
    req.user.name = String(name).trim();
  }
  // Security: prevent cross-company tenant switching via profile update
  if (companyName !== undefined && !req.user.companyName) {
    req.user.companyName = String(companyName).trim();
  }
  if (phone !== undefined) req.user.phone = String(phone).trim();
  if (department !== undefined) req.user.department = String(department).trim();
  await req.user.save();

  res
    .status(200)
    .json(new ApiResponse(200, { user: req.user.toSafeObject() }, 'Profile updated'));
});

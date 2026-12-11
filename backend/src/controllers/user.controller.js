const fs = require('fs');
const path = require('path');
const asyncHandler = require('../utils/asyncHandler');
const { ApiError, sendSuccess } = require('../utils/apiResponse');
const User = require('../models/User');
const authService = require('../services/auth.service');
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');

const uploadBufferToStorage = async (file, folder = 'splitwise-plus') => {
  if (isCloudinaryConfigured) {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder, resource_type: 'auto' },
        (error, result) => {
          if (error) return reject(error);
          resolve(result.secure_url);
        }
      );
      stream.end(file.buffer);
    });
  }

  // Local fallback storage when Cloudinary is not configured
  const uploadsDir = path.join(__dirname, '../../uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  const safeExt = path.extname(file.originalname) || '.png';
  const filename = `${Date.now()}-${Math.round(Math.random() * 1e6)}${safeExt}`;
  const filepath = path.join(uploadsDir, filename);
  await fs.promises.writeFile(filepath, file.buffer);
  return `/uploads/${filename}`;
};

const getProfile = asyncHandler(async (req, res) => {
  return sendSuccess(res, 200, 'Profile fetched', { user: req.user.toPublicJSON() });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { name } = req.body;
  const user = await User.findById(req.user._id);
  if (!user) throw new ApiError(404, 'User not found');

  if (name !== undefined) user.name = name;
  await user.save();

  return sendSuccess(res, 200, 'Profile updated', { user: user.toPublicJSON() });
});

const changePassword = asyncHandler(async (req, res) => {
  const result = await authService.changePassword(req.user._id, req.body);
  return sendSuccess(res, 200, result.message);
});

const uploadProfileImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please select an image file to upload');
  }
  const imageUrl = await uploadBufferToStorage(req.file, 'splitwise-plus/profiles');
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { profileImage: imageUrl },
    { new: true }
  );
  return sendSuccess(res, 200, 'Profile image updated', { user: user.toPublicJSON() });
});

module.exports = {
  getProfile,
  updateProfile,
  changePassword,
  uploadProfileImage,
  uploadBufferToStorage,
};

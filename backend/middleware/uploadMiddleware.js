const path = require('path');
const fs = require('fs');
const multer = require('multer');
const AppError = require('../utils/AppError');
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');

const localUploadDir = path.join(__dirname, '..', 'uploads', 'crops');
if (!fs.existsSync(localUploadDir)) {
  fs.mkdirSync(localUploadDir, { recursive: true });
}

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

const fileFilter = (req, file, cb) => {
  if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new AppError(
        'Invalid file type. Only JPEG, JPG, PNG, and WEBP crop images are allowed.',
        400
      ),
      false
    );
  }
};

// Use memory storage so we can safely route to Cloudinary when configured or disk otherwise
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB per image
    files: 5,
  },
  fileFilter,
});

const uploadBufferToCloudinary = (buffer, originalname) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'agrigrade/crops',
        resource_type: 'image',
        public_id: `crop_${Date.now()}_${path.parse(originalname).name.replace(/[^a-zA-Z0-9_-]/g, '')}`,
      },
      (error, result) => {
        if (error) return reject(error);
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          storageType: 'cloudinary',
        });
      }
    );
    stream.end(buffer);
  });
};

const saveCropImages = async (files = []) => {
  if (!files || files.length === 0) return [];

  const uploaded = [];
  for (const file of files) {
    if (isCloudinaryConfigured()) {
      const result = await uploadBufferToCloudinary(file.buffer, file.originalname);
      uploaded.push(result);
    } else {
      const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
      const safeName = `crop_${Date.now()}_${Math.round(Math.random() * 1e6)}${ext}`;
      const filePath = path.join(localUploadDir, safeName);
      await fs.promises.writeFile(filePath, file.buffer);
      uploaded.push({
        url: `/uploads/crops/${safeName}`,
        publicId: safeName,
        storageType: 'local',
      });
    }
  }
  return uploaded;
};

const deleteCropImageFile = async (imageObj) => {
  if (!imageObj) return;
  try {
    if (imageObj.storageType === 'cloudinary' && imageObj.publicId && isCloudinaryConfigured()) {
      await cloudinary.uploader.destroy(imageObj.publicId);
    } else if (imageObj.storageType === 'local' && imageObj.publicId) {
      const targetPath = path.join(localUploadDir, path.basename(imageObj.publicId));
      if (fs.existsSync(targetPath)) {
        await fs.promises.unlink(targetPath);
      }
    }
  } catch (err) {
    console.error('Failed to clean up crop image:', err.message);
  }
};

module.exports = {
  upload,
  saveCropImages,
  deleteCropImageFile,
};

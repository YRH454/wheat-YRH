const path = require('path');
const fs = require('fs');
const config = require('../config');

// 确保上传目录存在
const ensureUploadDirExists = (dirPath) => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
};

// 初始化上传目录
const initUploadDirs = () => {
  // 确保主上传目录存在
  ensureUploadDirExists(config.UPLOAD_DIR);
  
  // 确保各个子目录存在
  ensureUploadDirExists(path.join(config.UPLOAD_DIR, 'pest-detection'));
  ensureUploadDirExists(path.join(config.UPLOAD_DIR, 'fields'));
  ensureUploadDirExists(path.join(config.UPLOAD_DIR, 'sensors'));
  ensureUploadDirExists(path.join(config.UPLOAD_DIR, 'users'));
};

// 获取文件的公共URL
const getPublicUrl = (filename) => {
  // 确保在生成URL时不重复添加pest-detection目录
  // 检查文件名是否已经包含了路径
  if (filename.includes('/')) {
    return `${config.API_URL}/uploads/${filename}`;
  }
  
  // 当只有文件名时，添加pest-detection目录
  return `${config.API_URL}/uploads/pest-detection/${filename}`;
};

// 从URL中获取文件名
const getFilenameFromUrl = (url) => {
  return path.basename(url);
};

// 获取文件的绝对路径
const getAbsolutePath = (filename) => {
  return path.join(config.UPLOAD_DIR, filename);
};

// 删除文件
const deleteFile = (filePath) => {
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
    return true;
  }
  return false;
};

// 从URL删除文件
const deleteFileFromUrl = (url) => {
  const filename = getFilenameFromUrl(url);
  const filePath = getAbsolutePath(filename);
  return deleteFile(filePath);
};

// 导出函数
module.exports = {
  initUploadDirs,
  getPublicUrl,
  getFilenameFromUrl,
  getAbsolutePath,
  deleteFile,
  deleteFileFromUrl
}; 
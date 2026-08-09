/**
 * Upload service configuration using multer to handle file upload limits,
 * directory organization, and uniqueness verification for images.
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import multer from "multer";
import config from "../config/config.js";
import { UPLOAD_ALLOWED_TYPES } from "../constants/index.js";

const getUniqueFilename = (dir, originalName) => {
  const ext = path.extname(originalName);
  const name = path.basename(originalName, ext);

  let filename = `${name}${ext}`;
  let counter = 1;
  while (fs.existsSync(path.join(dir, filename))) {
    filename = `${name}${counter}${ext}`;
    counter++;
  }

  return filename;
};

const uploadDir = path.join(config.uploads.dir, "clothes");
fs.mkdirSync(uploadDir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
      const filename = getUniqueFilename(uploadDir, file.originalname);
      cb(null, filename);
    },
  }),
  limits: { fileSize: config.uploads.maxFileSize * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) =>
    cb(
      UPLOAD_ALLOWED_TYPES[file.mimetype]
        ? null
        : Object.assign(
            new Error("Only JPEG, PNG and SVG images are allowed"),
            { status: 400 },
          ),
      true,
    ),
});

const uploadAny = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
      const filename = getUniqueFilename(uploadDir, file.originalname);
      cb(null, filename);
    },
  }),
  limits: { fileSize: config.uploads.maxFileSize * 1024 * 1024 },
  fileFilter: (req, file, cb) =>
    cb(
      UPLOAD_ALLOWED_TYPES[file.mimetype]
        ? null
        : Object.assign(
            new Error("Only JPEG, PNG and SVG images are allowed"),
            { status: 400 },
          ),
      true,
    ),
}).any();

const receiveImage = (req, res, next) =>
  upload.single("image")(req, res, (error) => {
    if (!error) return next();

    const tooBig = error.code === "LIMIT_FILE_SIZE";
    const limitMb = Math.round(config.uploads.maxFileSize);

    res.status(tooBig ? 413 : (error.status ?? 400)).json({
      message: tooBig ? `Image must be under ${limitMb} MB` : error.message,
    });
  });

const discardOnFailure = (req, res, next) => {
  res.once("finish", () => {
    //listens to finish event and check if the file was uploaded with error
    if (req.file && res.statusCode >= 400) {
      fs.promises.unlink(req.file.path).catch(() => {});
    }
  });
  next();
};

const bulkUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.uploads.maxFileSize * 1024 * 1024 }, // 50MB
}).fields([
  { name: "csv", maxCount: 1 },
  { name: "zip", maxCount: 1 },
]);

const receiveBulkFiles = (req, res, next) =>
  bulkUpload(req, res, (error) => {
    if (!error) return next();
    res.status(400).json({ message: error.message || "File upload error" });
  });

const saveRowImages = (foundImages) =>
  foundImages.map(({ originalName, entry }) => {
    const ext = (path.extname(originalName) || ".jpeg").toLowerCase();
    const uniqueFilename = `${crypto.randomUUID()}${ext}`;
    fs.writeFileSync(path.join(uploadDir, uniqueFilename), entry.getData());
    return { imageUrl: uniqueFilename };
  });

export {
  discardOnFailure,
  receiveImage,
  uploadAny,
  receiveBulkFiles,
  saveRowImages,
};

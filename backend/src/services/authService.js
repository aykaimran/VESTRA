/**
 * Authentication service containing business logic for user signup,
 * login operations, fetching profiles, and updating profile details.
 */

import bcrypt from "bcryptjs";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import axios from "axios";
import { User } from "../models/index.js";
import config from "../config/config.js";
import { throwError } from "./errorService.js";
import { signToken } from "../config/jwt.js";
import { sendMail } from "./emailService.js";

const SALT_ROUNDS = 10;
const BLOCKED_MESSAGE =
  "Your account has been blocked. Please contact support for assistance.";

const signup = async ({
  name,
  email,
  password,
  phone,
  address,
  city,
  state,
  postalCode,
}) => {
  const emailTaken = await User.findOne({ where: { email } });
  if (emailTaken) {
    throwError(409, "Email already in use");
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  const user = await User.create({
    name,
    email,
    password: hashedPassword,
    phone: phone || null,
    address: address || null,
    city: city || null,
    state: state || null,
    postalCode: postalCode || null,
    role: "customer",
  });

  const json = user.toJSON();
  delete json.password;
  return json;
};

const login = async (email, password) => {
  const user = await User.findOne({ where: { email } });
  if (!user) {
    throwError(401, "Incorrect email or password");
  }

  if (user.isBlocked) {
    throwError(403, BLOCKED_MESSAGE);
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throwError(401, "Incorrect email or password");
  }

  const token = signToken(user);

  const json = user.toJSON();
  delete json.password;

  return { token, user: json };
};

const getProfile = async (userId) => {
  const user = await User.findByPk(userId);
  if (!user) {
    throwError(404, "User not found");
  }

  if (user.isBlocked) {
    throwError(403, BLOCKED_MESSAGE);
  }

  return user.toJSON();
};

const updateProfile = async (
  userId,
  {
    name,
    phone,
    address,
    city,
    state,
    postalCode,
    currentPassword,
    newPassword,
  },
) => {
  const user = await User.findByPk(userId);
  if (!user) {
    throwError(
      401,
      "We couldn't find your account. It may have been deleted. Please contact support if you need help.",
    );
  }

  if (user.isBlocked) {
    throwError(403, BLOCKED_MESSAGE);
  }

  const fieldsToUpdate = { name, phone, address, city, state, postalCode };
  Object.entries(fieldsToUpdate).forEach(([key, value]) => {
    if (value !== undefined) {
      user[key] = value || null;
    }
  });

  if (newPassword) {
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      throwError(400, "Incorrect current password");
    }
    user.password = await bcrypt.hash(newPassword, SALT_ROUNDS);
  }

  await user.save();
  return user.toJSON();
};

//if existingFilename is provided, overwrite that file (same UUID, no new file created). otherwise generate a new UUID filename.
const downloadProfileImage = async (url) => {
  if (!url) return null;
  try {
    const profileDir = path.join(config.uploads.dir, "profile");
    await fs.mkdir(profileDir, { recursive: true });

    const filename = `${crypto.randomUUID()}.jpg`;
    const filepath = path.join(profileDir, filename);

    const response = await axios({
      url,
      method: "GET",
      responseType: "arraybuffer",
    });

    await fs.writeFile(filepath, response.data);
    return filename;
  } catch (error) {
    console.error("Failed to download profile image:", error.message);
    return null;
  }
};

const deleteProfileImage = async (filename) => {
  if (!filename) return;
  try {
    const filepath = path.join(config.uploads.dir, "profile", filename);
    await fs.unlink(filepath);
  } catch {
    // ignore if file doesn't exist
  }
};

const GetOrCreateGoogleUser = async (googleUserData) => {
  const { googleId, email, name, picture } = googleUserData;
  let imageFilename = null;
  if (picture) {
    imageFilename = await downloadProfileImage(picture);
  }
  let user = await User.findOne({ where: { email } });

  if (user) {
    const oldImageFilename = user.details?.profileImage;
    if (oldImageFilename) {
      await deleteProfileImage(oldImageFilename);
    }
    const updates = {
      name,
    };

    if (imageFilename) {
      updates.details = {
        ...(user.details || {}),
        profileImage: imageFilename,
      };
    }

    await user.update(updates);
    return user;
  }

  user = await User.create({
    name: name || email.split("@")[0],
    email,
    googleId,
    password: null,
    role: config.roles.default || "customer",
    isBlocked: false,
    details: {
      profileImage: imageFilename,
      provider: "google",
    },
  });

  return user;
};

const validateUserStatus = (user) => {
  if (user.isBlocked) {
    throwError(403, "Your account has been blocked. Please contact support.");
  }
  return user;
};

const requestPasswordReset = async (email) => {
  const user = await User.findOne({ where: { email } });
  if (!user) throwError(404, "No account found with that email address.");

  const secret = crypto.randomBytes(32).toString("hex");
  const expiry = new Date(Date.now() + 60 * 60 * 1000); //1 hour expiry

  await user.update({
    resetSecret: secret,
    resetSecretExpiry: expiry,
    isSecretUsed: false,
  });

  const resetLink = `${config.server.clientOrigin}/reset-password?secret=${secret}&email=${encodeURIComponent(email)}`;

  const html = `
    <p>Hello ${user.name},</p>
    <p>Click the link below to reset your password. It expires in 1 hour.</p>
    <p><a href="${resetLink}">${resetLink}</a></p>
    <p>If you did not request this, ignore this email.</p>
  `;

  await sendMail(email, "Reset your VESTRA password", html);
};

const resetPassword = async (email, secret, newPassword) => {
  const user = await User.findOne({ where: { email } });
  if (!user || !user.resetSecret) throwError(400, "Invalid reset link.");

  if (user.resetSecret !== secret) throwError(400, "Invalid reset link.");
  if (user.isSecretUsed)
    throwError(400, "This reset link has already been used.");
  if (new Date() > new Date(user.resetSecretExpiry))
    throwError(400, "Reset link has expired.");

  const hashed = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await user.update({ password: hashed, isSecretUsed: true });
};

export {
  signup,
  login,
  getProfile,
  updateProfile,
  validateUserStatus,
  GetOrCreateGoogleUser,
  requestPasswordReset,
  resetPassword,
};

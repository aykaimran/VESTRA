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
const downloadProfileImage = async (url, existingFilename = null) => {
  if (!url) return null;
  try {
    const profileDir = path.join(config.uploads.dir, "profile");
    await fs.mkdir(profileDir, { recursive: true });

    const filename = existingFilename ?? `${crypto.randomUUID()}.jpg`;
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

const findOrCreateGoogleUser = async (googleUserData) => {
  const { googleId, email, name, picture, emailVerified } = googleUserData;
  let user = await User.findOne({ where: { googleId } });

  if (user) {

    const existingFilename = user.details?.profileImage ?? null; //reusing same path so db values not chnaged
    if (picture) {
      await downloadProfileImage(picture, existingFilename);
    }
    const updates = { name, email };
    if (!existingFilename && picture) {
      const newFilename = await downloadProfileImage(picture); //first time image present
      if (newFilename) {
        const details = { ...(user.details || {}), profileImage: newFilename };
        user.changed("details", true);
        updates.details = details;
      }
    }

    await user.update(updates);
    return user;
  }

  const existingUser = await User.findOne({ where: { email } });

  if (existingUser) {
    const existingFilename = existingUser.details?.profileImage ?? null;
    if (picture) {
      await downloadProfileImage(picture, existingFilename);
    }

    const updates = { googleId, name, email };
    if (!existingFilename && picture) {
      const newFilename = await downloadProfileImage(picture);
      if (newFilename) {
        const details = { ...(existingUser.details || {}), profileImage: newFilename };
        existingUser.changed("details", true);
        updates.details = details;
      }
    }

    await existingUser.update(updates);
    return existingUser;
  }

  let newFilename = null;
  if (picture) {
    newFilename = await downloadProfileImage(picture);
  }

  user = await User.create({
    name: name || email.split("@")[0],
    email: email,
    googleId: googleId,
    password: null,
    role: config.roles.default || "customer",
    isBlocked: false,
    details: {
      profileImage: newFilename,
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


export {
  signup,
  login,
  getProfile,
  updateProfile,
  validateUserStatus,
  findOrCreateGoogleUser
};



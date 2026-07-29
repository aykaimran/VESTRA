/**
 * Authentication service containing business logic for user signup,
 * login operations, fetching profiles, and updating profile details.
 */

import bcrypt from "bcryptjs";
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


const findOrCreateGoogleUser = async (googleUserData) => {
  const { googleId, email, name, picture, emailVerified } = googleUserData;
  let user = await User.findOne({ where: { googleId } });

  if (user) {
    const updates = {};
    if (user.name !== name) updates.name = name;
    if (user.email !== email) updates.email = email;
    
    if (Object.keys(updates).length > 0) {
      await user.update(updates);
    }
    return user;
  }
  const existingUser = await User.findOne({ where: { email } });

  if (existingUser) {
    await existingUser.update({ googleId });
    return existingUser;
  }
  user = await User.create({
    name: name || email.split("@")[0],
    email: email,
    googleId: googleId,
    password: null, 
    role: config.roles.default || "customer",
    isBlocked: false,
    details: {
      // googlePicture: picture || null,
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



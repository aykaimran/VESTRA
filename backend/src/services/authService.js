import bcrypt from "bcryptjs";
import { User } from "../models/index.js";
import { signToken } from "../config/jwt.js";

const SALT_ROUNDS = 10;
const BLOCKED_MESSAGE =
  "Your account has been blocked. Please contact support.";

const fail = (status, message) => {
  const error = new Error(message);
  error.status = status;
  throw error;
};

export const signup = async ({
  name,
  email,
  password,
  phone,
  address,
  city,
  state,
  postalCode,
}) => {
  const existingUser = await User.findOne({ where: { email } });
  if (existingUser) {
    throw fail(409, "Email already registered");
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  const created = await User.create({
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

  return {
    id: created.id,
    name,
    email,
    role: created.role,
    phone: phone || null,
    address: address || null,
    city: city || null,
    state: state || null,
    postalCode: postalCode || null,
  };
};

export const login = async (email, password) => {
  const user = await User.findOne({ where: { email } });
  if (!user) {
    throw fail(401, "Invalid email or password");
  }

  if (user.isBlocked) {
    throw fail(403, BLOCKED_MESSAGE);
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw fail(401, "Invalid email or password");
  }

  const { password: _pw, ...userWithoutPassword } = user.toJSON();

  return {
    token: signToken(user),
    user: userWithoutPassword,
  };
};

export const getProfile = async (userId) => {
  const user = await User.findByPk(userId, {
    attributes: { exclude: ["password"] },
  });

  if (!user) {
    throw fail(401, "Account no longer exists");
  }
  if (user.isBlocked) {
    throw fail(403, BLOCKED_MESSAGE);
  }

  return user;
};

export const updateProfile = async (
  userId,
  {
    name,
    email,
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
    throw fail(
      401,
      "We couldn't find your account. It may have been deleted. Please contact support if you need help.",
    );
  }

  if (user.isBlocked) {
    throw fail(403, BLOCKED_MESSAGE);
  }

  if (email && email !== user.email) {
    const emailTaken = await User.findOne({ where: { email } });
    if (emailTaken) {
      throw fail(409, "Email already in use");
    }
    user.email = email;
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
      throw fail(400, "Incorrect current password");
    }
    user.password = await bcrypt.hash(newPassword, SALT_ROUNDS);
  }

  await user.save();

  const { password: _pw, ...userWithoutPassword } = user.toJSON();
  return userWithoutPassword;
};

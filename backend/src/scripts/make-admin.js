/**
 * Promotes an existing user to admin, by email:
 *
 *   npm run db:make-admin -- you@example.com
 */

import { sequelize, User } from "../models/index.js";

const [email, ...flags] = process.argv.slice(2);
const role = flags.includes("--demote") ? "customer" : "admin";

async function makeAdmin() {
  if (!email) {
    console.error("Usage: npm run db:make-admin -- <email> [--demote]");
    process.exit(1);
  }

  try {
    await sequelize.authenticate();

    const user = await User.findOne({
      where: { Email: email.trim().toLowerCase() },
    });

    if (!user) {
      console.error(
        `No account found for ${email}. Sign up on the site first, then re-run this.`,
      );
      process.exit(1);
    }

    if (user.Role === role) {
      console.log(`${user.Email} is already ${role}. Nothing to do.`);
      process.exit(0);
    }

    await user.update({ Role: role });
    console.log(`${user.Email} is now ${role}.`);

    // The role is baked into the JWT at login, so a token issued a moment ago
    // still carries the old one — it is the next login that matters.
    console.log(
      "They will need to log out and back in for this to take effect.",
    );

    process.exit(0);
  } catch (error) {
    console.error("Error updating role:", error.message);
    console.error(error);
    process.exit(1);
  }
}

makeAdmin();

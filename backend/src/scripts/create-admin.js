import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import Admin from "../modules/auth/admin.model.js";

try {
  const chunks = [];

  for await (const chunk of process.stdin) {
    chunks.push(chunk);
  }

  const { name, email, password } = JSON.parse(
    Buffer.concat(chunks).toString()
  );

  if (!name?.trim() || name.length > 100) {
    throw new Error("Invalid admin name");
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Invalid email address");
  }

  if (
    password.length < 12 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    throw new Error("Password must be at least 12 characters and at most 72 bytes");
  }

  await mongoose.connect(process.env.MONGODB_URI);

  await Admin.init();

  const existing = await Admin.findOne({
    email: email.toLowerCase().trim(),
  });

  if (existing) {
    throw new Error("Admin already exists");
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  await Admin.create({
    name: name.trim(),
    email: email.toLowerCase().trim(),
    password: hashedPassword,
    role: "superadmin",
  });

  console.log("Admin account created successfully");
  console.log("Role: superadmin");
  console.log("Password: securely hashed");

} catch (error) {
  console.error("Admin creation failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}

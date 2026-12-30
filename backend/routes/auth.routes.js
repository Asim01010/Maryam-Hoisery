import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/user.model.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

const createToken = (user) =>
  jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });

const publicUser = ({ _id, name, email, role }) => ({ _id, name, email, role });

router.post("/register", async (req, res) => {
  const { name, email, password } = req.body ?? {};

  if (!name || !email || typeof password !== "string" || password.length < 8) {
    return res.status(400).json({ success: false, message: "Name, email and a password of 8+ characters are required" });
  }
  if (await User.findOne({ email: String(email).toLowerCase().trim() })) {
    return res.status(409).json({ success: false, message: "Email already registered" });
  }

  const user = await User.create({ name, email, password: await bcrypt.hash(password, 10) });
  res.status(201).json({ success: true, token: createToken(user), user: publicUser(user) });
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body ?? {};
  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select("+password");

  if (!user || !(await bcrypt.compare(String(password), user.password))) {
    return res.status(401).json({ success: false, message: "Wrong email or password" });
  }
  res.json({ success: true, token: createToken(user), user: publicUser(user) });
});

router.get("/me", protect, (req, res) => {
  res.json({ success: true, user: publicUser(req.user) });
});

export default router;
import nodemailer from "nodemailer";
import mongoose from "mongoose";
import { createHmac, randomInt, randomUUID } from "node:crypto";
import { z } from "zod";
import { env } from "../../config/env.js";
import ApiError from "../../utils/ApiError.js";

const smtp = process.env;
const port = Number(smtp.SMTP_PORT || 587);
const configured = smtp.SMTP_HOST && smtp.SMTP_USER && smtp.SMTP_PASS &&
  Number.isInteger(port) && port > 0 && port <= 65535;
export const mail = {
  enabled: Boolean(smtp.SMTP_HOST || smtp.SMTP_USER || smtp.SMTP_PASS || smtp.ORDER_NOTIFY_EMAIL),
  from: smtp.SMTP_FROM || smtp.SMTP_USER,
  owner: smtp.ORDER_NOTIFY_EMAIL || smtp.SMTP_USER,
  transport: configured ? nodemailer.createTransport({
    host: smtp.SMTP_HOST, port, secure: port === 465, requireTLS: true,
    auth: { user: smtp.SMTP_USER, pass: smtp.SMTP_PASS },
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000,
    disableFileAccess: true, disableUrlAccess: true,
  }) : null,
};
if (!mail.enabled) console.warn("Order email and checkout OTP are inactive. Configure SMTP.");

export const Challenge = mongoose.models.CheckoutCode || mongoose.model("CheckoutCode", new mongoose.Schema({
  _id: mongoose.Schema.Types.ObjectId,
  email: String, nonce: String, digest: String, attempts: Number,
  resendAt: Date, expiresAt: { type: Date, expires: 0 },
}));
const digest = (user, nonce, code) => createHmac("sha256", env.JWT_SECRET)
  .update(`checkout:${user}:${nonce}:${code}`).digest("hex");
const unavailable = () => new ApiError(503, "Checkout email is unavailable. Please contact the store.");

export async function requestCode({ _id, email }) {
  if (!mail.enabled || !mail.transport ||
      ![mail.from, mail.owner, email].every(v => z.email().safeParse(v).success)) throw unavailable();
  const code = String(randomInt(1000000)).padStart(6, "0");
  const nonce = randomUUID();
  try {
    await Challenge.updateOne({ _id, resendAt: { $lte: new Date() } }, { $set: {
      email, nonce, digest: digest(_id, nonce, code), attempts: 0,
      resendAt: new Date(Date.now() + 60000), expiresAt: new Date(Date.now() + 300000),
    } }, { upsert: true });
  } catch (error) {
    if (error.code === 11000) throw new ApiError(429, "Wait one minute before requesting another code.");
    throw error;
  }
  try {
    await mail.transport.sendMail({
      from: mail.from, to: email, subject: "Maryam Hosiery checkout code",
      text: `Your checkout code is ${code}. It expires in 5 minutes. Do not share this code.`,
    });
  } catch (error) {
    await Challenge.deleteOne({ _id, nonce });
    console.error("Checkout email failed", error.code);
    throw unavailable();
  }
}

export async function verifyCode(_id, email, code) {
  if (!mail.enabled) return;
  if (!code) throw new ApiError(400, "Please enter your email verification code.");
  const challenge = await Challenge.findOneAndUpdate(
    { _id, email, attempts: { $lt: 5 }, expiresAt: { $gt: new Date() } },
    { $inc: { attempts: 1 } },
  );
  if (!challenge || challenge.digest !== digest(_id, challenge.nonce, code))
    throw new ApiError(400, "Invalid or expired code. Request a new code if needed.");
  return challenge.nonce;
}

export async function notifyOrder(order, email) {
  if (!mail.enabled) return;
  const a = order.address;
  const details = [
    `Order ${order._id} • Cash on delivery`,
    ...order.items.map(i => `${i.quantity} x ${i.name} ${i.size} ${i.color} @ PKR ${i.price}`),
    `Discount PKR ${order.discount} | Shipping PKR ${order.shippingFee}`,
    `Total PKR ${order.total}`,
    [a.name, a.phone, a.line1, a.line2, a.city, a.province, a.postalCode, a.country].filter(Boolean).join(", "),
  ].join("\n");
  await Promise.all([
    [mail.owner, "New order", details + "\nCustomer email: " + email],
    [email, "Order confirmation", "Thank you for shopping at Maryam Hosiery.\n" + details],
  ].map(async ([to, title, text]) => {
    try {
      await mail.transport.sendMail({ from: mail.from, to, subject: `${title} #${order._id}`, text });
    } catch (error) {
      console.error("Order email failed", order.id, title, error.code);
    }
  }));
}

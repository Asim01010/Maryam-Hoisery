import assert from "node:assert/strict";
import nodemailer from "nodemailer";
import { mail, Challenge } from "../server/modules/orders/order-mail.js";
import Product from "../server/modules/products/products.model.js";

const captured = [];
const sink = nodemailer.createTransport({ streamTransport: true, buffer: true });
Object.assign(mail, {
  enabled: true, owner: "owner@example.com", from: "shop@example.com",
  transport: { async sendMail(message) {
    const result = await sink.sendMail(message);
    captured.push({ ...message, raw: result.message.toString() });
    return result;
  } },
});
let token;
async function post(path, data, status, key = crypto.randomUUID()) {
  const response = await fetch(process.env.BASE_URL + path, {
    method: "POST", body: JSON.stringify(data),
    headers: { "Content-Type": "application/json", "Idempotency-Key": key,
      ...(token ? {Authorization: "Bearer " + token} : {}) },
  });
  const body = await response.json();
  assert.equal(response.status, status, path + " " + body.message);
  return body;
}
const email = "buyer@example.com";
const buyer = await post("/auth/register", {name:"Test Buyer",email,password:"Mail-"+crypto.randomUUID()},201);
token = buyer.token;
const p = await Product.create({name:"Cotton shirt",category:"Shirt",price:500,stock:10});
const lines = [{product:p.id,size:"",color:"",quantity:1}];
const quote = (await post("/orders/quote",{lines},200)).data;
assert.equal(quote.otpRequired,true);
const data = {lines,expectedTotal:quote.total,address:{
  name:"Test Buyer",phone:"03001234567",line1:"Test Road",province:"Punjab",city:"Lahore",
}};
const submit = (status,key) => post("/orders/checkout",data,status,key);
await submit(400);
await post("/orders/otp",{},200);
await post("/orders/otp",{},429);
assert.equal(captured[0].to,email);
const code = captured[0].raw.match(/\b\d{6}\b(?=\. It expires)/)[0];
data.otp = code === "000000" ? "111111" : "000000";
await submit(400);
data.otp = code;
const key = crypto.randomUUID();
const order = (await submit(201,key)).data;
await submit(200,key);
await submit(400);
assert.equal(captured.length,3);
assert.deepEqual(captured.slice(1).map(m=>m.to).sort(),[email,mail.owner]);
for (const m of captured.slice(1)) {
  assert(m.raw.includes(order._id));
  assert(m.text.includes("Cotton shirt") && m.text.includes("PKR " + quote.total));
}
await post("/orders/otp",{},200);
const filter = {_id:buyer.user._id};
await Challenge.updateOne(filter, {expiresAt:new Date(0)});
data.otp = captured.at(-1).text.match(/\d{6}/)[0];
await submit(400);
await Challenge.deleteOne(filter);
await post("/orders/otp",{},200);
const latest = captured.at(-1).text.match(/\d{6}/)[0];
data.otp = latest === "000000" ? "111111" : "000000";
for (let i = 0; i < 5; i++) await submit(400);
data.otp = latest;
await submit(400);
await Challenge.deleteOne(filter);
mail.transport.sendMail = async () => { throw Object.assign(new Error(), {code:"TEST_OFFLINE"}); };
await post("/orders/otp",{},503);
assert.equal(await Challenge.countDocuments(filter),0);
console.log("PASS Nodemailer OTP, expiry, lockout, resend limit, replay, both receipts and offline transport");

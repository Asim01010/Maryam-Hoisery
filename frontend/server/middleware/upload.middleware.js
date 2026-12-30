import multer from "multer";
import crypto from "node:crypto";
import mongoose from "mongoose";
import ApiError from "../utils/ApiError.js";
const types = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1, fields: 0 },
  fileFilter: (req, file, cb) =>
    types[file.mimetype]
      ? cb(null, true)
      : cb(new ApiError(400, "Only JPG, PNG or WEBP allowed")),
});
export async function saveImage(file) {
  if (!file) throw new ApiError(400, "Choose an image");
  const b = file.buffer;
  const valid =
    file.mimetype === "image/jpeg"
      ? b.length >= 4 && b[0] === 255 && b[1] === 216 && b[2] === 255
      : file.mimetype === "image/png"
        ? b
            .subarray(0, 8)
            .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
        : b.length >= 12 &&
          b.toString("ascii", 0, 4) === "RIFF" &&
          b.toString("ascii", 8, 12) === "WEBP";
  if (!valid)
    throw new ApiError(400, "Image signature does not match file type");
  const name = crypto.randomUUID() + types[file.mimetype];
  await images().insertOne({ name, type: file.mimetype, bytes: b });
  return { url: "/uploads/" + name, name };
}

const images = () => mongoose.connection.collection("productimages");
export const discardImage = (name) => images().deleteOne({ name });
export async function getImage(req, res) {
  const name = req.params.name;
  if (!/^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(name)) return res.sendStatus(404);
  const image = await images().findOne({ name });
  if (!image) return res.sendStatus(404);
  res.set("Cache-Control", "public, max-age=31536000, immutable");
  res.type(image.type).send(Buffer.from(image.bytes.buffer));
}

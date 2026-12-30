import multer from "multer";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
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
  const dir = path.resolve("uploads");
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, name), b, { flag: "wx" });
  return { url: "/uploads/" + name, local: path.join(dir, name) };
}

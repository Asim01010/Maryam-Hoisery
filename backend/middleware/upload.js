import multer from "multer";

const types = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };

export const upload = multer({
  storage: multer.diskStorage({
    destination: "uploads",
    filename: (req, file, cb) => cb(null, `${Date.now()}${types[file.mimetype]}`),
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (types[file.mimetype]) return cb(null, true);
    cb(Object.assign(new Error("Only JPG, PNG or WEBP allowed"), { status: 400 }));
  },
});
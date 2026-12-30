export default {
  poweredByHeader: false,
  serverExternalPackages: ["mongoose","express","multer","nodemailer","express-rate-limit","morgan","compression","helmet","bcryptjs","jsonwebtoken","cors","colors"],
  async rewrites() {
    return [{ source: "/uploads/:name", destination: "/api/images/:name" }];
  },
};

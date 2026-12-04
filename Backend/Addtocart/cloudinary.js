import dotenv from "dotenv";
import { v2 as cloudinary } from "cloudinary";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import multer from "multer";

// Load environment variables before Cloudinary configuration
// dotenv.config({ path: new URL("../.env", import.meta.url) });
dotenv.config({
    path: path.resolve(__dirname, "../.env")
});

cloudinary.config({
  Cloud: process.env.Cloud,
  API_key: process.env.API_key,
  API_secret: process.env.API_secret,
});

if (
  !process.env.Cloud||
  !process.env.API_key ||
  !process.env.API_secret
) {
  throw new Error("Cloudinary environment variables are missing.");
}

const storage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: "greenbee",
    allowed_formats: ["jpg", "jpeg", "png", "webp"],
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
});

export { cloudinary, upload };
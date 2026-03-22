import "dotenv/config";
import express from "express";
import cors from "cors";
import multer from "multer";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

const app = express();
const PORT = process.env.UPLOAD_SERVER_PORT || 3002;

app.use(cors({ origin: true }));
app.use(express.json());

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});

const s3Config = {
  region: process.env.AWS_REGION || "us-east-1",
  ...(process.env.AWS_ACCESS_KEY_ID &&
    process.env.AWS_SECRET_ACCESS_KEY && {
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      },
    }),
};

const s3Client = new S3Client(s3Config);
const BUCKET = process.env.S3_BUCKET || "";

function getPublicUrl(key) {
  if (process.env.S3_PUBLIC_BASE_URL) {
    return `${process.env.S3_PUBLIC_BASE_URL.replace(/\/$/, "")}/${key}`;
  }
  const region = process.env.AWS_REGION || "us-east-1";
  return `https://${BUCKET}.s3.${region}.amazonaws.com/${key}`;
}

app.post("/api/upload", upload.single("file"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No file provided" });
  }
  if (!BUCKET) {
    return res.status(500).json({
      error: "S3 not configured. Set S3_BUCKET and AWS credentials in .env",
    });
  }
  try {
    const ext = req.file.originalname.split(".").pop() || "bin";
    const key = `uploads/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    await s3Client.send(
      new PutObjectCommand({
        Bucket: BUCKET,
        Key: key,
        Body: req.file.buffer,
        ContentType: req.file.mimetype,
      })
    );
    const url = getPublicUrl(key);
    return res.json({ url, key });
  } catch (err) {
    console.error("S3 upload error:", err);
    return res.status(500).json({ error: err.message || "Upload failed" });
  }
});

app.get("/api/health", (req, res) => {
  res.json({ ok: true, bucket: BUCKET ? "configured" : "not set" });
});

app.listen(PORT, () => {
  console.log(`Upload server running at http://localhost:${PORT}`);
});

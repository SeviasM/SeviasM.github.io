import { readFile } from "node:fs/promises";
import { put } from "@vercel/blob";

const filePath = process.argv[2];

if (!process.env.BLOB_READ_WRITE_TOKEN) {
  try {
    const localEnvironment = await readFile(".env.local", "utf8");
    const tokenLine = localEnvironment.split(/\r?\n/).find((line) => line.startsWith("BLOB_READ_WRITE_TOKEN="));

    if (tokenLine) {
      process.env.BLOB_READ_WRITE_TOKEN = tokenLine.slice("BLOB_READ_WRITE_TOKEN=".length).trim().replace(/^["']|["']$/g, "");
    }
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

if (!filePath) {
  console.error('Usage: npm run upload:cv -- "C:\\path\\to\\your-cv.pdf"');
  process.exitCode = 1;
} else if (!process.env.BLOB_READ_WRITE_TOKEN) {
  console.error("BLOB_READ_WRITE_TOKEN is missing. Pull your Vercel environment variables before uploading.");
  process.exitCode = 1;
} else {
  try {
    const file = await readFile(filePath);

    if (file.length < 5 || file.subarray(0, 5).toString("ascii") !== "%PDF-") {
      throw new Error("The selected file is not a valid PDF.");
    }

    const blob = await put("private/sevias-munashe-mbudaya-cv.pdf", file, {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/pdf",
    });

    console.log(`Uploaded CV to private Vercel Blob storage: ${blob.pathname}`);
    console.log("Set CV_BLOB_PATHNAME to this pathname in your Vercel project environment variables.");
  } catch (error) {
    console.error("CV upload failed:", error.message);
    process.exitCode = 1;
  }
}

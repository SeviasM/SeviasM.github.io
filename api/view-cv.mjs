import { timingSafeEqual } from "node:crypto";
import { get } from "@vercel/blob";

function unauthorized() {
  return Response.json({ error: "Incorrect password." }, { status: 401 });
}

function passwordsMatch(provided, expected) {
  const providedBuffer = Buffer.from(provided);
  const expectedBuffer = Buffer.from(expected);

  if (providedBuffer.length !== expectedBuffer.length) return false;
  return timingSafeEqual(providedBuffer, expectedBuffer);
}

export default {
  async fetch(request) {
    if (request.method !== "POST") {
      return new Response("Method not allowed.", {
        status: 405,
        headers: { Allow: "POST", "Cache-Control": "no-store" },
      });
    }

    const expectedPassword = process.env.CV_PASSWORD;
    const cvPathname = process.env.CV_BLOB_PATHNAME;

    if (!expectedPassword || !cvPathname) {
      console.error("CV access is not configured. Set CV_PASSWORD and CV_BLOB_PATHNAME.");
      return Response.json({ error: "CV access is not configured." }, { status: 503 });
    }

    let payload;
    try {
      const requestBody = await request.text();
      if (Buffer.byteLength(requestBody, "utf8") > 1024) {
        return Response.json({ error: "Request is too large." }, { status: 413 });
      }
      payload = JSON.parse(requestBody);
    } catch {
      return Response.json({ error: "Invalid request." }, { status: 400 });
    }

    if (!payload || typeof payload.password !== "string" || !passwordsMatch(payload.password, expectedPassword)) {
      return unauthorized();
    }

    try {
      const result = await get(cvPathname, { access: "private" });

      if (!result || result.statusCode !== 200) {
        console.error("Configured CV blob was not found.");
        return Response.json({ error: "CV file is unavailable." }, { status: 404 });
      }

      return new Response(result.stream, {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": 'inline; filename="Sevias-Munashe-Mbudaya-CV.pdf"',
          "Cache-Control": "private, no-store, max-age=0",
          "X-Content-Type-Options": "nosniff",
        },
      });
    } catch (error) {
      console.error("Could not retrieve the private CV from Vercel Blob.", error);
      return Response.json({ error: "CV file is unavailable." }, { status: 503 });
    }
  },
};

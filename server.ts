// bug-capture server — serves the capture UI and turns a captured + annotated
// screenshot plus dictated notes into a single Linear issue.
//
// Run: bun run server.ts   (env loaded from .env automatically by Bun)

import { homedir } from "os";
import { join } from "path";
import { mkdirSync, existsSync } from "fs";

const PORT = Number(process.env.PORT ?? 7788);
const LINEAR_API_KEY = process.env.LINEAR_API_KEY ?? "";
const LINEAR_TEAM_ID = process.env.LINEAR_TEAM_ID ?? "";
// Optional: file every issue into this Linear project (in addition to the team).
const LINEAR_PROJECT_ID = process.env.LINEAR_PROJECT_ID ?? "";
// With a shared API key every issue is created by the key's owner, so stamp
// the actual reporter into the description.
const REPORTER_NAME = (process.env.REPORTER_NAME ?? "").trim();
const LINEAR_API = "https://api.linear.app/graphql";

// Runtime dir holds the freshly captured screenshot + archived annotated copies.
const DATA_DIR = join(homedir(), ".bugcapture");
if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
const CURRENT_PNG = join(DATA_DIR, "current.png");

const HERE = import.meta.dir;

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" },
  });
}

// --- Linear GraphQL helpers ------------------------------------------------

async function linear<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const res = await fetch(LINEAR_API, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: LINEAR_API_KEY,
    },
    body: JSON.stringify({ query, variables }),
  });
  const body = (await res.json()) as { data?: T; errors?: Array<{ message: string }> };
  if (!res.ok || body.errors) {
    const msg = body.errors?.map((e) => e.message).join("; ") || `HTTP ${res.status}`;
    throw new Error(`Linear API: ${msg}`);
  }
  return body.data as T;
}

// Upload PNG bytes to Linear's asset store, returns a public assetUrl.
async function uploadImage(bytes: Uint8Array, filename: string): Promise<string> {
  const data = await linear<{
    fileUpload: {
      success: boolean;
      uploadFile: {
        uploadUrl: string;
        assetUrl: string;
        headers: Array<{ key: string; value: string }>;
      };
    };
  }>(
    `mutation FileUpload($contentType: String!, $filename: String!, $size: Int!) {
       fileUpload(contentType: $contentType, filename: $filename, size: $size) {
         success
         uploadFile { uploadUrl assetUrl headers { key value } }
       }
     }`,
    { contentType: "image/png", filename, size: bytes.byteLength },
  );

  const uf = data.fileUpload?.uploadFile;
  if (!data.fileUpload?.success || !uf) throw new Error("Linear file upload was not granted");

  const headers: Record<string, string> = { "content-type": "image/png" };
  for (const h of uf.headers) headers[h.key] = h.value;

  const put = await fetch(uf.uploadUrl, { method: "PUT", headers, body: bytes });
  if (!put.ok) throw new Error(`Asset upload failed: HTTP ${put.status}`);

  return uf.assetUrl;
}

async function createIssue(title: string, description: string): Promise<{ url: string; identifier: string }> {
  const data = await linear<{
    issueCreate: { success: boolean; issue: { url: string; identifier: string } };
  }>(
    `mutation IssueCreate($input: IssueCreateInput!) {
       issueCreate(input: $input) { success issue { url identifier } }
     }`,
    {
      input: {
        teamId: LINEAR_TEAM_ID,
        title,
        description,
        ...(LINEAR_PROJECT_ID ? { projectId: LINEAR_PROJECT_ID } : {}),
      },
    },
  );
  if (!data.issueCreate?.success) throw new Error("Linear issueCreate failed");
  return data.issueCreate.issue;
}

// --- helpers ---------------------------------------------------------------

function titleFromNotes(notes: string): string {
  const firstLine = notes.split("\n").map((l) => l.trim()).find((l) => l.length > 0);
  if (firstLine) return firstLine.slice(0, 80);
  return `Bug capture ${new Date().toISOString().replace("T", " ").slice(0, 16)}`;
}

function decodeDataUrl(dataUrl: string): Uint8Array {
  const comma = dataUrl.indexOf(",");
  const b64 = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
  return new Uint8Array(Buffer.from(b64, "base64"));
}

// --- routes ----------------------------------------------------------------

const server = Bun.serve({
  port: PORT,
  async fetch(req) {
    const url = new URL(req.url);

    if (url.pathname === "/" && req.method === "GET") {
      return new Response(Bun.file(join(HERE, "public", "index.html")));
    }

    if (url.pathname === "/current.png" && req.method === "GET") {
      const f = Bun.file(CURRENT_PNG);
      if (!(await f.exists())) return new Response("no screenshot captured", { status: 404 });
      // no-cache so each capture shows the latest shot
      return new Response(f, { headers: { "cache-control": "no-store" } });
    }

    if (url.pathname === "/create" && req.method === "POST") {
      try {
        if (!LINEAR_API_KEY) {
          return json({ error: "LINEAR_API_KEY is not set. Add it to .env and restart." }, 500);
        }
        const { image, notes } = (await req.json()) as { image?: string; notes?: string };
        if (!image) return json({ error: "No image provided" }, 400);

        const bytes = decodeDataUrl(image);
        const stamp = new Date().toISOString().replace(/[:.]/g, "-");

        // archive a local copy of the annotated capture
        await Bun.write(join(DATA_DIR, `capture-${stamp}.png`), bytes);

        const assetUrl = await uploadImage(bytes, `bug-${stamp}.png`);
        const noteText = (notes ?? "").trim();
        const reporterLine = REPORTER_NAME ? `\n\n_Reported by ${REPORTER_NAME}_` : "";
        const description = `${noteText}${noteText ? "\n\n" : ""}![bug capture](${assetUrl})${reporterLine}`;
        const title = titleFromNotes(noteText);

        const issue = await createIssue(title, description);
        return json({ url: issue.url, identifier: issue.identifier });
      } catch (err) {
        return json({ error: err instanceof Error ? err.message : String(err) }, 500);
      }
    }

    return new Response("not found", { status: 404 });
  },
});

console.log(`bug-capture listening on http://localhost:${server.port}`);
if (!LINEAR_API_KEY) console.warn("⚠️  LINEAR_API_KEY is empty — set it in .env before creating issues.");

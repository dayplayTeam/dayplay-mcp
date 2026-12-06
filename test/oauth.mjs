// Mock OAuth server test: first-run sign-in connects without exiting, and a
// stray GET to the local callback does not crash the process.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { createAuthProvider } from "../bin/oauth.js";

if (process.platform === "win32") {
  console.log("skipped on win32");
  process.exit(0);
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "dayplay-mcp-test-"));
process.env.HOME = tmp;
process.env.USERPROFILE = tmp;

let origin = "";
const stats = { tokenRequests: 0, authedMcp: 0, unauthedMcp: 0 };

function json(res, status, body, headers = {}) {
  res.writeHead(status, { "content-type": "application/json", ...headers });
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  let data = "";
  for await (const chunk of req) data += chunk;
  return data;
}

const mock = http.createServer(async (req, res) => {
  const url = new URL(req.url, origin);
  if (url.pathname === "/.well-known/oauth-authorization-server") {
    return json(res, 200, {
      issuer: origin,
      authorization_endpoint: `${origin}/authorize`,
      token_endpoint: `${origin}/oauth/token`,
      registration_endpoint: `${origin}/register`,
      response_types_supported: ["code"],
      grant_types_supported: ["authorization_code", "refresh_token"],
      code_challenge_methods_supported: ["S256"],
      token_endpoint_auth_methods_supported: ["none"],
    });
  }
  if (url.pathname === "/register") {
    const meta = JSON.parse(await readBody(req));
    return json(res, 201, { ...meta, client_id: "test-client" });
  }
  if (url.pathname === "/authorize") {
    const target = new URL(url.searchParams.get("redirect_uri"));
    target.searchParams.set("code", "test-code");
    res.writeHead(302, { location: target.toString() });
    return res.end();
  }
  if (url.pathname === "/oauth/token") {
    stats.tokenRequests++;
    await readBody(req);
    return json(res, 200, { access_token: "tok", token_type: "Bearer", refresh_token: "ref" });
  }
  if (url.pathname === "/mcp") {
    if (req.headers.authorization !== "Bearer tok") {
      stats.unauthedMcp++;
      await readBody(req);
      return json(res, 401, { error: "unauthorized" }, {
        "www-authenticate": `Bearer resource_metadata="${origin}/.well-known/oauth-protected-resource"`,
      });
    }
    stats.authedMcp++;
    if (req.method !== "POST") {
      res.writeHead(405);
      return res.end();
    }
    const msg = JSON.parse(await readBody(req));
    if (msg.id === undefined) {
      res.writeHead(202);
      return res.end();
    }
    if (msg.method === "initialize") {
      return json(res, 200, {
        jsonrpc: "2.0",
        id: msg.id,
        result: {
          protocolVersion: msg.params.protocolVersion,
          capabilities: { tools: {} },
          serverInfo: { name: "mock", version: "1.0.0" },
        },
      }, { "mcp-session-id": "s1" });
    }
    if (msg.method === "tools/list") {
      return json(res, 200, {
        jsonrpc: "2.0",
        id: msg.id,
        result: { tools: [{ name: "ping", inputSchema: { type: "object" } }] },
      });
    }
    return json(res, 200, { jsonrpc: "2.0", id: msg.id, result: {} });
  }
  res.writeHead(404);
  res.end();
});
await new Promise((resolve) => mock.listen(0, "127.0.0.1", resolve));
origin = `http://127.0.0.1:${mock.address().port}`;

// Fake "browser": follows the authorize URL so the mock redirects to the callback.
const binDir = path.join(tmp, "fakebin");
fs.mkdirSync(binDir);
for (const name of ["xdg-open", "open"]) {
  const file = path.join(binDir, name);
  fs.writeFileSync(
    file,
    `#!${process.execPath}\nfetch(process.argv[2]).then(() => process.exit(0), () => process.exit(1));\n`,
    { mode: 0o755 },
  );
}

// 1. A stray callback GET with no sign-in in progress must not crash.
{
  const provider = await createAuthProvider(`${origin}/mcp`, () => {});
  const res = await fetch(`${provider.redirectUrl}?code=stray`);
  assert.equal(res.status, 400);
  const res2 = await fetch(`${provider.redirectUrl}?error=denied`);
  assert.equal(res2.status, 400);
  await new Promise((r) => setTimeout(r, 50));
  const res3 = await fetch(`${provider.redirectUrl}?code=again`);
  assert.equal(res3.status, 400);
}

// 2. First run: sign in, save tokens, and connect without exiting.
const child = spawn(process.execPath, ["bin/dayplay-mcp.js", "--smoke"], {
  cwd: process.cwd(),
  env: {
    ...process.env,
    HOME: tmp,
    USERPROFILE: tmp,
    PATH: `${binDir}${path.delimiter}${process.env.PATH}`,
    DAYPLAY_MCP_URL: `${origin}/mcp`,
  },
  stdio: ["ignore", "pipe", "pipe"],
});
let stdout = "";
let stderr = "";
child.stdout.on("data", (d) => (stdout += d));
child.stderr.on("data", (d) => (stderr += d));
const code = await new Promise((resolve) => {
  const timer = setTimeout(() => {
    child.kill();
    resolve("timeout");
  }, 30000);
  child.on("exit", (c) => {
    clearTimeout(timer);
    resolve(c);
  });
});
assert.equal(code, 0, `smoke exit code ${code}\n${stderr}`);
assert.deepEqual(JSON.parse(stdout).tools, ["ping"]);
assert.equal(stats.tokenRequests, 1);
assert.ok(stats.authedMcp > 0);
const saved = JSON.parse(fs.readFileSync(path.join(tmp, ".dayplay", "mcp-auth.json"), "utf8"));
assert.equal(saved.tokens.access_token, "tok");

console.log("oauth mock tests passed");
fs.rmSync(tmp, { recursive: true, force: true });
process.exit(0);

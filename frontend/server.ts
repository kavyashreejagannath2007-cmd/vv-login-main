import path from "path";

const PORT = Number(process.env.FRONTEND_PORT) || 5173;
const PUBLIC_DIR = path.join(import.meta.dir, "public");
const CLIENT_DIR = path.join(import.meta.dir, "client");

Bun.serve({
  port: PORT,
  async fetch(request) {
    if (request.method !== "GET") {
      return new Response("Method not allowed", { status: 405 });
    }

    const url = new URL(request.url);
    const scriptMatch = /^\/js\/(login|dashboard)\.js$/.exec(url.pathname);
    if (scriptMatch) {
      const result = await Bun.build({
        entrypoints: [path.join(CLIENT_DIR, `${scriptMatch[1]}.ts`)],
      });
      const output = result.outputs[0];
      if (!result.success || !output) {
        console.error(result.logs);
        return new Response("// Frontend build failed. Check the frontend terminal.", {
          status: 500,
          headers: { "Content-Type": "application/javascript; charset=utf-8" },
        });
      }

      return new Response(await output.text(), {
        headers: { "Content-Type": "application/javascript; charset=utf-8" },
      });
    }

    let requestedPath: string;
    try {
      requestedPath = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname);
    } catch {
      return new Response("Invalid path", { status: 400 });
    }

    const filePath = path.resolve(PUBLIC_DIR, `.${requestedPath}`);
    const relativePath = path.relative(PUBLIC_DIR, filePath);
    if (relativePath.startsWith("..") || path.isAbsolute(relativePath)) {
      return new Response("Not found", { status: 404 });
    }

    const file = Bun.file(filePath);
    if (!(await file.exists())) {
      return new Response("Not found", { status: 404 });
    }

    return new Response(file);
  },
});

console.log(`🚀 Frontend is running at http://kavyashreegj.duckdns.org:${PORT}`);

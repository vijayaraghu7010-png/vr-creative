const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { createClient } = require("@supabase/supabase-js");

const rootDir = __dirname;
const envFilePath = path.join(rootDir, ".env");
const sessions = new Map();

if (fs.existsSync(envFilePath)) {
  const envLines = fs.readFileSync(envFilePath, "utf8").split(/\r?\n/);

  envLines.forEach((line) => {
    const trimmedLine = line.trim();

    if (!trimmedLine || trimmedLine.startsWith("#")) {
      return;
    }

    const separatorIndex = trimmedLine.indexOf("=");

    if (separatorIndex === -1) {
      return;
    }

    const key = trimmedLine.slice(0, separatorIndex).trim();
    const value = trimmedLine.slice(separatorIndex + 1).trim();

    if (key && !process.env[key]) {
      process.env[key] = value;
    }
  });
}

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
const mimeTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml"
};

function hasSupabaseConfig() {
  return Boolean(supabaseUrl && supabaseAnonKey);
}

function createSupabaseServerClient() {
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false
    }
  });
}

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS"
  });
  response.end(JSON.stringify(payload));
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    let body = "";

    request.on("data", (chunk) => {
      body += chunk;

      if (body.length > 1_000_000) {
        reject(new Error("Payload too large"));
        request.destroy();
      }
    });

    request.on("end", () => resolve(body));
    request.on("error", reject);
  });
}

function getToken(request) {
  const authHeader = request.headers.authorization || "";
  return authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
}

function getSessionUser(request) {
  const token = getToken(request);
  return token && sessions.has(token) ? sessions.get(token) : null;
}

function serveFile(requestPath, response) {
  const safePath = requestPath === "/" ? "/index.html" : requestPath;
  const filePath = path.join(rootDir, path.normalize(safePath));

  if (!filePath.startsWith(rootDir)) {
    sendJson(response, 403, { message: "Forbidden" });
    return;
  }

  fs.readFile(filePath, (error, data) => {
    if (error) {
      sendJson(response, 404, { message: "File not found" });
      return;
    }

    const extension = path.extname(filePath).toLowerCase();
    response.writeHead(200, {
      "Content-Type": mimeTypes[extension] || "application/octet-stream"
    });
    response.end(data);
  });
}

async function handleLogin(request, response) {
  if (!hasSupabaseConfig()) {
    sendJson(response, 503, {
      message:
        "Supabase is not configured yet. Add SUPABASE_URL and SUPABASE_ANON_KEY to your environment."
    });
    return;
  }

  try {
    const rawBody = await readBody(request);
    const body = rawBody ? JSON.parse(rawBody) : {};
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: String(body.email || "").trim(),
      password: String(body.password || "")
    });

    if (error || !data.session || !data.user) {
      sendJson(response, 401, {
        message:
          error?.message ||
          "Login failed. Check your Supabase Auth user and password."
      });
      return;
    }

    const token = crypto.randomBytes(24).toString("hex");
    sessions.set(token, {
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
      user: {
        id: data.user.id,
        name:
          data.user.user_metadata?.full_name ||
          data.user.user_metadata?.name ||
          data.user.email?.split("@")[0] ||
          "Reader",
        role:
          data.user.user_metadata?.role || "Supabase Library Member",
        email: data.user.email || ""
      }
    });

    sendJson(response, 200, {
      token,
      user: sessions.get(token).user
    });
  } catch (error) {
    sendJson(response, 400, { message: "Invalid request body." });
  }
}

function handleLogout(request, response) {
  const token = getToken(request);

  if (token) {
    sessions.delete(token);
  }

  sendJson(response, 200, { message: "Logged out successfully." });
}

function handleProfile(request, response) {
  if (!hasSupabaseConfig()) {
    sendJson(response, 503, {
      message:
        "Supabase is not configured yet. Add SUPABASE_URL and SUPABASE_ANON_KEY to your environment."
    });
    return;
  }

  const sessionUser = getSessionUser(request);

  if (!sessionUser) {
    sendJson(response, 401, { message: "Unauthorized" });
    return;
  }

  sendJson(response, 200, sessionUser.user);
}

async function handleBooks(request, response) {
  if (!hasSupabaseConfig()) {
    sendJson(response, 503, {
      message:
        "Supabase is not configured yet. Add SUPABASE_URL and SUPABASE_ANON_KEY to your environment."
    });
    return;
  }

  const sessionUser = getSessionUser(request);

  if (!sessionUser) {
    sendJson(response, 401, { message: "Unauthorized" });
    return;
  }

  try {
    const supabase = createSupabaseServerClient();
    const { data: authData, error: authError } = await supabase.auth.setSession({
      access_token: sessionUser.accessToken,
      refresh_token: sessionUser.refreshToken
    });

    if (authError || !authData.session) {
      sendJson(response, 401, {
        message: authError?.message || "Your session expired. Please log in again."
      });
      return;
    }

    sessionUser.accessToken = authData.session.access_token;
    sessionUser.refreshToken = authData.session.refresh_token;

    const { data, error } = await supabase
      .from("books")
      .select(
        "id, title, short_title, author, genre, section, rating, pages, readers, reviews, description, cover_color_start, cover_color_end"
      )
      .order("id", { ascending: true });

    if (error) {
      sendJson(response, 500, {
        message: error.message
      });
      return;
    }

    sendJson(response, 200, {
      books: (data || []).map((book) => ({
        id: book.id,
        title: book.title,
        shortTitle: book.short_title,
        author: book.author,
        genre: book.genre,
        section: book.section,
        rating: Number(book.rating),
        pages: book.pages,
        readers: book.readers,
        reviews: book.reviews,
        description: book.description,
        coverColors: [book.cover_color_start, book.cover_color_end]
      }))
    });
  } catch (error) {
    sendJson(response, 500, {
      message: "Unable to load books from Supabase."
    });
  }
}

function createAppServer() {
  return http.createServer((request, response) => {
    const requestUrl = new URL(request.url, "http://localhost:3000");

    if (request.method === "OPTIONS") {
      response.writeHead(204, {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS"
      });
      response.end();
      return;
    }

    if (request.method === "POST" && requestUrl.pathname === "/api/login") {
      handleLogin(request, response);
      return;
    }

    if (request.method === "POST" && requestUrl.pathname === "/api/logout") {
      handleLogout(request, response);
      return;
    }

    if (request.method === "GET" && requestUrl.pathname === "/api/me") {
      handleProfile(request, response);
      return;
    }

    if (request.method === "GET" && requestUrl.pathname === "/api/books") {
      handleBooks(request, response);
      return;
    }

    if (request.method === "GET") {
      serveFile(requestUrl.pathname, response);
      return;
    }

    sendJson(response, 405, { message: "Method not allowed" });
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  const server = createAppServer();

  server.listen(port, () => {
    console.log(`Moonlit Shelf server running at http://localhost:${port}`);
  });
}

module.exports = {
  createAppServer,
  sessions
};

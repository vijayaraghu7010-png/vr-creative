(function attachBookBaseClient(windowObject) {
  const state = {
    configPromise: null,
    clientPromise: null,
    profile: null
  };

  async function parseJsonSafely(response) {
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
      return null;
    }

    return response.json();
  }

  async function getConfig() {
    if (!state.configPromise) {
      state.configPromise = fetch("/api/config").then(async (response) => {
        const payload = await parseJsonSafely(response);
        if (!response.ok || !payload) {
          throw new Error("Unable to load app configuration.");
        }
        return payload;
      });
    }

    return state.configPromise;
  }

  async function getSupabaseClient() {
    if (!state.clientPromise) {
      state.clientPromise = getConfig().then((config) => {
        if (!windowObject.supabase || !windowObject.supabase.createClient) {
          throw new Error("Supabase browser client failed to load.");
        }

        return windowObject.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey, {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true
          }
        });
      });
    }

    return state.clientPromise;
  }

  async function getAccessToken() {
    const client = await getSupabaseClient();
    const {
      data: { session }
    } = await client.auth.getSession();

    return session ? session.access_token : null;
  }

  async function request(path, options = {}) {
    const headers = new Headers(options.headers || {});

    if (!(options.body instanceof FormData) && options.body && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    if (options.auth !== false) {
      const token = await getAccessToken();
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
    }

    const response = await fetch(path, {
      ...options,
      headers
    });

    const payload = await parseJsonSafely(response);

    if (!response.ok) {
      const message =
        payload && payload.error && payload.error.message
          ? payload.error.message
          : "Request failed.";
      const error = new Error(message);
      error.status = response.status;
      error.code = payload && payload.error ? payload.error.code : "REQUEST_FAILED";
      error.details = payload && payload.error ? payload.error.details : null;
      throw error;
    }

    return payload;
  }

  function setPortal(portal) {
    sessionStorage.setItem("bookbase:portal", portal);
  }

  function getPortal() {
    return sessionStorage.getItem("bookbase:portal") || "user";
  }

  async function login(credentials) {
    const result = await request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
      auth: false
    });

    const client = await getSupabaseClient();
    await client.auth.setSession({
      access_token: result.session.access_token,
      refresh_token: result.session.refresh_token
    });

    state.profile = result.user;
    setPortal(credentials.portal);
    return result;
  }

  async function signup(payload) {
    const result = await request("/api/auth/signup", {
      method: "POST",
      body: JSON.stringify(payload),
      auth: false
    });

    if (result.session) {
      const client = await getSupabaseClient();
      await client.auth.setSession({
        access_token: result.session.access_token,
        refresh_token: result.session.refresh_token
      });
      await fetchProfile();
    }

    return result;
  }

  function startGoogleAuth(portal) {
    setPortal(portal);
    windowObject.location.href = `/api/auth/google/start?portal=${encodeURIComponent(portal)}`;
  }

  async function fetchProfile() {
    const client = await getSupabaseClient();
    const {
      data: { session }
    } = await client.auth.getSession();

    if (!session) {
      state.profile = null;
      return null;
    }

    try {
      const result = await request("/api/auth/me");
      state.profile = result.user;
      return state.profile;
    } catch (error) {
      if (error.status === 401) {
        state.profile = null;
        return null;
      }
      throw error;
    }
  }

  async function requireProfile() {
    if (state.profile) {
      return state.profile;
    }
    return fetchProfile();
  }

  async function logout() {
    try {
      await request("/api/auth/logout", { method: "POST" });
    } catch (_error) {
      // Backend logout is intentionally best effort for static clients.
    }

    const client = await getSupabaseClient();
    await client.auth.signOut();
    state.profile = null;
  }

  async function handleOAuthCallback() {
    const client = await getSupabaseClient();

    const { data, error } = await client.auth.getSession();
    if (error) {
      throw error;
    }

    if (!data.session) {
      const hashParams = new URLSearchParams(windowObject.location.hash.replace(/^#/, ""));
      const accessToken = hashParams.get("access_token");
      const refreshToken = hashParams.get("refresh_token");

      if (accessToken && refreshToken) {
        await client.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken
        });
      }
    }

    const profile = await fetchProfile();
    if (!profile) {
      throw new Error("Unable to restore your session after Google sign-in.");
    }

    return profile;
  }

  function redirectToHome() {
    windowObject.location.href = "/home.html";
  }

  function redirectToPortal(portal) {
    windowObject.location.href = portal === "admin" ? "/admin_login.html" : "/user_login.html";
  }

  windowObject.BookBase = {
    getConfig,
    getSupabaseClient,
    request,
    login,
    signup,
    startGoogleAuth,
    fetchProfile,
    requireProfile,
    logout,
    handleOAuthCallback,
    redirectToHome,
    redirectToPortal,
    setPortal,
    getPortal
  };
})(window);

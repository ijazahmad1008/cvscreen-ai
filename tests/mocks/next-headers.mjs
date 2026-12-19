const state = {
  headersMap: new Map(),
  cookiesMap: new Map(),
};

export function __setMockHeaders(obj = {}) {
  state.headersMap = new Map(Object.entries(obj).map(([k, v]) => [k.toLowerCase(), String(v)]));
}

export function __setMockCookies(obj = {}) {
  state.cookiesMap = new Map(Object.entries(obj).map(([k, v]) => [k, String(v)]));
}

export function __resetMocks() {
  state.headersMap.clear();
  state.cookiesMap.clear();
}

export async function headers() {
  return {
    get(name) {
      return state.headersMap.get(String(name).toLowerCase()) ?? null;
    },
  };
}

export async function cookies() {
  return {
    get(name) {
      return state.cookiesMap.has(name) ? { name, value: state.cookiesMap.get(name) } : undefined;
    },
  };
}

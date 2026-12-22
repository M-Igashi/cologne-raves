// Hourly Cologne forecast from Apple's WeatherKit REST API.
// https://developer.apple.com/documentation/weatherkitrestapi

const COLOGNE = "50.9375/6.9603";
const FORECAST_DAYS = 10;
const SECRETS = [
  "WEATHERKIT_TEAM_ID",
  "WEATHERKIT_SERVICE_ID",
  "WEATHERKIT_KEY_ID",
  "WEATHERKIT_PRIVATE_KEY", // contents of the .p8 file
];

const base64url = (bytes) => new Uint8Array(bytes).toBase64({ alphabet: "base64url", omitPadding: true });
const encodeJson = (value) => base64url(new TextEncoder().encode(JSON.stringify(value)));

async function signToken(env) {
  const algorithm = { name: "ECDSA", namedCurve: "P-256", hash: "SHA-256" };
  const pkcs8 = Uint8Array.fromBase64(env.WEATHERKIT_PRIVATE_KEY.replace(/-----[^-]+-----|\s/g, ""));
  const key = await crypto.subtle.importKey("pkcs8", pkcs8, algorithm, false, ["sign"]);

  const now = Math.floor(Date.now() / 1000);
  const header = {
    alg: "ES256",
    kid: env.WEATHERKIT_KEY_ID,
    id: `${env.WEATHERKIT_TEAM_ID}.${env.WEATHERKIT_SERVICE_ID}`,
  };
  const claims = {
    iss: env.WEATHERKIT_TEAM_ID,
    iat: now,
    exp: now + 300,
    sub: env.WEATHERKIT_SERVICE_ID,
  };
  const payload = `${encodeJson(header)}.${encodeJson(claims)}`;
  const signature = await crypto.subtle.sign(algorithm, key, new TextEncoder().encode(payload));
  return `${payload}.${base64url(signature)}`;
}

export async function fetchForecast(env) {
  const missing = SECRETS.filter((name) => !env[name]);
  if (missing.length > 0) throw new Error(`Not configured: ${missing.join(", ")}`);

  const query = new URLSearchParams({
    dataSets: "forecastHourly",
    timezone: "Europe/Berlin",
    hourlyEnd: new Date(Date.now() + FORECAST_DAYS * 86_400_000).toISOString().replace(/\.\d+/, ""),
  });
  const response = await fetch(`https://weatherkit.apple.com/api/v1/weather/en/${COLOGNE}?${query}`, {
    headers: { Authorization: `Bearer ${await signToken(env)}` },
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`WeatherKit responded with ${response.status}`);

  const { forecastHourly } = await response.json();
  return forecastHourly.hours.map((hour) => ({
    time: hour.forecastStart,
    condition: hour.conditionCode,
    temperature: hour.temperature,
    rain: hour.precipitationChance,
    daylight: hour.daylight,
  }));
}

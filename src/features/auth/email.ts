const localSite = "http://127.0.0.1:3000";
const localApi = "http://127.0.0.1:54321";
export const resendSeconds = 60;

function origin(value?: string) {
  if (!value || !URL.canParse(value)) return null;
  const url = new URL(value);
  return value === url.origin || value === url.origin + "/" ? url : null;
}

function hosted(url: URL) {
  return (
    url.protocol === "https:" &&
    /\.[a-z]{2,}$/i.test(url.hostname) &&
    !/\.(localhost|local|internal)\.?$/i.test(url.hostname)
  );
}

export function confirmationSettings(siteValue?: string, apiValue?: string, trialMode?: string) {
  const site = origin(siteValue);
  const api = origin(apiValue);
  if (!site || !api) return null;
  const local = site.origin === localSite && api.origin === localApi;
  const hostedTrial = trialMode === "1" &&
    site.origin === "http://127.0.0.1:3001" &&
    api.origin === "https://xqvitfezdqsaaqgfyzmz.supabase.co";
  if (!local && !hostedTrial && !(hosted(site) && hosted(api))) return null;
  return {
    callback: new URL("/auth/callback", site).href,
    mailpit: local ? "http://127.0.0.1:54324" : undefined,
  };
}

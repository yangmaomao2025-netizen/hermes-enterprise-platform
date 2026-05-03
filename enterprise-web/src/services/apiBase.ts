const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '::1']);

function isLoopbackHost(hostname: string) {
  return LOOPBACK_HOSTS.has((hostname || '').trim().toLowerCase());
}

function isPrivateIpv4Host(hostname: string) {
  const normalized = (hostname || '').trim();
  if (!normalized) {
    return false;
  }
  if (normalized.startsWith('10.')) {
    return true;
  }
  if (normalized.startsWith('192.168.')) {
    return true;
  }
  const match = normalized.match(/^172\.(\d{1,3})\./);
  if (!match) {
    return false;
  }
  const secondOctet = Number(match[1]);
  return secondOctet >= 16 && secondOctet <= 31;
}

function shouldPreferSameOrigin(currentHost: string, configuredHost: string) {
  if (!currentHost || !configuredHost) {
    return false;
  }
  if (isLoopbackHost(currentHost) && isLoopbackHost(configuredHost)) {
    return false;
  }
  if (currentHost === configuredHost) {
    return false;
  }
  return isLoopbackHost(currentHost) || isPrivateIpv4Host(currentHost);
}

export function resolveApiBase(...candidates: Array<string | undefined>) {
  const configuredBase = candidates.find((item) => (item || '').trim())?.trim() || '';
  if (!configuredBase || typeof window === 'undefined') {
    return configuredBase;
  }

  try {
    const resolvedUrl = new URL(configuredBase, window.location.origin);
    const currentHost = window.location.hostname || '';
    const configuredHost = resolvedUrl.hostname || '';
    if (isLoopbackHost(configuredHost) && !isLoopbackHost(currentHost)) {
      return '';
    }
    if (shouldPreferSameOrigin(currentHost, configuredHost)) {
      return '';
    }
  } catch {
    return configuredBase;
  }

  return configuredBase;
}

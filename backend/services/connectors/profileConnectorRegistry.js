import githubConnector from './githubConnector.js';
import codeforcesConnector from './codeforcesConnector.js';
import leetcodeConnector from './leetcodeConnector.js';
import codechefConnector from './codechefConnector.js';
import geeksforgeeksConnector from './geeksforgeeksConnector.js';
import hackerrankConnector from './hackerrankConnector.js';
import { PLATFORM_SPECS, ConnectorError } from './profileConnectorBase.js';

const connectors = {
  github: githubConnector,
  codeforces: codeforcesConnector,
  leetcode: leetcodeConnector,
  codechef: codechefConnector,
  geeksforgeeks: geeksforgeeksConnector,
  hackerrank: hackerrankConnector,
};

let overrideConnectors = null;

export function setConnectorOverrides(mapOrNull) {
  overrideConnectors = mapOrNull || null;
}

export function getConnector(platform) {
  const active = overrideConnectors || connectors;
  return active[platform] || null;
}

export function getPlatformSpec(platform) {
  return PLATFORM_SPECS[platform] || null;
}

export function getAllPlatformSpecs() {
  return Object.values(PLATFORM_SPECS);
}

export async function fetchPlatformMetrics(platform, handle) {
  const spec = getPlatformSpec(platform);
  if (!spec) {
    throw new ConnectorError('INVALID_INPUT', `Unsupported platform "${platform}"`, 400);
  }
  if (spec.linkOnly) {
    return null;
  }
  const connector = getConnector(platform);
  if (!connector) {
    throw new ConnectorError('UNAVAILABLE', `No connector registered for "${platform}".`, 503);
  }
  return connector.fetchMetrics(handle);
}

export default {
  getConnector,
  getPlatformSpec,
  getAllPlatformSpecs,
  fetchPlatformMetrics,
  setConnectorOverrides,
};


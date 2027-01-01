import type { TestResult } from "../types/test";
import { getToken } from "./auth";
import { API_BASE_URL } from "./config";

const API_URL = `${API_BASE_URL}/test-results`;

const inFlightGetRequests = new Map<string, Promise<any>>();

function deduplicatedGet(url: string) {
  const token = getToken();

  if (!token) {
    return authenticatedRequest(url);
  }

  const key = `${token}:${url}`;
  const existingRequest = inFlightGetRequests.get(key);

  if (existingRequest) {
    return existingRequest;
  }

  const request = authenticatedRequest(url);
  inFlightGetRequests.set(key, request);

  request.finally(() => {
    if (inFlightGetRequests.get(key) === request) {
      inFlightGetRequests.delete(key);
    }
  }).catch(() => {});

  return request;
}

async function authenticatedRequest(
  url: string,
  options: RequestInit = {},
) {
  const token = getToken();

  if (!token) {
    throw new Error("Please log in to continue.");
  }

  let response: Response;

    try {
    response = await fetch(url, {
      ...options,
      signal: options.signal ?? AbortSignal.timeout(15000),
      headers: {
        ...options.headers,
        Authorization: `Bearer ${token}`,
      },
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") {
      console.error("Test Results API Timeout:", { url, error });
      throw new Error("Request timed out. Please try again.");
    }

    console.error("Test Results API Network Error:", { url, error });
    throw new Error("Something went wrong. Please try again in a moment.");
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Your session has expired. Please log in again.");
    }

    throw new Error(
      data?.message || `Request failed with status ${response.status}.`,
    );
  }

  return data;
}

export async function saveTestResult(result: TestResult) {
  return authenticatedRequest(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(result),
  });
}

export async function getTestResult(testId: string) {
  return deduplicatedGet(
    `${API_URL}/${encodeURIComponent(testId)}`,
  );
}

export async function getTestHistory() {
  return deduplicatedGet(API_URL);
}

export async function getTestHistorySummary() {
  return deduplicatedGet(`${API_URL}?summary=true`);
}


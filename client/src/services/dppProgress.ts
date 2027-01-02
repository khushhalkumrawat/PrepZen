import { API_BASE_URL } from "./config";
import { getToken } from "./auth";

export interface DPPProgressData {
  answered: Record<number, string>;
  correct: number[];
}

interface DPPResponse {
  success: boolean;
  progress?: DPPProgressData;
  message?: string;
}

const EMPTY_PROGRESS: DPPProgressData = {
  answered: {},
  correct: [],
};

const STORAGE_KEY = "jee-compass-dpp-progress";

const FRIENDLY_ERROR = "Something went wrong. Please try again.";

// Local storage helpers for logged-out users
function getLocalProgress(): DPPProgressData {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (!stored) {
      return EMPTY_PROGRESS;
    }

    const progress = JSON.parse(stored) as DPPProgressData;

    return {
      answered: progress.answered ?? {},
      correct: progress.correct ?? [],
    };
  } catch (error) {
    console.error("Unable to read local DPP progress:", error);
    return EMPTY_PROGRESS;
  }
}

function saveLocalProgress(progress: DPPProgressData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
}

async function readResponse(response: Response): Promise<DPPResponse> {
  const contentType = response.headers.get("content-type") || "";

  if (!contentType.includes("application/json")) {
    throw new Error(FRIENDLY_ERROR);
  }

  const data = (await response.json()) as DPPResponse;

  if (!response.ok || !data.success) {
    throw new Error(FRIENDLY_ERROR);
  }

  return data;
}

function getAuthHeaders(): HeadersInit {
  const token = getToken();

  if (!token) {
    throw new Error("Please log in again to access your progress.");
  }

  return {
    Authorization: `Bearer ${token}`,
  };
}

export async function fetchDPPProgress(): Promise<DPPProgressData> {
  // Logged-out users use browser storage.
  if (!getToken()) {
    return getLocalProgress();
  }

  // Logged-in users use the backend.
  try {
    const response = await fetch(`${API_BASE_URL}/dpp-progress`, {
      headers: getAuthHeaders(),
    });

    const data = await readResponse(response);

    return data.progress ?? EMPTY_PROGRESS;
  } catch (error) {
    console.error("Unable to fetch DPP progress:", error);
    throw new Error(FRIENDLY_ERROR);
  }
}

export async function saveDPPProgress(
  progress: DPPProgressData,
): Promise<void> {
  // Logged-out users save progress locally.
  if (!getToken()) {
    saveLocalProgress(progress);
    return;
  }

  // Logged-in users save progress to the backend.
  try {
    const response = await fetch(`${API_BASE_URL}/dpp-progress`, {
      method: "PUT",
      headers: {
        ...getAuthHeaders(),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(progress),
    });

    await readResponse(response);
  } catch (error) {
    console.error("Unable to save DPP progress:", error);
    throw new Error(FRIENDLY_ERROR);
  }
}
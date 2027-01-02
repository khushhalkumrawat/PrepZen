import { API_BASE_URL } from "./config";

export interface Student {
  id: string;
  name: string;
  email: string;
  role: "student" | "admin";
}

interface AuthResponse {
  success: boolean;
  token?: string;
  student?: Student;
  message?: string;
}

const API_URL = `${API_BASE_URL}/auth`;
const TOKEN_KEY = "jee_compass_token";

const VERIFICATION_CACHE_TIME = 30_000;

let verificationCache: {
  token: string;
  student: Student;
  verifiedAt: number;
} | null = null;

let verificationRequest: {
  token: string;
  promise: Promise<Student>;
} | null = null;

function clearVerificationCache() {
  verificationCache = null;
  verificationRequest = null;
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStudent(): Student | null {
  const savedStudent = localStorage.getItem("jee_compass_student");

  if (!savedStudent) return null;

  try {
    return JSON.parse(savedStudent) as Student;
  } catch {
    localStorage.removeItem("jee_compass_student");
    return null;
  }
}

export function logout(): void {
  clearVerificationCache();
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem("jee_compass_student");
}

async function authRequest(
  endpoint: string,
  payload: Record<string, string>,
): Promise<{ token: string; student: Student }> {
  let response: Response;

  try {
    response = await fetch(`${API_URL}/${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error(
      "Cannot connect to the server. Check your backend connection.",
    );
  }

  let data: AuthResponse;

  try {
    data = (await response.json()) as AuthResponse;
  } catch {
    throw new Error("The server returned an invalid response.");
  }

  if (!response.ok || !data.success || !data.token || !data.student) {
    throw new Error(data.message || "Authentication failed.");
  }
  clearVerificationCache();
  localStorage.setItem(TOKEN_KEY, data.token);
  localStorage.setItem("jee_compass_student", JSON.stringify(data.student));

  return {
    token: data.token,
    student: data.student,
  };
}

export function registerStudent(name: string, email: string, password: string) {
  return authRequest("register", { name, email, password });
}

export function loginStudent(email: string, password: string) {
  return authRequest("login", { email, password });
}

export async function fetchCurrentStudent(): Promise<Student> {
  const token = getToken();

  if (!token) {
    clearVerificationCache();
    throw new Error("Please log in to continue.");
  }

  // Reuse recently verified session.
  if (
    verificationCache &&
    verificationCache.token === token &&
    Date.now() - verificationCache.verifiedAt < VERIFICATION_CACHE_TIME
  ) {
    return verificationCache.student;
  }

  // Reuse an ongoing verification request.
  if (verificationRequest?.token === token) {
    return verificationRequest.promise;
  }

  const request = (async (): Promise<Student> => {
    let response: Response;

    try {
      response = await fetch(`${API_URL}/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
    } catch {
      throw new Error("Cannot connect to the server. Please try again.");
    }

    let data: {
      success: boolean;
      student?: Student;
      message?: string;
    };

    try {
      data = await response.json();
    } catch {
      throw new Error("The server returned an invalid response.");
    }

    if (!response.ok || !data.success || !data.student) {
      if (response.status === 401 && getToken() === token) {
        logout();
      }

      throw new Error(data.message || "Unable to verify your session.");
    }

    // Prevent an old request from restoring a logged-out session.
    if (getToken() !== token) {
      throw new Error("Your session has changed. Please try again.");
    }

    localStorage.setItem(
      "jee_compass_student",
      JSON.stringify(data.student),
    );

    verificationCache = {
      token,
      student: data.student,
      verifiedAt: Date.now(),
    };

    return data.student;
  })();

  verificationRequest = { token, promise: request };

  try {
    return await request;
  } finally {
    if (verificationRequest?.promise === request) {
      verificationRequest = null;
    }
  }
}

export type Stack = "backend" | "frontend";
export type Level = "debug" | "info" | "warn" | "error" | "fatal";

export type BackendPackage = "cache" | "controller" | "cron_job" | "db" | "domain";
export type FrontendPackage = "api" | "component" | "hook" | "page" | "state" | "style";
export type CommonPackage = "auth" | "config" | "middleware" | "utils";

export type Package<S extends Stack> = S extends "backend"
  ? BackendPackage | CommonPackage
  : S extends "frontend"
  ? FrontendPackage | CommonPackage
  : never;

const API_URL = "http://4.224.186.213/evaluation-service/logs";

export async function Log<S extends Stack>(
  stack: S,
  level: Level,
  pkg: Package<S>,
  message: string
) {
  const dataToLog = {
    stack,
    level,
    package: pkg,
    message,
  };

  try {
    const token = typeof process !== 'undefined' ? process.env.API_TOKEN : '';
    
    let reqHeaders: Record<string, string> = {
      "Content-Type": "application/json",
    };

    if (token) {
      reqHeaders["Authorization"] = `Bearer ${token}`;
    }

    const res = await fetch(API_URL, {
      method: "POST",
      headers: reqHeaders,
      body: JSON.stringify(dataToLog),
    });

    if (!res.ok) {
      const err = await res.text();
      console.error(`[Logger] Failed! status: ${res.status}, err: ${err}`);
      return;
    }

    const json = await res.json();
    console.log(`[Logger] logged ok:`, json);
  } catch (err) {
    console.error(`[Logger] Network issue:`, err);
  }
}

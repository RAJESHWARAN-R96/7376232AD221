import { Log } from "./logging-middleware";

interface Notification {
  ID: string;
  Type: "Placement" | "Result" | "Event";
  Message: string;
  Timestamp: string;
}

const API_URL = "http://4.224.186.213/evaluation-service/notifications";

const weights: Record<string, number> = {
  "Placement": 3,
  "Result": 2,
  "Event": 1
};

async function fetchNotifs(): Promise<Notification[]> {
  try {
    const token = process.env.API_TOKEN;
    const reqHeaders: Record<string, string> = {};
    
    if (token) {
      reqHeaders["Authorization"] = `Bearer ${token}`;
    }

    const res = await fetch(API_URL, { headers: reqHeaders });
    
    if (!res.ok) {
      const err = await res.text();
      await Log("backend", "error", "api", `API call failed: ${res.status} - ${err}`);
      throw new Error(`Uh oh, got status ${res.status}: ${err}`);
    }

    const data = await res.json();
    await Log("backend", "info", "api", `Got ${data.notifications?.length || 0} items from api`);
    return data.notifications || [];
  } catch (e: any) {
    await Log("backend", "fatal", "api", `Fetch threw an error: ${e.message}`);
    console.error("Couldn't fetch notifications. Did you forget to set API_TOKEN?");
    return [];
  }
}

function extractTop10(notifs: Notification[]): Notification[] {
  const sorted = [...notifs].sort((a, b) => {
    const wA = weights[a.Type] || 0;
    const wB = weights[b.Type] || 0;

    if (wA !== wB) {
      return wB - wA;
    }

    const timeA = new Date(a.Timestamp).getTime();
    const timeB = new Date(b.Timestamp).getTime();
    return timeB - timeA;
  });

  return sorted.slice(0, 10);
}

async function run() {
  await Log("backend", "info", "utils", "Booting up Stage 1 script");

  const notifs = await fetchNotifs();
  
  if (!notifs.length) {
    console.log("No data to show right now.");
    return;
  }

  const top10 = extractTop10(notifs);

  console.log("--- TOP 10 IMPORTANT NOTIFS ---");
  console.table(top10);
  
  await Log("backend", "info", "utils", "Done with Stage 1");
}

if (require.main === module) {
  run().catch(console.error);
}

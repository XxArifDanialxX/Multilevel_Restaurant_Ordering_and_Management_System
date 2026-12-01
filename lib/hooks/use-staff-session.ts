import useSWR from "swr";

export type StaffSessionResponse = {
  staff: { id: number; name: string; role: string };
};

async function fetchStaffSession(url: string): Promise<StaffSessionResponse> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);
  try {
    const response = await fetch(url, { cache: "no-store", signal: controller.signal });
    if (!response.ok) throw new Error(`request_failed_${response.status}`);
    return (await response.json()) as StaffSessionResponse;
  } finally {
    clearTimeout(timeout);
  }
}

export function useStaffSession() {
  return useSWR<StaffSessionResponse>("/api/auth/me", fetchStaffSession, {
    revalidateOnMount: true,
    revalidateOnFocus: true,
    focusThrottleInterval: 0,
    dedupingInterval: 0,
    shouldRetryOnError: false,
  });
}

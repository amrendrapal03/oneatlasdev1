/*
 * Data files fetched after the page is on screen. Each is asked for once, however many parts of
 * the page want it, and a failed request can be tried again.
 */

const asked = new Map<string, Promise<unknown>>();

export function load<T>(url: string): Promise<T> {
  let answer = asked.get(url) as Promise<T> | undefined;
  if (!answer) {
    answer = fetch(url).then((response) => {
      if (!response.ok) throw new Error(`${url} answered ${response.status}`);
      return response.json() as Promise<T>;
    });
    answer.catch(() => asked.delete(url));
    asked.set(url, answer);
  }
  return answer;
}

/** Starts a request early and ignores the outcome. */
export const warm = (url: string) => void load(url).catch(() => undefined);

export const TESTED_URL = "/data/tested.json";
export const ALL_URL = "/data/all.json";

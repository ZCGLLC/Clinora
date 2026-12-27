import type { DemoStore } from "@/types";

export function findOperation(store: DemoStore, userId: string, key: string) {
  return (store.operations ?? []).find((item) => item.userId === userId && item.key === key);
}

export function recordOperation(store: DemoStore, userId: string, key: string | undefined, id?: string): void {
  if (!key || key.length > 200) return;
  const list = (store.operations ?? []).filter((item) => !(item.userId === userId && item.key === key));
  list.push({ key, userId, id, createdAt: new Date().toISOString() });
  store.operations = list.slice(-1000);
}

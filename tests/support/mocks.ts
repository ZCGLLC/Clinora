import { AsyncLocalStorage } from "node:async_hooks";

type Jar = Map<string, string>;
const jars = new AsyncLocalStorage<Jar>();

export class Browser {
  jar: Jar = new Map();
  run<T>(fn: () => Promise<T>): Promise<T> {
    return jars.run(this.jar, fn);
  }
}

function jar(): Jar {
  const current = jars.getStore();
  if (!current) throw new Error("No test browser is active.");
  return current;
}

export const nextHeaders = {
  cookies: async () => {
    const current = jar();
    return {
      get: (name: string) => (current.has(name) ? { name, value: current.get(name)! } : undefined),
      set: (name: string, value: string) => void current.set(name, value),
      delete: (name: string) => void current.delete(name),
    };
  },
  headers: async () => new Headers({ host: "localhost:3000" }),
};

export const nextNavigation = {
  redirect: (to: string) => {
    throw new Error(`REDIRECT:${to}`);
  },
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
  useRouter: () => ({ refresh() {}, push() {}, replace() {} }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
};

export const nextCache = { revalidatePath() {}, revalidateTag() {} };


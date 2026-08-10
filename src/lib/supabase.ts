import { createBrowserClient } from "@supabase/ssr";
import { isDemoMode } from "@/lib/demo";

type QueryResult = { data: null; error: null };

function createQueryBuilder(): {
  select: (..._args: unknown[]) => ReturnType<typeof createQueryBuilder>;
  insert: (..._args: unknown[]) => ReturnType<typeof createQueryBuilder>;
  update: (..._args: unknown[]) => ReturnType<typeof createQueryBuilder>;
  upsert: (..._args: unknown[]) => ReturnType<typeof createQueryBuilder>;
  delete: (..._args: unknown[]) => ReturnType<typeof createQueryBuilder>;
  eq: (..._args: unknown[]) => ReturnType<typeof createQueryBuilder>;
  in: (..._args: unknown[]) => ReturnType<typeof createQueryBuilder>;
  order: (..._args: unknown[]) => ReturnType<typeof createQueryBuilder>;
  single: () => Promise<QueryResult>;
  then: (
    onfulfilled?: (value: QueryResult) => unknown,
    onrejected?: (reason: unknown) => unknown
  ) => Promise<unknown>;
} {
  const result: QueryResult = { data: null, error: null };
  const builder = {
    select: (..._args: unknown[]) => builder,
    insert: (..._args: unknown[]) => builder,
    update: (..._args: unknown[]) => builder,
    upsert: (..._args: unknown[]) => builder,
    delete: (..._args: unknown[]) => builder,
    eq: (..._args: unknown[]) => builder,
    in: (..._args: unknown[]) => builder,
    order: (..._args: unknown[]) => builder,
    single: () => Promise.resolve(result),
    then: (
      onfulfilled?: (value: QueryResult) => unknown,
      onrejected?: (reason: unknown) => unknown
    ) => Promise.resolve(result).then(onfulfilled, onrejected),
  };
  return builder;
}

function createDemoClient() {
  return {
    auth: {
      getUser: async () => ({ data: { user: null }, error: null }),
      signInWithPassword: async () => ({
        data: { user: null, session: null },
        error: { message: "Demo mode — Supabase login is disabled." },
      }),
      signUp: async () => ({
        data: { user: null, session: null },
        error: { message: "Demo mode — Supabase signup is disabled." },
      }),
      signOut: async () => ({ error: null }),
    },
    from: (_table: string) => createQueryBuilder(),
  };
}

export function createClient() {
  if (isDemoMode()) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return createDemoClient() as any;
  }
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

import type { Repository } from "@unorma/db";

export type GetRepository = () => Promise<Repository>;

export function lazyRepository(databaseUrl: string): GetRepository {
  let repository: Promise<Repository> | undefined;
  return () => {
    repository ??= import("@unorma/db").then((db) => db.createRepository(databaseUrl));
    return repository;
  };
}

import type { ApiTree } from "@/lib/api";

export type MobileTree = ApiTree & {
  location?: { name: string; label?: string | null } | null;
};

export type ActiveChip = { key: string; label: string };

export type Rentang = { v: string; label: string };

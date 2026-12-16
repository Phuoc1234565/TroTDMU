"use client";

import { createContext, useContext, useState, useSyncExternalStore } from "react";
import type { Amenity } from "@/features/search/filters";

export type CompareItem = {
  id: string;
  slug: string;
  title: string;
  area: string;
  rent_vnd: number;
  deposit_vnd: number | null;
  recurring_vnd: number | null;
  one_time_vnd: number | null;
  electricity_unit_vnd: number | null;
  water_unit_vnd: number | null;
  amenities: Amenity[];
  availability: "available" | "rented";
  is_demo: boolean;
};

const STORAGE_KEY = "trotdmu-compare";
const EVENT_NAME = "trotdmu-compare-change";
const MAX_COMPARE = 3;
const EMPTY_ITEMS: CompareItem[] = [];

let cachedRaw: string | null = null;
let cachedParsed: CompareItem[] = EMPTY_ITEMS;

function readStorage(): CompareItem[] {
  if (typeof window === "undefined") return EMPTY_ITEMS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_ITEMS;
      return cachedParsed;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      cachedParsed = EMPTY_ITEMS;
      return cachedParsed;
    }
    cachedParsed = parsed
      .filter((x): x is CompareItem => Boolean(x && typeof x.id === "string" && typeof x.slug === "string" && typeof x.title === "string"))
      .slice(0, MAX_COMPARE);
    return cachedParsed;
  } catch {
    cachedParsed = EMPTY_ITEMS;
    return cachedParsed;
  }
}

function writeStorage(items: CompareItem[]) {
  try {
    const raw = JSON.stringify(items.slice(0, MAX_COMPARE));
    window.localStorage.setItem(STORAGE_KEY, raw);
  } catch {
    // Ignore quota or storage restriction errors.
  }
  window.dispatchEvent(new Event(EVENT_NAME));
}

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(EVENT_NAME, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(EVENT_NAME, callback);
  };
}

function getServerSnapshot(): CompareItem[] {
  return EMPTY_ITEMS;
}

type CompareContextValue = {
  items: CompareItem[];
  has: (id: string) => boolean;
  toggle: (item: CompareItem) => "added" | "removed" | "full";
  remove: (id: string) => void;
  clear: () => void;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
};

const CompareContext = createContext<CompareContextValue | null>(null);

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const items = useSyncExternalStore(subscribe, readStorage, getServerSnapshot);
  const [isOpen, setIsOpen] = useState(false);

  const has = (id: string) => items.some((x) => x.id === id);

  const toggle = (item: CompareItem): "added" | "removed" | "full" => {
    if (items.some((x) => x.id === item.id)) {
      writeStorage(items.filter((x) => x.id !== item.id));
      return "removed";
    }
    if (items.length >= MAX_COMPARE) {
      setIsOpen(true);
      return "full";
    }
    writeStorage([...items, item]);
    return "added";
  };

  const remove = (id: string) => {
    const next = items.filter((x) => x.id !== id);
    writeStorage(next);
    if (next.length === 0) setIsOpen(false);
  };

  const clear = () => {
    writeStorage([]);
    setIsOpen(false);
  };

  return (
    <CompareContext.Provider value={{ items, has, toggle, remove, clear, isOpen, setIsOpen }}>
      {children}
    </CompareContext.Provider>
  );
}

export function useCompare() {
  return useContext(CompareContext);
}

"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Type } from "lucide-react";

const STORAGE_KEY = "trotdmu-font-scale";
const EVENT_NAME = "trotdmu-font-scale-change";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(EVENT_NAME, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(EVENT_NAME, callback);
  };
}

function getSnapshot(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "large";
  } catch {
    return false;
  }
}

function getServerSnapshot(): boolean {
  return false;
}

export function TextSizeToggle() {
  const isLarge = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    if (isLarge) {
      document.documentElement.dataset.fontScale = "large";
    } else {
      delete document.documentElement.dataset.fontScale;
    }
  }, [isLarge]);

  const toggle = () => {
    const next = !isLarge;
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? "large" : "normal");
    } catch {
      // Ignore storage failures in restricted contexts.
    }
    window.dispatchEvent(new Event(EVENT_NAME));
  };

  return (
    <button
      type="button"
      className="text-size-btn"
      aria-pressed={isLarge}
      title={isLarge ? "Đang bật chữ lớn — bấm để về cỡ bình thường" : "Bấm để phóng to chữ cho dễ đọc"}
      onClick={toggle}
    >
      <Type size={15} aria-hidden="true" />
      <span>{isLarge ? "Chữ lớn" : "Cỡ chữ"}</span>
    </button>
  );
}

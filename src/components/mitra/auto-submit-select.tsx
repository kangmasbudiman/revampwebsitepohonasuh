"use client";

import type { ComponentProps } from "react";

// <select> di dalam form GET yang langsung mengirim form saat diganti.
export default function AutoSubmitSelect(props: ComponentProps<"select">) {
  return <select {...props} onChange={(e) => e.currentTarget.form?.requestSubmit()} />;
}

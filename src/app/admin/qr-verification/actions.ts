"use server";

import { redirect } from "next/navigation";
import { lockScanner, unlockScanner } from "@/lib/scanner-auth";

export async function unlock(_: string, data: FormData) {
  const error = await unlockScanner(String(data.get("pin") || ""));
  if (error) return error;
  redirect("/admin/qr-verification");
}

export async function lock() {
  await lockScanner();
  redirect("/admin/qr-verification");
}

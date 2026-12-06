"use client";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
export function PrintRental() {
  return <Button variant="outline" className="tenant-print" onClick={() => window.print()}><Printer size={17} aria-hidden="true"/> In bảng hóa đơn</Button>;
}

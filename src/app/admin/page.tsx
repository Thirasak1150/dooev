import type { Metadata } from "next";
import { AdminDashboard } from "@/components/admin/AdminDashboard";

export const metadata: Metadata = {
  title: "Admin Panel — EV Charge LIFF",
  description: "ระบบหลังบ้านสำหรับดูข้อมูลลูกค้าและจัดการรุ่นรถ EV",
};

export default function AdminPage() {
  return <AdminDashboard />;
}

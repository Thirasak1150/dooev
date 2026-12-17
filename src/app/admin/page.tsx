import type { Metadata } from "next";
import { AdminDashboard } from "@/components/admin/AdminDashboard";

export const metadata: Metadata = {
  title: "DooEV Admin — ระบบหลังบ้านจัดการรถ EV และข้อมูลลูกค้า",
  description: "ระบบหลังบ้าน DooEV สำหรับดูข้อมูลลูกค้าและจัดการรุ่นรถ EV",
};

export default function AdminPage() {
  return <AdminDashboard />;
}

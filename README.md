# ⚡ DooEV — ระบบคำนวณค่าชาร์จรถไฟฟ้า & บันทึกประวัติผ่าน LINE LIFF

เว็บแอปสำหรับผู้ใช้รถยนต์ไฟฟ้า (EV) ภายใต้แบรนด์ **DooEV** ใช้งานผ่าน **LINE LIFF** พร้อมระบบหลังบ้าน **DooEV Admin Panel** ที่ช่วยแก้ปัญหา:
- ไม่รู้ว่าการชาร์จแต่ละครั้งต้องจ่ายประมาณกี่บาท
- ไม่มีประวัติการชาร์จและสถิติค่าไฟจริงต่อกิโลเมตร (บาท/กม.) สำหรับรถของตัวเอง

---

## ✨ ฟีเจอร์หลัก

### 1. หน้าแรกแนะนำบริการ (Public Landing Page — `/`)
- หน้าเว็บปกติสำหรับให้คนทั่วไปเข้ามาชมความสามารถของ **DooEV** พร้อมตัวทดลองคำนวณค่าชาร์จแบบเรียลไทม์จากคลังรถ EV จริงในฐานข้อมูล
- ปุ่มเข้าใช้งานแอป LINE LIFF (`/liff`) และหน้าหลังบ้าน (`/admin`)

### 2. สำหรับผู้ใช้รถ EV (LINE LIFF Web App — `/liff`)
- **เลือกรุ่นรถ EV ก่อนใช้งาน**: ค้นหาและกรองตามยี่ห้อ (มีรุ่นรถ EV ยอดนิยมในไทยให้เริ่มต้น 12 รุ่น เช่น BYD ATTO 3, Dolphin, SEAL, Tesla Model 3/Y, ORA Good Cat, MG4, Deepal S07, NETA V-II, AION Y Plus, Volvo EX30) พร้อมดึงขนาดแบตเตอรี่ (kWh) อัตโนมัติ และรองรับการเพิ่ม/สลับรถหลายคัน
- **คำนวณค่าชาร์จล่วงหน้า + บันทึกเลขไมล์**:
  - ระบุ `% แบตก่อนเริ่มชาร์จ`, `% แบตที่ต้องการ`, `ราคาค่าไฟของสถานี (บาท/kWh)` (มีปุ่มเลือกเรตสถานีในไทย เช่น บ้าน TOU Off-Peak, PEA Volta, PTT EV Station PluZ, EA Anywhere, Supercharger) และ `เลขไมล์ปัจจุบัน (กม.)`
  - คำนวณพลังงานที่ต้องเติม (`kWh`) และค่าชาร์จประมาณการ (`บาท`) แบบเรียลไทม์
- **LINE เด้งข้อความถามราคาที่จ่ายจริงอัตโนมัติ**:
  - หลังกดคำนวณและบันทึก ระบบจะส่ง **LINE Flex Message** ผ่าน LINE Messaging API ไปถามผู้ใช้ว่า *"ชาร์จเสร็จแล้ว ราคาที่จ่ายจริงคือกี่บาท?"*
  - ผู้ใช้สามารถกดปุ่มในแชท LINE เพื่อเปิด LIFF กรอกยอดจ่ายจริง **หรือพิมพ์ตัวเลขยอดเงิน (เช่น `285`) ตอบกลับในแชท LINE OA ได้ทันที** (ผ่าน `/api/line/webhook`)
  - ระบบคำนวณ **หน่วยไฟที่ใช้จริง (kWh)**, **ระยะทางที่วิ่งจากรอบก่อน (กม.)**, **ค่าไฟเฉลี่ยต่อกม. (บาท/กม.)** และ **อัตราสิ้นเปลือง (กม./kWh)** ให้อัตโนมัติ
- **ประวัติการชาร์จ & สถิติรวม**: ดูสรุปยอดจ่ายจริงสะสม, พลังงานรวม (kWh), ระยะทางรวม และค่าไฟเฉลี่ย `บาท/กม.` ของรถแต่ละคัน
- **Demo Mode ในตัว**: หากยังไม่ได้ใส่ `NEXT_PUBLIC_LIFF_ID` สามารถเปิดทดสอบทุกฟีเจอร์ (รวมถึงจำลองแชท LINE Flex Message และพิมพ์ตอบยอดจ่ายจริง) ได้ทันทีบนเบราว์เซอร์

### 3. สำหรับแอดมิน (Admin Panel — `/admin`)
- **ดูข้อมูลลูกค้า**: รายชื่อลูกค้า LINE, รถ EV ที่ใช้งาน, จำนวนรอบชาร์จ, ยอดจ่ายจริงสะสม, เฉลี่ย `บาท/กม.` พร้อมเปิดดูประวัติการชาร์จรายบุคคลได้ละเอียด
- **จัดการข้อมูลรถ EV & อัปโหลดรูป**: เพิ่ม / แก้ไข / ซ่อน / ลบ ยี่ห้อ รุ่น ขนาดแบตเตอรี่ (kWh) ระยะทางมาตรฐาน และ **อัปโหลดรูปรถ EV** (`JPG/PNG/WEBP/SVG` สูงสุด 5MB) ผ่านหน้าหลังบ้าน
- **ติดตามรายการชาร์จ & LINE Push Logs**: ดูรายการชาร์จล่าสุดและประวัติข้อความ LINE ที่ส่งออก/รับเข้าทั้งหมด

---

## 🛠 Tech Stack

- **Framework**: Next.js 16 (App Router) + React 19 + TypeScript
- **Styling**: Tailwind CSS v4 + `lucide-react` + Google Fonts (`Noto Sans Thai`, `Plus Jakarta Sans`)
- **Database**: SQLite (ใช้ `node:sqlite` ในตัว Node.js 24 — ไม่ต้องลง Database Server แยก, Auto-migrate และ Seed รุ่นรถ EV อัตโนมัติ)
- **LINE SDK & API**: `@line/liff` + LINE Messaging API (Push / Reply Flex Messages) + Webhook Signature Verification (HMAC-SHA256)

---

## 🚀 การติดตั้งและรันบนเครื่อง (Local Development)

> ต้องใช้ **Node.js 22.5+ / 24+** (รองรับ `node:sqlite`)

```bash
npm install
cp .env.example .env.local
npm run dev
```

เปิดใช้งานได้ที่:
- **หน้า Landing Page (เว็บปกติ)**: `http://localhost:3000`
- **หน้าผู้ใช้ (LINE LIFF)**: `http://localhost:3000/liff`
- **หน้าหลังบ้าน (Admin Panel)**: `http://localhost:3000/admin` (รหัสผ่านเริ่มต้น: `admin1234` แก้ได้ที่ `ADMIN_PASSWORD` ใน `.env.local`)

---

## 💬 การตั้งค่าเชื่อมต่อ LINE LIFF & LINE OA จริง

1. ไปที่ [LINE Developers Console](https://developers.line.biz/console/)
2. สร้าง **LINE Login Channel** → เพิ่ม **LIFF App**:
   - **Endpoint URL**: `https://your-domain.com/liff`
   - **Scope**: `profile`, `openid`
   - คัดลอก **LIFF ID** มาใส่ใน `NEXT_PUBLIC_LIFF_ID`
3. สร้าง/เลือก **Messaging API Channel** (ผูกกับ LINE OA เดียวกัน):
   - คัดลอก **Channel Access Token (long-lived)** มาใส่ใน `LINE_CHANNEL_ACCESS_TOKEN`
   - คัดลอก **Channel Secret** มาใส่ใน `LINE_CHANNEL_SECRET`
   - ตั้งค่า **Webhook URL** เป็น `https://your-domain.com/api/line/webhook` และเปิด **Use webhook**
4. ตั้งค่า `NEXT_PUBLIC_APP_URL=https://your-domain.com` และ `ADMIN_PASSWORD` ให้ปลอดภัยในไฟล์ `.env.local` หรือ Environment Variables บนเซิร์ฟเวอร์

---

## 📁 โครงสร้างโปรเจคหลัก

```text
src/
├── app/
│   ├── page.tsx                              # หน้า LINE LIFF ผู้ใช้
│   ├── admin/page.tsx                        # หน้า Admin Dashboard
│   └── api/
│       ├── cars/                             # CRUD รุ่นรถ EV + อัปโหลดรูป
│       ├── uploads/[filename]/               # เสิร์ฟรูปรถที่อัปโหลด
│       ├── users/sync & vehicles/            # ซิงค์ LINE Profile & รถของผู้ใช้
│       ├── sessions/ & [id]/actual/          # คำนวณชาร์จ + บันทึกยอดจ่ายจริง
│       ├── line/webhook/                     # LINE Webhook รับตัวเลขยอดจ่ายจริงจากแชท
│       └── admin/auth, overview, customers/  # API หลังบ้านแอดมิน
├── components/
│   ├── liff/                                 # UI หน้าผู้ใช้ (เลือกรถ, คำนวณ, ประวัติ, Modal)
│   └── admin/                                # UI หลังบ้าน (จัดการรถ, ดูข้อมูลลูกค้า)
└── lib/
    ├── db.ts                                 # SQLite schema, seed, queries & auto recalculation
    ├── ev-calc.ts                            # สูตรคำนวณ kWh, บาท, บาท/กม., กม./kWh
    ├── line.ts                               # LINE Push/Reply Flex Messages & HMAC verification
    ├── liff-client.ts                        # @line/liff SDK init พร้อม Demo fallback
    ├── admin-auth.ts                         # Cookie session auth สำหรับแอดมิน
    └── uploads.ts                            # ระบบอัปโหลดและจัดการไฟล์รูปรถ
```

import axios from "axios";
import CryptoJS from "crypto-js";
import { AUTH_EXPIRED_EVENT, clearToken, getToken } from "./auth";

/** Backend (hostel_backend) base, e.g. http://localhost:5000/api */
export const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api").replace(/\/+$/, "");
/** Same server without /api - used for uploaded files such as the student photo. */
export const API_ORIGIN = API_BASE.replace(/\/api$/, "");
// Passwords are AES-encrypted before they are sent. Must match PASSWORD_AES_KEY on the backend.
const PASSWORD_KEY = process.env.NEXT_PUBLIC_PASSWORD_KEY || "sonacassecretkey@2025";
const encryptPassword = (s: string) => CryptoJS.AES.encrypt(s, PASSWORD_KEY).toString();

export const fileUrl = (path?: string) => (path ? (/^https?:\/\//.test(path) ? path : `${API_ORIGIN}${path}`) : "");

const api = axios.create({ baseURL: API_BASE });

// Every call carries the token from localStorage as a Bearer header (no cookies).
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// A rejected token (expired, password changed, account made inactive) signs the student out.
api.interceptors.response.use(
  (res) => res,
  (error) => {
    const url = String(error?.config?.url || "");
    if (error?.response?.status === 401 && !url.includes("/hostel-students/login") && typeof window !== "undefined") {
      clearToken();
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }
    return Promise.reject(error);
  }
);

/** Friendly message out of an axios error. */
export function errMsg(e: any, fallback = "Something went wrong. Please try again."): string {
  if (e?.response?.data?.message) return String(e.response.data.message);
  if (e?.code === "ERR_NETWORK") return "Cannot reach the server. Check your internet connection.";
  return e?.message && !String(e.message).startsWith("Request failed") ? String(e.message) : fallback;
}

/* --------------------------------- types --------------------------------- */

export interface Allocation {
  block: string;
  room: string;
  floor: number | null;
  roomType: string;
  bedNo: number;
  since: string | null;
}

export interface Profile {
  id: string;
  studentCode: string;
  username: string;
  regNo: string;
  name: string;
  firstname: string;
  lastname: string;
  dob: string;
  gender: string;
  phone: string;
  email: string;
  college: string;
  program: string;
  year: string;
  academicYear: string;
  level: string;
  category: string;
  guardianName: string;
  guardianPhone: string;
  address: string;
  country: string;
  state: string;
  city: string;
  aadhaarMasked: string;
  studentPhoto: string;
  status: string;
  hostelId: string;
  hostelName: string;
  hostelType: string;
  allocation: Allocation | null;
  attendanceQr: string;
}

export interface FeePayment {
  id: string;
  feeId: string;
  year: string;
  amount: number;
  status: "pending" | "paid" | "failed";
  receiptNo: string;
  mode?: string;
  paymentId: string;
  orderId: string;
  paidAt: string | null;
  createdAt: string;
}

export interface FeeYear {
  feeId: string;
  year: string;
  academicYear: string;
  planName: string;
  category: string;
  sharing: string;
  accommodationFee: number;
  messFee: number;
  total: number;
  paid: number;
  balance: number;
  status: "paid" | "partial" | "unpaid";
  /** Online payment is allowed for every year that has a balance. */
  canPayOnline: boolean;
  payments: FeePayment[];
  pending: { orderId: string; amount: number; createdAt: string }[];
}

export interface FeesData {
  currentYear: string;
  academicYear: string;
  onlinePaymentEnabled: boolean;
  years: FeeYear[];
  totals: { total: number; paid: number; balance: number };
}

export interface Receipt {
  receiptNo: string;
  paidAt: string;
  amount: number;
  paymentId: string;
  orderId: string;
  mode: string;
  hostelName: string;
  studentName: string;
  studentCode: string;
  regNo: string;
  college: string;
  program: string;
  year: string;
  academicYear: string;
  planName: string;
  category: string;
  sharing: string;
  yearTotal: number | null;
}

export type ParentStatus = "not_sent" | "pending" | "approved" | "rejected";

/** What the parent sees on the approval page. */
export interface ParentLeave {
  student: string;
  regNo: string;
  from: string;
  to: string;
  reason: string;
  status: "pending" | "approved" | "rejected";
  parentStatus: ParentStatus;
}

export interface ParentLink { id: string }

export interface Leave {
  parentStatus: ParentStatus;
  id: string;
  from: string;
  to: string;
  reason: string;
  status: "pending" | "approved" | "rejected";
  remark: string;
  decidedAt: string | null;
  createdAt: string;
}

export interface PaymentOrder {
  orderId: string;
  key: string;
  amount: number;
  currency: string;
  prefill: { name: string; email: string; contact: string };
}

/* -------------------------------- requests -------------------------------- */

/** POST /hostel-students/login  ->  { token, user } */
export async function loginStudent(username: string, password: string): Promise<{ token: string }> {
  const res = await api.post("/hostel-students/login", {
    username: username.trim().toLowerCase(),
    password: encryptPassword(password),
  });
  if (!res.data?.token) throw new Error("Login failed");
  return { token: res.data.token };
}

export async function getProfile(): Promise<Profile> {
  return (await api.get("/hostel-portal/me")).data.data;
}

/** Sends text fields (and an optional photo file) as multipart. */
export async function updateProfile(form: FormData): Promise<Profile> {
  return (await api.put("/hostel-portal/me", form)).data.data;
}

/** Returns a fresh token - the old one stops working once the password changes. */
export async function changePassword(currentPassword: string, newPassword: string): Promise<string> {
  const res = await api.post("/hostel-portal/change-password", {
    currentPassword: encryptPassword(currentPassword),
    newPassword: encryptPassword(newPassword),
  });
  return res.data.token as string;
}

export async function sendResetOtp(email: string): Promise<void> {
  await api.post("/hostel-portal/forgot-password/send", { email: email.trim() });
}

export async function verifyResetOtp(email: string, otp: string): Promise<{ resetToken: string; username: string }> {
  return (await api.post("/hostel-portal/forgot-password/verify", { email: email.trim(), otp })).data;
}

export async function resetPassword(resetToken: string, newPassword: string, confirmPassword: string): Promise<void> {
  await api.post("/hostel-portal/forgot-password/reset", {
    resetToken,
    newPassword: encryptPassword(newPassword),
    confirmPassword: encryptPassword(confirmPassword),
  });
}

export async function getFees(): Promise<FeesData> {
  return (await api.get("/hostel-portal/fees")).data.data;
}

export async function createPayment(feeId: string, amount?: number): Promise<PaymentOrder> {
  return (await api.post("/hostel-portal/payments/create", { feeId, amount })).data.data;
}

export async function verifyPayment(body: {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}): Promise<FeePayment> {
  return (await api.post("/hostel-portal/payments/verify", body)).data.data;
}

/** Asks the server to check an unconfirmed order with Razorpay. */
export async function syncPayment(orderId: string): Promise<FeePayment> {
  return (await api.post("/hostel-portal/payments/sync", { orderId })).data.data;
}

export async function getReceipt(id: string): Promise<Receipt> {
  return (await api.get(`/hostel-portal/payments/${id}/receipt`)).data.data;
}

export async function viewParentLeave(link: ParentLink): Promise<ParentLeave> {
  return (await api.post("/hostel/leaves/parent/view", link)).data;
}

export async function decideParentLeave(link: ParentLink, status: "approved" | "rejected"): Promise<ParentLeave> {
  return (await api.post("/hostel/leaves/parent/decision", { ...link, status })).data;
}

export async function listLeaves(): Promise<Leave[]> {
  return (await api.get("/hostel-portal/leaves")).data.data;
}

export async function createLeave(body: { from: string; to: string; reason: string }): Promise<Leave> {
  return (await api.post("/hostel-portal/leaves", body)).data.data;
}

export async function cancelLeave(id: string): Promise<void> {
  await api.delete(`/hostel-portal/leaves/${id}`);
}

export interface AttendanceDay { date: string; sessions: Record<string, string>; present: number; total: number; percent: number; onLeave: boolean }
export interface MyAttendance { present: number; total: number; percent: number; days: AttendanceDay[] }

export async function getAttendance(): Promise<MyAttendance> {
  return (await api.get("/hostel-portal/attendance")).data.data;
}

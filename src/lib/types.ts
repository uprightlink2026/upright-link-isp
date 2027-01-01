export type AuthRole = "Admin" | "Moderator";

export interface AuthUser {
  id: string;
  name: string;
  username: string;
  email: string;
  role: AuthRole;
  isSuperAdmin?: boolean;
  active: boolean;
  createdAt: string;
  updatedAt?: string;
}

export type CustomerStatus =
  | "Active"
  | "Expired"
  | "Deactive"
  | "Disabled"
  | "Free"
  | "Pending"
  | "Left";

export type CustomerType = "Home" | "Corporate";
export type CableType = "Fiber Optic" | "Cat 6" | "Cat 5";
export type PaymentStatus = "Pending" | "Verified" | "Rejected";
export type PaymentMethod =
  | "bKash Send Money"
  | "Nagad Send Money"
  | "Rocket"
  | "Upay"
  | "TallyPay QR"
  | "SSLCommerz"
  | "ShurjoPay"
  | "UddoktaPay"
  | "Cash";

export type TicketCategory = "Problem" | "Connection" | "Info";
export type TicketStatus = "Open" | "Assigned" | "In Progress" | "Closed";
export type RequestStatus = "Pending" | "Scheduled" | "Approved" | "Rejected";

export interface PackagePlan {
  id: string;
  name: string;
  displayName: string;
  speedMbps: number;
  bdixSpeedMbps: number;
  cacheSpeedMbps: number;
  monthlyPrice: number;
  otcFee: number;
  type: CustomerType;
  popular?: boolean;
  tagline: string;
  taglineBn: string;
  features: string[];
  featuresBn: string[];
  staticIpAvailable: boolean;
  createdAt: string;
  subscriberCount?: number;
}

export interface Customer {
  id: string;
  cid: number;
  code: string;
  username: string;
  fullName: string;
  phone: string;
  email: string;
  address: string;
  buildingName: string;
  zone: string;
  boxName: string;
  packageId: string;
  packageName: string;
  monthlyFee: number;
  customerType: CustomerType;
  cableType: CableType;
  status: CustomerStatus;
  isOnline: boolean;
  isFreeClient: boolean;
  hasStaticIp: boolean;
  staticIp: string;
  hasRemoteAccess: boolean;
  assignedIp: string;
  macAddress: string;
  billingCycle: number;
  joiningDate: string;
  expiryDate: string;
  extendedDays: number;
  dueAmount: number;
  advanceAmount: number;
  permanentDiscount: number;
  downloadGb: number;
  uploadGb: number;
  onlineFor: string;
  lastLinkUp: string;
  lastSyncAt: string;
  technicianName: string;
  remarks: string;
}

export interface PaymentRecord {
  id: string;
  receiptNo: string;
  customerId: string;
  cid: number;
  customerCode: string;
  customerName: string;
  packageName: string;
  billMonth: string;
  amount: number;
  discount: number;
  method: PaymentMethod;
  trxId: string;
  collectedBy: string;
  description: string;
  source: "Quick Pay" | "Customer Portal" | "Admin Desk";
  status?: PaymentStatus;
  senderPhone?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  rejectionReason?: string;
  createdAt: string;
}

export interface ConnectionRequest {
  id: string;
  trackingCode: string;
  fullName: string;
  phone: string;
  email: string;
  customerType: CustomerType;
  packageId: string;
  packageName: string;
  monthlyFee: number;
  cableType: CableType;
  zone: string;
  buildingName: string;
  address: string;
  preferredSlot: string;
  note: string;
  status: RequestStatus;
  createdCustomerCode?: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  ticketCode: string;
  customerCode: string;
  customerName: string;
  phone: string;
  category: TicketCategory;
  issueCode: string;
  priority: "Low" | "Normal" | "High" | "Urgent";
  subject: string;
  description: string;
  status: TicketStatus;
  assignedTo: string;
  resolutionNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface SmsLogEntry {
  id: string;
  recipientCode: string;
  phone: string;
  message: string;
  smsType: "Expiry Reminder" | "Payment Receipt" | "Notice" | "Ticket Update";
  cost: number;
  status: "Sent" | "Delivered";
  createdAt: string;
}

export interface CoverageZone {
  id: string;
  name: string;
  nameBn: string;
  popName: string;
  availability: "Live Fiber" | "Expanding" | "Coming Soon";
  fiberReady: boolean;
  installTime: string;
  activeClients: number;
  landmarks: string;
}

export interface PaymentGatewaySetting {
  id: string;
  name: string;
  method: PaymentMethod;
  enabled: boolean;
  accountHint: string;
  color: string;
}

export interface CompanySettings {
  brandName: string;
  tagline: string;
  taglineBn: string;
  helpline: string;
  popContact: string;
  whatsapp: string;
  email: string;
  officeAddress: string;
  officeAddressBn: string;
  customerCodePrefix: string;
  popName: string;
  mikrotikHost: string;
  smsBalance: number;
  expiryReminderDays: number;
  minOnlineRecharge: number;
  captiveTitle: string;
  captiveDescription: string;
  gateways: PaymentGatewaySetting[];
}

export interface MonthlyGrowthPoint {
  month: string;
  activeClients: number;
  delta: number;
  color: string;
}

export interface DatabaseState {
  packages: PackagePlan[];
  customers: Customer[];
  payments: PaymentRecord[];
  requests: ConnectionRequest[];
  tickets: SupportTicket[];
  smsLogs: SmsLogEntry[];
  zones: CoverageZone[];
  growth: MonthlyGrowthPoint[];
  settings: CompanySettings;
}

export interface DashboardKPIs {
  totalClients: number;
  activeClients: number;
  expiredClients: number;
  deactiveClients: number;
  disabledClients: number;
  freeClients: number;
  leftClients: number;
  pendingClients: number;
  newThisMonth: number;
  onlineClients: number;
  offlineClients: number;
  monthlyBilled: number;
  monthlyCollected: number;
  monthlyDue: number;
  previousDue: number;
  totalDue: number;
  todayCollected: number;
  monthlyDiscount: number;
  collectionPercent: number;
  openTickets: number;
  pendingRequests: number;
  pendingPayments: number;
  pendingPaymentAmount: number;
  billedClientCount: number;
  receivedClientCount: number;
  duesClientCount: number;
}

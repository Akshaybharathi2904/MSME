export interface User {
  _id: string;
  name: string;
  email: string;
  role: 'owner' | 'accountant' | 'admin';
  avatar?: string;
  isActive: boolean;
  lastLogin?: string;
  createdAt: string;
}

export interface BusinessProfile {
  _id: string;
  user: string;
  businessName: string;
  businessType: string;
  industry: string;
  state: string;
  annualTurnover?: number;
  numberOfEmployees?: number;
  msmeCategory?: string;
  udyamNumber?: string;
  companyRegNumber?: string;
  dateOfEstablishment?: string;
  businessEmail?: string;
  city?: string;
  district?: string;
  pincode?: string;
  country?: string;
  natureOfBusiness?: string;
  businessDescription?: string;
  registrationNumber?: string;
  gstNumber?: string;
  panNumber?: string;
  address?: string;
  phone?: string;
  website?: string;
  isProfileComplete: boolean;
}

export interface Compliance {
  _id: string;
  title: string;
  description?: string;
  category: string;
  frequency?: string;
  governingBody?: string;
  filingLink?: string;
  status: 'pending' | 'in_progress' | 'completed' | 'overdue' | 'not_applicable';
  priority: 'low' | 'medium' | 'high' | 'critical';
  dueDate?: string;
  renewalDate?: string;
  completedDate?: string;
  assignedTo?: User;
  notes?: string;
  isCustom?: boolean;
  complianceRule?: { governingBody?: string; filingLink?: string };
  createdAt: string;
}

export interface ComplianceStats {
  total: number;
  completed: number;
  inProgress: number;
  pending: number;
  overdue: number;
  expiringSoon: number;
  percentage: number;
  monthlyData: Array<{ _id: { month: number; year: number }; count: number }>;
}

export interface Document {
  _id: string;
  title: string;
  category: string;
  fileUrl: string;
  fileName?: string;
  fileSize?: number;
  mimeType?: string;
  uploadDate: string;
  expiryDate?: string;
  issueDate?: string;
  renewalDate?: string;
  issuingAuthority?: string;
  documentNumber?: string;
  notes?: string;
  compliance?: string;
  verificationStatus?: 'pending' | 'verified' | 'rejected';
  aiExtracted?: boolean;
  createdAt: string;
}

export interface Notification {
  _id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  isGlobal: boolean;
  createdAt: string;
  actionUrl?: string;
}

export interface RegulatoryUpdate {
  _id: string;
  title: string;
  summary: string;
  content?: string;
  sector: string;
  category: string;
  source?: string;
  sourceUrl?: string;
  effectiveDate?: string;
  tags?: string[];
  createdAt: string;
}

export interface ComplianceRule {
  _id: string;
  title: string;
  description: string;
  category: string;
  applicableIndustries: string[];
  frequency: string;
  priority: string;
  penalty?: string;
  governingBody?: string;
  filingLink?: string;
  isActive: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
}

export interface PaginatedResponse<T> {
  success: boolean;
  total: number;
  page: number;
  pages: number;
  data: T[];
}

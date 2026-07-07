export type UserRole = 'citizen' | 'official' | 'representative';

export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
  department?: string; // For officials, e.g., 'Sanitation', 'Roads & Public Works'
  createdAt: number;
}

export type ComplaintStatus = 'pending' | 'assigned' | 'in_progress' | 'resolved_pending_approval' | 'resolved' | 'closed';

export interface LocationData {
  latitude: number;
  longitude: number;
  address?: string;
  ward?: string;
}

export interface AIAnalysis {
  summary: string;
  category: string; // e.g., 'Roads & Infrastructure', 'Sanitation & Waste', 'Water Supply', 'Electricity & Power', 'Public Health'
  urgency: number; // Scale of 1 to 10
  departmentRecommendation: string;
  keywords: string[];
}

export interface Complaint {
  id: string; // complaint_id
  citizenId: string;
  citizenName: string;
  title: string;
  description: string;
  department: string;
  priority: 'low' | 'medium' | 'high';
  status: ComplaintStatus;
  location: LocationData;
  imageUrl?: string; // before photo base64 or URL
  audioUrl?: string; // base64 or URL
  isAudio?: boolean;
  originalTranscription?: string;
  detectedLanguage?: string;
  createdAt: number;
  updatedAt: number;
  aiAnalysis?: AIAnalysis;
  
  // Workflow fields matching database schema
  assigned_officer?: string;
  representative_id?: string;
  representative_status?: 'pending' | 'approved' | 'rejected';
  representative_remarks?: string;
  completion_photo?: string; // after photo
  completion_report?: string; // after report/remarks
  citizen_feedback?: string;
  citizen_rating?: number;
  feedback?: { // backward-compatibility
    rating: number;
    comment: string;
    createdAt: number;
  };
}

export interface RepresentativeApproval {
  id: string; // approval_id
  complaint_id: string;
  representative_id: string;
  status: 'approved' | 'rejected';
  remarks: string;
  approved_at: number;
}

export interface ConstituencyStats {
  total: number;
  pending: number;
  assigned: number;
  inProgress: number;
  resolved: number;
  categoryBreakdown: Record<string, number>;
  urgencyAverage: number;
  monthlyTrend: { month: string; count: number }[];
  departmentPerformance: { department: string; load: number; solved: number }[];
}

export interface AIReport {
  id: string;
  representativeId: string;
  generatedAt: number;
  title: string;
  content: string; // Markdown summary of constituency briefs
}

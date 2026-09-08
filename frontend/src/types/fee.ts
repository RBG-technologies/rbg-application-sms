export type FeeType = 'COURSE_FEE' | 'JOB_GUARANTEE_FEE' | 'OTHER_FEE';

export type FeeStatus = 'PENDING' | 'PARTIALLY_PAID' | 'PAID' | 'OVERDUE' | 'WAIVED' | 'CANCELLED';

export type InstallmentStatus = 'PENDING' | 'PARTIALLY_PAID' | 'PAID' | 'OVERDUE';

export type PaymentMethod = 'CASH' | 'UPI' | 'BANK_TRANSFER' | 'CARD' | 'CHEQUE' | 'OTHER';

export type PaymentStatus = 'SUCCESS' | 'VOIDED' | 'REVERSED';

export interface FeeInstallment {
  id: number;
  studentFeeId: number;
  installmentNumber: number;
  dueDate: string;
  amount: number;
  paidAmount: number;
  balance: number;
  status: InstallmentStatus;
  createdAt: string;
  updatedAt: string;
}

export interface StudentFee {
  id: number;
  studentId: number;
  studentRbgId: string;
  studentName: string;
  studentEmail?: string;
  studentPhone?: string;
  courseId?: number;
  courseName?: string;
  batchId?: number;
  batchName?: string;
  feeType: FeeType;
  description?: string;
  originalAmount: number;
  discountAmount: number;
  finalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  dueDate?: string;
  status: FeeStatus;
  installments?: FeeInstallment[];
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
}

export interface StudentFeeSummary {
  id: number;
  feeType: FeeType;
  description?: string;
  originalAmount: number;
  discountAmount: number;
  finalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  dueDate?: string;
  status: FeeStatus;
}

export interface StudentFeeProfile {
  studentId: number;
  studentRbgId: string;
  studentName: string;
  courseName?: string;
  batchName?: string;
  isJobGuaranteeActive: boolean;
  totalFees: number;
  totalPaid: number;
  totalBalance: number;
  overallStatus: FeeStatus;
  fees: StudentFeeSummary[];
}

export interface PaymentReceipt {
  receiptNumber: string;
  paymentId: number;
  studentFeeId: number;
  studentId: number;
  studentRbgId: string;
  studentName: string;
  courseName?: string;
  batchName?: string;
  feeType: FeeType;
  feeDescription?: string;
  paymentDate: string;
  paymentMethod: PaymentMethod;
  transactionReference?: string;
  amountPaid: number;
  previousBalance: number;
  remainingBalance: number;
  remarks?: string;
  collectedBy: string;
  createdAt: string;
  status: PaymentStatus;
}

export interface PaymentItem {
  id: number;
  studentFeeId: number;
  studentId: number;
  studentRbgId: string;
  studentName: string;
  feeType: FeeType;
  courseName?: string;
  batchName?: string;
  receiptNumber: string;
  paymentDate: string;
  amount: number;
  paymentMethod: PaymentMethod;
  transactionReference?: string;
  previousBalance: number;
  remainingBalance: number;
  remarks?: string;
  status: PaymentStatus;
  voidReason?: string;
  voidedAt?: string;
  voidedBy?: string;
  createdAt: string;
  createdBy?: string;
}

export interface CreateInstallmentItem {
  installmentNumber: number;
  dueDate: string;
  amount: number;
}

export interface CreateStudentFeeRequest {
  studentId: number;
  courseId?: number;
  batchId?: number;
  feeType: FeeType;
  description?: string;
  originalAmount: number;
  discountAmount?: number;
  dueDate?: string;
  installments?: CreateInstallmentItem[];
}

export interface UpdateStudentFeeRequest {
  description?: string;
  dueDate?: string;
  status?: FeeStatus;
}

export interface BatchAssignFeeRequest {
  batchId: number;
  courseId?: number;
  feeType: FeeType;
  description?: string;
  originalAmount: number;
  discountAmount?: number;
  dueDate?: string;
  installments?: CreateInstallmentItem[];
}

export interface RecordPaymentRequest {
  studentFeeId: number;
  amount: number;
  paymentDate: string;
  paymentMethod: PaymentMethod;
  transactionReference?: string;
  remarks?: string;
}

export interface VoidPaymentRequest {
  reason: string;
}

export interface BatchFinancialSummary {
  batchId: number;
  batchName: string;
  courseName: string;
  totalStudents: number;
  totalFees: number;
  collectedAmount: number;
  outstandingAmount: number;
  paidStudentsCount: number;
  partiallyPaidStudentsCount: number;
  unpaidStudentsCount: number;
}

export interface CourseFinancialSummary {
  courseId: number;
  courseName: string;
  totalStudents: number;
  totalFees: number;
  collectedAmount: number;
  outstandingAmount: number;
}

export interface JobGuaranteeFinancialSummary {
  enrolledStudentsCount: number;
  totalFees: number;
  collectedAmount: number;
  outstandingAmount: number;
  paidStudentsCount: number;
  partiallyPaidStudentsCount: number;
  unpaidStudentsCount: number;
}

export interface SystemFeeDashboard {
  totalFees: number;
  totalCollected: number;
  totalOutstanding: number;
  totalOverdue: number;
  totalStudentsWithFees: number;
  fullyPaidStudentsCount: number;
  partiallyPaidStudentsCount: number;
  unpaidStudentsCount: number;
}

export type QuestionType =
  | 'MCQ_SINGLE'
  | 'MCQ_MULTIPLE'
  | 'TRUE_FALSE'
  | 'SHORT_ANSWER'
  | 'DESCRIPTIVE';

export type QuestionDifficulty = 'EASY' | 'MEDIUM' | 'HARD';

export type QuestionStatus = 'ACTIVE' | 'INACTIVE';

export type OnlineExamStatus =
  | 'DRAFT'
  | 'PUBLISHED'
  | 'ACTIVE'
  | 'CLOSED'
  | 'RESULT_PUBLISHED'
  | 'CANCELLED';

export type OnlineExamType =
  | 'TOPIC_TEST'
  | 'WEEKLY_TEST'
  | 'MONTHLY_TEST'
  | 'MOCK_TEST'
  | 'SUBJECT_TEST'
  | 'FINAL_ASSESSMENT'
  | 'COURSE_COMPLETION'
  | 'PRACTICAL_ASSESSMENT';

export type AttemptStatus =
  | 'IN_PROGRESS'
  | 'SUBMITTED'
  | 'AUTO_SUBMITTED'
  | 'EVALUATED';

export type AttemptResult = 'PASS' | 'FAIL' | 'PENDING';

export interface QuestionOption {
  id?: number;
  optionLabel: string;
  optionText: string;
  isCorrect: boolean;
  sortOrder: number;
}

export interface QuestionOptionStudent {
  id: number;
  optionLabel: string;
  optionText: string;
  sortOrder: number;
}

export interface Question {
  id: number;
  courseId: number;
  courseName?: string;
  subject: string;
  topic: string;
  questionType: QuestionType;
  questionText: string;
  difficulty: QuestionDifficulty;
  marks: number;
  explanation?: string;
  evaluationGuide?: string;
  status: QuestionStatus;
  options: QuestionOption[];
  createdAt?: string;
  updatedAt?: string;
}

export interface QuestionStudent {
  id: number;
  sortOrder: number;
  subject: string;
  topic: string;
  questionType: QuestionType;
  questionText: string;
  difficulty: QuestionDifficulty;
  marks: number;
  options: QuestionOptionStudent[];
}

export interface CreateQuestionRequest {
  courseId: number;
  subject: string;
  topic: string;
  questionType: QuestionType;
  questionText: string;
  difficulty?: QuestionDifficulty;
  marks: number;
  explanation?: string;
  evaluationGuide?: string;
  options: {
    optionLabel: string;
    optionText: string;
    isCorrect: boolean;
    sortOrder?: number;
  }[];
}

export interface UpdateQuestionRequest {
  courseId: number;
  subject: string;
  topic: string;
  questionType: QuestionType;
  questionText: string;
  difficulty?: QuestionDifficulty;
  marks: number;
  explanation?: string;
  evaluationGuide?: string;
  status?: QuestionStatus;
  options: {
    optionLabel: string;
    optionText: string;
    isCorrect: boolean;
    sortOrder?: number;
  }[];
}

export interface ExamQuestionItem {
  id: number;
  questionId: number;
  sortOrder: number;
  marks: number;
  subject: string;
  topic: string;
  questionType: QuestionType;
  questionText: string;
  difficulty: QuestionDifficulty;
  explanation?: string;
  evaluationGuide?: string;
  options: QuestionOption[];
}

export interface OnlineExam {
  id: number;
  examName: string;
  examType: OnlineExamType;
  courseId: number;
  courseName?: string;
  batchId: number;
  batchNumber?: string;
  batchName?: string;
  subject?: string;
  description?: string;
  examDate: string;
  startDatetime?: string;
  endDatetime?: string;
  durationMinutes: number;
  maxMarks: number;
  passingMarks: number;
  status: OnlineExamStatus;
  totalQuestions: number;
  questions?: ExamQuestionItem[];
  createdAt?: string;
  updatedAt?: string;
}

export interface OnlineExamSummary {
  id: number;
  examName: string;
  examType: OnlineExamType;
  courseId: number;
  courseName: string;
  batchId: number;
  batchNumber: string;
  batchName: string;
  subject?: string;
  examDate: string;
  durationMinutes: number;
  maxMarks: number;
  passingMarks: number;
  status: OnlineExamStatus;
  totalQuestions: number;
  totalAssigned?: number;
  totalAttempts?: number;
  submittedCount?: number;
  createdAt?: string;
}

export interface CreateOnlineExamRequest {
  examName: string;
  examType: OnlineExamType;
  courseId: number;
  batchId: number;
  subject?: string;
  description?: string;
  examDate: string;
  startDatetime?: string;
  endDatetime?: string;
  durationMinutes: number;
  passingMarks?: number;
}

export interface UpdateOnlineExamRequest {
  examName: string;
  examType?: OnlineExamType;
  courseId: number;
  batchId: number;
  subject?: string;
  description?: string;
  examDate: string;
  startDatetime?: string;
  endDatetime?: string;
  durationMinutes: number;
  passingMarks?: number;
  status?: OnlineExamStatus;
}

export interface StudentAvailableExam {
  examId: number;
  examName: string;
  examType: OnlineExamType;
  courseName: string;
  batchNumber: string;
  subject?: string;
  description?: string;
  examDate: string;
  durationMinutes: number;
  maxMarks: number;
  passingMarks: number;
  totalQuestions: number;
  examStatus: OnlineExamStatus;
  attemptId?: number;
  attemptStatus?: AttemptStatus;
  startedAt?: string;
  expiresAt?: string;
  submittedAt?: string;
  score?: number;
  percentage?: number;
  result?: AttemptResult;
  isResultPublished?: boolean;
}

export interface StudentSavedAnswer {
  questionId: number;
  answerText?: string;
  selectedOptions?: string[];
  isMarkedForReview?: boolean;
}

export interface StartExamResponse {
  attemptId: number;
  examId: number;
  examName: string;
  subject?: string;
  durationMinutes: number;
  maxMarks: number;
  passingMarks: number;
  startedAt: string;
  expiresAt: string;
  serverTime: string;
  remainingSeconds: number;
  status: AttemptStatus;
  questions: QuestionStudent[];
  savedAnswers: StudentSavedAnswer[];
}

export interface SaveAnswerRequest {
  questionId: number;
  answerText?: string;
  selectedOptions?: string[];
  isMarkedForReview?: boolean;
}

export interface SaveAnswerResponse {
  questionId: number;
  saved: boolean;
  remainingSeconds: number;
  savedAt: string;
}

export interface SubmitExamResponse {
  attemptId: number;
  examId: number;
  examName: string;
  status: AttemptStatus;
  submittedAt: string;
  totalQuestions: number;
  answeredCount: number;
  unansweredCount: number;
  score?: number;
  percentage?: number;
  result: AttemptResult;
  message: string;
}

export interface StudentSubmissionResult {
  studentId: number;
  studentCode: string;
  studentName: string;
  attemptId?: number;
  status?: AttemptStatus;
  startedAt?: string;
  submittedAt?: string;
  score?: number;
  maxMarks: number;
  percentage?: number;
  result?: AttemptResult;
  needsEvaluation: boolean;
}

export interface ExamResultsSummary {
  examId: number;
  examName: string;
  courseName: string;
  batchNumber: string;
  subject?: string;
  maxMarks: number;
  passingMarks: number;
  status: OnlineExamStatus;
  totalStudents: number;
  attemptedCount: number;
  notAttemptedCount: number;
  inProgressCount: number;
  submittedCount: number;
  passedCount: number;
  failedCount: number;
  averagePercentage: number;
  highestScore: number;
  lowestScore: number;
  studentResults: StudentSubmissionResult[];
}

export interface DescriptiveAnswerEvaluationItem {
  answerId: number;
  questionId: number;
  questionText: string;
  questionType: QuestionType;
  maxMarks: number;
  evaluationGuide?: string;
  studentAnswerText?: string;
  marksAwarded?: number;
  feedback?: string;
  evaluatorName?: string;
  evaluatedAt?: string;
  isEvaluated: boolean;
}

export interface AttemptEvaluationDetails {
  attemptId: number;
  examId: number;
  examName: string;
  studentId: number;
  studentCode: string;
  studentName: string;
  status: AttemptStatus;
  score?: number;
  maxMarks: number;
  percentage?: number;
  result: AttemptResult;
  submittedAt?: string;
  descriptiveAnswers: DescriptiveAnswerEvaluationItem[];
}

export interface EvaluateDescriptiveRequest {
  answerId: number;
  marksAwarded: number;
  feedback?: string;
}

export interface StudentQuestionResult {
  questionId: number;
  questionNumber: number;
  questionText: string;
  questionType: QuestionType;
  maxMarks: number;
  marksAwarded: number;
  isCorrect?: boolean;
  studentAnswer?: string;
  studentSelectedOptions?: string[];
  explanation?: string;
  feedback?: string;
}

export interface StudentExamDetailResult {
  attemptId: number;
  examId: number;
  examName: string;
  subject?: string;
  studentName: string;
  studentCode: string;
  maxMarks: number;
  score: number;
  percentage: number;
  result: AttemptResult;
  status: AttemptStatus;
  submittedAt?: string;
  isResultPublished: boolean;
  questions: StudentQuestionResult[];
}

export interface Student360ExamRecord {
  examId: number;
  examName: string;
  subject?: string;
  examDate: string;
  maxMarks: number;
  marksObtained?: number;
  percentage?: number;
  result: AttemptResult;
  isPublished: boolean;
}

export interface Student360ExamPerformance {
  studentId: number;
  studentCode: string;
  studentName: string;
  averagePercentage: number;
  totalExams: number;
  passedExams: number;
  failedExams: number;
  records: Student360ExamRecord[];
}

package com.rbg.institute.dto.report;

public enum ReportType {
    // 1. Student Reports
    STUDENT_MASTER("Student Master Report", "Comprehensive student profile and academic details"),
    COURSE_WISE_STUDENT("Course-wise Student Report", "Students grouped and filtered by course"),
    BATCH_WISE_STUDENT("Batch-wise Student Report", "Students grouped and filtered by batch"),
    JOB_GUARANTEE_STUDENT("Job Guarantee Student Report", "Enrolled Job Guarantee cohort candidates"),

    // 2. Attendance Reports
    DAILY_ATTENDANCE("Daily Attendance Report", "Day-level student attendance status records"),
    MONTHLY_ATTENDANCE("Monthly Attendance Report", "Monthly class attendance percentages and working days"),
    LOW_ATTENDANCE("Low Attendance Report", "Students falling below required attendance threshold"),
    JOB_GUARANTEE_ATTENDANCE("Job Guarantee Attendance Report", "Attendance tracking for Job Guarantee sessions"),

    // 3. Exam Reports
    EXAM_RESULT("Exam Result Report", "Individual exam attempt scores and outcomes"),
    STUDENT_EXAM_PERFORMANCE("Student Exam Performance Report", "Aggregated exam performance per student"),
    LOW_EXAM_PERFORMANCE("Low Exam Performance Report", "Examinees scoring below passing threshold"),

    // 4. Fee & Payment Reports
    FEE_SUMMARY("Fee Summary Report", "Student course and Job Guarantee fee ledgers"),
    PAYMENT_COLLECTION("Payment Collection Report", "Detailed payment transaction receipts and modes"),
    OUTSTANDING_FEES("Outstanding Fees Report", "Students with pending fee balances"),
    OVERDUE_FEES("Overdue Fees Report", "Overdue fee accounts with past due dates"),

    // 5. Academic Administration Reports
    BATCH_SUMMARY("Batch Summary Report", "Batch-level lifecycle, capacity, and student status distribution"),
    COURSE_SUMMARY("Course Summary Report", "Course-level metrics, active batches, and total enrollments"),

    // 6. Eligibility Report
    ELIGIBILITY_REPORT("Eligibility Evaluation Report", "Student activity, interview, and program eligibility decisions");

    private final String displayName;
    private final String description;

    ReportType(String displayName, String description) {
        this.displayName = displayName;
        this.description = description;
    }

    public String getDisplayName() {
        return displayName;
    }

    public String getDescription() {
        return description;
    }
}

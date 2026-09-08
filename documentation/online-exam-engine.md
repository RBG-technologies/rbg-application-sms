# RBG Technologies Student Management System
# Phase 7 — Online Exam & Assessment Engine Documentation

## 1. Overview & Architectural Principles

Phase 7 implements a comprehensive, robust **Online Exam and Assessment Engine** within the existing modular monolith architecture.
Unlike simple manual marks-entry systems, this engine provides an actual live testing platform where:
- Trainers/Admins author modular Question Banks, curate assessments, configure timing rules, and review submissions.
- Students log in, view batch-eligible assessments, execute timed attempts with live autosave, and view official published results.
- Sensitive information (correct options, answer keys, explanations, and rubric guides) is strictly guarded and never sent to student clients prior to authorized result publication.
- Zero external distributed overhead: runs within the existing Spring Boot 3 + MySQL + React + MUI architecture.

---

## 2. Core Modules & Lifecycle Workflow

```
TRAINER / ADMIN WORKFLOW:
Question Bank (/question-bank)
  └─ Create Questions (MCQ Single, MCQ Multiple, True/False, Short Answer, Descriptive)
Exam Management (/exams)
  └─ Create Exam (/exams/create)
       └─ Select Questions (/exams/:id/questions) [Server computes Max Marks]
            └─ Preview Exam (/exams/:id/preview) [Trainer inspects answer keys]
                 └─ Publish Exam (/exams/:id) [Status -> PUBLISHED]
                      └─ Monitor Submissions (/exams/:id/results)
                           └─ Evaluate Descriptive Answers (/exams/attempts/:id/evaluate)
                                └─ Publish Results (/exams/:id/publish-results)

STUDENT WORKFLOW:
Student Portal (/my-exams)
  └─ View Available Batch Exams
       └─ Start Exam (Server computes started_at, duration, and authoritative expires_at)
            └─ Exam Screen (/exam/:attemptId)
                 ├─ Server-Synchronized Countdown Timer
                 ├─ Interactive Question Palette (Answered, Marked for Review, Unanswered)
                 ├─ Debounced Instant Auto-Save on answer selection / typing
                 ├─ Re-entrant Resume on browser refresh or navigation
                 └─ Submit Exam / Auto-Submit on Expiry
                      └─ Instant Auto-Evaluation (MCQ Single, Multiple, True/False)
                           └─ View Results (/my-results) once published by Trainer
                                └─ Student 360 (/students/:id Tab 5: Examinations) reflects performance
```

---

## 3. Question Bank & Question Types

The Question Bank (`/question-bank`) manages reusable question repositories organized by **Course**, **Subject**, **Topic**, and **Difficulty** (`EASY`, `MEDIUM`, `HARD`).

### Supported Question Types:
1. **MCQ_SINGLE**: Single correct option. Options A, B, C, D with exactly one marked `is_correct = true`.
2. **MCQ_MULTIPLE**: Multiple-choice with one or more correct options. Default marking policy: Full marks awarded only when all correct options are checked and no incorrect options are selected.
3. **TRUE_FALSE**: Binary evaluation (True or False).
4. **SHORT_ANSWER**: Brief textual response, evaluated by instructor.
5. **DESCRIPTIVE**: Comprehensive subjective response, evaluated by instructor using stored evaluation rubric guides.

### Historical Immutability (Rule 42):
If a question is already referenced by an active or completed exam attempt, its core type cannot be modified, preventing accidental corruption of historical records.

---

## 4. Exam Configuration & Creation

Exams are created under `/exams/create` and assigned to a specific **Course** and **Batch**:
- **Exam Types**: `TOPIC_TEST`, `WEEKLY_TEST`, `MONTHLY_TEST`, `MOCK_TEST`, `SUBJECT_TEST`, `FINAL_ASSESSMENT`, `COURSE_COMPLETION`, `PRACTICAL_ASSESSMENT`.
- **Duration**: Configured in minutes.
- **Passing Marks**: Optional manual entry or dynamically initialized based on the institute's configurable system setting (`exam.minimum_percentage`, default 70%).
- **Server Calculation of Maximum Marks**: The backend sums the marks of all selected questions dynamically upon question selection.
- **Statuses**:
  - `DRAFT`: Questions and settings can be edited. Not visible to students.
  - `PUBLISHED`: Visible to eligible batch students.
  - `ACTIVE`: Available for starting attempts.
  - `CLOSED`: Attempts cannot be started.
  - `RESULT_PUBLISHED`: Official scores and question reviews are visible to students.
  - `CANCELLED`: Examination revoked safely without deleting historical audits.

---

## 5. Security & Isolation Architecture

### Student Security Guardrails:
1. **API Answer Key Masking**: The student endpoint (`/api/student/exams/attempts/{attemptId}/questions`) returns `QuestionStudentDto` and `QuestionOptionStudentDto`, which strictly omit `isCorrect`, `explanation`, and `evaluationGuide`.
2. **Attempt Ownership Verification**: Every attempt operation (`get`, `save answer`, `submit`) verifies that `attempt.getStudent().getUser().getId()` equals the authenticated user ID. Any attempt to modify another student's exam attempt triggers HTTP 403 Forbidden.
3. **One-Attempt Rule**: A student is permitted only one attempt per exam. Subsequent start requests return HTTP 409 Conflict.
4. **Result Concealment**: Prior to trainer publication, attempts in `SUBMITTED` or `EVALUATED` status return `"Result under evaluation"` to student queries.

---

## 6. Server-Authoritative Timer & Autosave Engine

### Server-Derived Countdown:
- When an attempt starts, the server records `started_at = NOW()` and calculates `expires_at = started_at + durationMinutes`.
- The frontend computes remaining time from the server timestamp (`remainingSeconds = expires_at - NOW()`).
- If a client alters browser time or JavaScript variables, the backend validates `expires_at` on every answer save and during final submission. Submissions after expiry automatically set status to `AUTO_SUBMITTED`.

### Autosave UX & Interruption Resilience:
- **Instant Save**: Selecting an MCQ option or True/False choice triggers an immediate debounced PUT request to `/api/student/exams/attempts/{id}/answers`.
- **Descriptive Debounce**: Text answers auto-save with a 1000ms debounce.
- **Status Indicator**: Unobtrusive "Saved ✓" or "Saving..." indicator displayed in the exam toolbar without intrusive modal popups.
- **Browser Refresh**: Attempt state, answers, and review flags are reloaded directly from the backend upon refresh.

---

## 7. Automated & Manual Evaluation Workflow

1. **Automatic MCQ / True-False Grading**:
   - Triggered immediately upon exam submission.
   - For `MCQ_SINGLE` and `TRUE_FALSE`: Compares selected option ID to `is_correct = true`.
   - For `MCQ_MULTIPLE`: Awards full question marks if and only if selected option set equals correct option set.
2. **Manual Descriptive Grading**:
   - Trainer navigates to `/exams/:id/results` -> **Evaluate**.
   - Trainer reviews student answer against the stored **Evaluation Guide**.
   - Validates that `0 <= marksAwarded <= question.maxMarks`.
   - Records feedback and marks awarded in `descriptive_evaluations`.
3. **Result Publication**:
   - Trainer clicks **Publish Results**.
   - Recalculates total obtained score and percentage (`(totalScore / maxMarks) * 100`).
   - Evaluates `PASS` vs `FAIL` against `exam.passingMarks`.
   - Changes exam status to `RESULT_PUBLISHED`.

---

## 8. Student 360 Integration

The Student 360 Profile (`/students/:id`) Tab 5 (**Examinations**) queries real backend data (`GET /api/students/{id}/exam-performance`):
- Displays completed exams, obtained marks, maximum marks, percentage, and PASS/FAIL badges.
- Displays aggregate metrics: Exams Attempted, Total Passed, Overall Average Score.
- Linked directly from the Student 360 Overview summary card.

---

## 9. Database Schema Reference (Flyway V18)

| Table | Description | Key Columns |
|---|---|---|
| `questions` | Modular repository of assessment questions | `id`, `course_id`, `subject`, `topic`, `question_type`, `question_text`, `difficulty`, `marks`, `explanation`, `evaluation_guide`, `status` |
| `question_options` | Options for MCQ & True/False questions | `id`, `question_id`, `option_label`, `option_text`, `is_correct`, `sort_order` |
| `online_exams` | Online exam definitions and schedule | `id`, `exam_name`, `exam_type`, `course_id`, `batch_id`, `subject`, `duration_minutes`, `max_marks`, `passing_marks`, `status` |
| `exam_questions` | Many-to-many question assignment to exams | `id`, `exam_id`, `question_id`, `sort_order`, `marks` |
| `exam_attempts` | Student exam sessions | `id`, `exam_id`, `student_id`, `started_at`, `expires_at`, `submitted_at`, `status`, `score`, `percentage`, `result` |
| `exam_answers` | Student question answers | `id`, `attempt_id`, `question_id`, `selected_options`, `answer_text`, `is_marked_for_review`, `is_correct`, `marks_awarded` |
| `descriptive_evaluations` | Manual grading logs for descriptive answers | `id`, `attempt_id`, `question_id`, `marks_awarded`, `feedback`, `evaluated_by`, `evaluated_at` |

---

## 10. REST API Reference

| Endpoint | Method | Authority / Role | Description |
|---|---|---|---|
| `/api/questions` | `GET` | `QUESTION_VIEW` | Search & filter question bank |
| `/api/questions` | `POST` | `QUESTION_CREATE` | Create question with options |
| `/api/questions/{id}` | `GET` | `QUESTION_VIEW` | Get question details |
| `/api/questions/{id}` | `PUT` | `QUESTION_UPDATE` | Update question details |
| `/api/questions/{id}` | `DELETE` | `QUESTION_DELETE` | Deactivate question |
| `/api/online-exams` | `GET` | `EXAM_VIEW` | Search & filter online exams |
| `/api/online-exams` | `POST` | `EXAM_CREATE` | Create new online exam |
| `/api/online-exams/{id}` | `GET` | `EXAM_VIEW` | Get exam details |
| `/api/online-exams/{id}/questions` | `POST` | `EXAM_UPDATE` | Select & reorder questions |
| `/api/online-exams/{id}/preview` | `GET` | `EXAM_VIEW` | Preview exam with answer key |
| `/api/online-exams/{id}/publish` | `POST` | `EXAM_PUBLISH` | Publish exam to batch students |
| `/api/online-exams/{id}/close` | `POST` | `EXAM_UPDATE` | Close exam |
| `/api/online-exams/{id}/results` | `GET` | `RESULT_VIEW` | Batch exam submissions & statistics |
| `/api/online-exams/{id}/publish-results` | `POST` | `EXAM_RESULT_PUBLISH` | Publish results to students |
| `/api/online-exams/attempts/{id}/evaluation` | `GET` | `EXAM_EVALUATE` | Get student attempt for manual grading |
| `/api/online-exams/evaluate` | `POST` | `EXAM_EVALUATE` | Save manual marks and feedback |
| `/api/student/exams/available` | `GET` | `STUDENT_EXAM_TAKE` | Available exams for logged-in student |
| `/api/student/exams/{id}/start` | `POST` | `STUDENT_EXAM_TAKE` | Start attempt (server timer initialized) |
| `/api/student/exams/attempts/{id}/questions` | `GET` | `STUDENT_EXAM_TAKE` | Get questions (answer keys masked) |
| `/api/student/exams/attempts/{id}/answers` | `PUT` | `STUDENT_EXAM_TAKE` | Debounced autosave student answer |
| `/api/student/exams/attempts/{id}/submit` | `POST` | `STUDENT_EXAM_TAKE` | Submit attempt & trigger auto-evaluation |
| `/api/student/exams/my-results` | `GET` | `STUDENT_EXAM_TAKE` | Published exam results for student |
| `/api/students/{id}/exam-performance` | `GET` | `STUDENT_VIEW` | Real exam performance for Student 360 |

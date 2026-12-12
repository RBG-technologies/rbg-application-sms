import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  Paper,
  Radio,
  RadioGroup,
  Stack,
  TextField,
  Typography,
  Alert,
} from '@mui/material';
import TimerIcon from '@mui/icons-material/Timer';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import BookmarkBorderIcon from '@mui/icons-material/BookmarkBorder';
import BookmarkIcon from '@mui/icons-material/Bookmark';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import SendIcon from '@mui/icons-material/Send';
import CloudDoneIcon from '@mui/icons-material/CloudDone';
import SyncIcon from '@mui/icons-material/Sync';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import { useNavigate, useParams } from 'react-router-dom';
import { studentExamApi } from '../../api/studentExamApi';
import {
  QuestionStudent,
  StartExamResponse,
  StudentSavedAnswer,
  SubmitExamResponse,
} from '../../types/exam';

export const TakeExamPage: React.FC = () => {
  const { attemptId } = useParams<{ attemptId: string }>();
  const aId = Number(attemptId);
  const navigate = useNavigate();

  const [examData, setExamData] = useState<StartExamResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentIdx, setCurrentIdx] = useState(0);

  // Answers Map: questionId -> StudentSavedAnswer
  const [answers, setAnswers] = useState<{ [qId: number]: StudentSavedAnswer }>({});

  // Autosave Status: 'saved' | 'saving' | 'error'
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved');

  // Timer State
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);

  // Submission State
  const [submitDialogOpen, setSubmitDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submissionResult, setSubmissionResult] = useState<SubmitExamResponse | null>(null);

  // General error
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Debounce timer ref
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (aId) {
      loadAttempt();
    }
  }, [aId]);

  const loadAttempt = async () => {
    setLoading(true);
    try {
      const data = await studentExamApi.getAttemptState(aId);
      setExamData(data);
      setRemainingSeconds(data.remainingSeconds || 0);

      // Populate existing saved answers
      const ansMap: { [qId: number]: StudentSavedAnswer } = {};
      if (data.savedAnswers) {
        data.savedAnswers.forEach((ans) => {
          ansMap[ans.questionId] = ans;
        });
      }
      setAnswers(ansMap);
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'Failed to load exam state');
    } finally {
      setLoading(false);
    }
  };

  // Synchronized countdown timer
  useEffect(() => {
    if (remainingSeconds <= 0 && examData && !submissionResult) {
      // Auto-submit when time reaches zero
      if (examData.status === 'IN_PROGRESS') {
        handleAutoSubmit();
      }
      return;
    }

    const timer = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [remainingSeconds, examData, submissionResult]);

  const handleAutoSubmit = async () => {
    if (submitting || submissionResult) return;
    setSubmitting(true);
    try {
      const res = await studentExamApi.submitExam(aId, true);
      setSubmissionResult(res);
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'Exam time expired. Submitted.');
    } finally {
      setSubmitting(false);
    }
  };

  // Save answer to backend
  const triggerSave = useCallback(
    async (qId: number, answerToSave: StudentSavedAnswer) => {
      setSaveStatus('saving');
      try {
        await studentExamApi.saveAnswer(aId, {
          questionId: qId,
          answerText: answerToSave.answerText,
          selectedOptions: answerToSave.selectedOptions,
          isMarkedForReview: answerToSave.isMarkedForReview,
        });
        setSaveStatus('saved');
      } catch (err) {
        console.error('Failed to autosave answer', err);
        setSaveStatus('error');
      }
    },
    [aId]
  );

  // Update answer locally and trigger save
  const updateAnswer = (
    qId: number,
    patch: Partial<StudentSavedAnswer>,
    immediate: boolean = false
  ) => {
    const current = answers[qId] || { questionId: qId };
    const updated: StudentSavedAnswer = { ...current, ...patch };

    setAnswers((prev) => ({
      ...prev,
      [qId]: updated,
    }));

    if (immediate) {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      triggerSave(qId, updated);
    } else {
      // Debounce text inputs
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      setSaveStatus('saving');
      debounceTimerRef.current = setTimeout(() => {
        triggerSave(qId, updated);
      }, 400);
    }
  };

  const handleFinalSubmit = async () => {
    setSubmitting(true);
    setErrorMessage(null);
    try {
      const res = await studentExamApi.submitExam(aId, false);
      setSubmissionResult(res);
      setSubmitDialogOpen(false);
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'Failed to submit exam');
    } finally {
      setSubmitting(false);
    }
  };

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    const hrs = Math.floor(mins / 60);
    const displayMins = mins % 60;

    if (hrs > 0) {
      return `${hrs.toString().padStart(2, '0')}:${displayMins.toString().padStart(2, '0')}:${secs
        .toString()
        .padStart(2, '0')}`;
    }
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <Box sx={{ p: 6, textAlign: 'center' }}>
        <CircularProgress size={40} />
        <Typography variant="body2" color="text.secondary" mt={2}>
          Loading examination environment...
        </Typography>
      </Box>
    );
  }

  // Post-submission summary view
  if (submissionResult) {
    return (
      <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 700, mx: 'auto', mt: 4 }}>
        <Card sx={{ borderRadius: 3, textAlign: 'center', p: 4, boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}>
          <CheckCircleOutlineIcon color="success" sx={{ fontSize: 72, mb: 2 }} />
          <Typography variant="h4" fontWeight={800} color="var(--rbg-text-primary)" gutterBottom>
            Exam Submitted!
          </Typography>
          <Typography variant="body1" color="text.secondary" paragraph>
            {submissionResult.message}
          </Typography>

          <Paper variant="outlined" sx={{ p: 3, borderRadius: 2, my: 3, bgcolor: 'var(--rbg-bg-subtle)' }}>
            <Grid container spacing={2}>
              <Grid item xs={4}>
                <Typography variant="caption" color="text.secondary" display="block">
                  TOTAL QUESTIONS
                </Typography>
                <Typography variant="h6" fontWeight={800}>
                  {submissionResult.totalQuestions}
                </Typography>
              </Grid>
              <Grid item xs={4}>
                <Typography variant="caption" color="text.secondary" display="block">
                  ANSWERED
                </Typography>
                <Typography variant="h6" fontWeight={800} color="#15803d">
                  {submissionResult.answeredCount}
                </Typography>
              </Grid>
              <Grid item xs={4}>
                <Typography variant="caption" color="text.secondary" display="block">
                  UNANSWERED
                </Typography>
                <Typography variant="h6" fontWeight={800} color="#b45309">
                  {submissionResult.unansweredCount}
                </Typography>
              </Grid>
            </Grid>

            {submissionResult.score != null && (
              <Box sx={{ mt: 2.5, pt: 2, borderTop: '1px solid var(--rbg-border)' }}>
                <Typography variant="caption" color="text.secondary" display="block">
                  PRELIMINARY SCORE (MCQ / OBJECTIVE)
                </Typography>
                <Typography variant="h5" fontWeight={800} color="var(--rbg-text-accent)">
                  {submissionResult.score} ({submissionResult.percentage}%)
                </Typography>
                {submissionResult.result && (
                  <Chip
                    label={submissionResult.result}
                    color={submissionResult.result === 'PASS' ? 'success' : 'error'}
                    sx={{ mt: 1, fontWeight: 700 }}
                  />
                )}
              </Box>
            )}
          </Paper>

          <Stack direction="row" spacing={2} justifyContent="center">
            <Button
              variant="contained"
              onClick={() => navigate('/my-exams')}
              sx={{ bgcolor: '#1e40af', textTransform: 'none', px: 4, fontWeight: 700 }}
            >
              Return to My Exams
            </Button>
            <Button
              variant="outlined"
              onClick={() => navigate('/my-results')}
              sx={{ textTransform: 'none', px: 4, fontWeight: 600 }}
            >
              View My Results
            </Button>
          </Stack>
        </Card>
      </Box>
    );
  }

  const questions = examData?.questions || [];
  const currentQ: QuestionStudent | undefined = questions[currentIdx];
  const currentAnswer = currentQ ? answers[currentQ.id] : undefined;

  // Counts for palette and submit dialog
  const answeredCount = Object.values(answers).filter(
    (a) =>
      (a.selectedOptions && a.selectedOptions.length > 0) ||
      (a.answerText && a.answerText.trim().length > 0)
  ).length;
  const reviewCount = Object.values(answers).filter((a) => a.isMarkedForReview).length;
  const unansweredCount = Math.max(0, questions.length - answeredCount);

  const isTimerCritical = remainingSeconds < 300; // < 5 minutes

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'var(--rbg-bg-subtle)', pb: 6 }}>
      {/* Top Authoritative Exam Header */}
      <Paper
        square
        elevation={1}
        sx={{
          py: 1.5,
          px: { xs: 2, md: 4 },
          bgcolor: '#0f172a',
          color: '#ffffff',
          position: 'sticky',
          top: 0,
          zIndex: 1100,
        }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Box>
            <Typography variant="subtitle1" fontWeight={700} noWrap sx={{ maxWidth: { xs: 180, sm: 400 } }}>
              {examData?.examName}
            </Typography>
            <Typography variant="caption" sx={{ color: '#94a3b8' }}>
              Question {currentIdx + 1} of {questions.length} | Total Marks: {examData?.maxMarks}
            </Typography>
          </Box>

          {/* Autosave Status Indicator */}
          <Stack direction="row" alignItems="center" spacing={0.8} sx={{ display: { xs: 'none', sm: 'flex' } }}>
            {saveStatus === 'saved' && (
              <>
                <CloudDoneIcon sx={{ color: '#4ade80', fontSize: 18 }} />
                <Typography variant="caption" sx={{ color: '#4ade80', fontWeight: 600 }}>
                  Saved ✓
                </Typography>
              </>
            )}
            {saveStatus === 'saving' && (
              <>
                <SyncIcon sx={{ color: '#38bdf8', fontSize: 18, animation: 'spin 2s linear infinite' }} />
                <Typography variant="caption" sx={{ color: '#38bdf8', fontWeight: 600 }}>
                  Saving...
                </Typography>
              </>
            )}
            {saveStatus === 'error' && (
              <>
                <ErrorOutlineIcon sx={{ color: '#f87171', fontSize: 18 }} />
                <Typography variant="caption" sx={{ color: '#f87171', fontWeight: 600 }}>
                  Save failed — retrying...
                </Typography>
              </>
            )}
          </Stack>

          {/* Server Synchronized Timer */}
          <Paper
            sx={{
              px: 2,
              py: 0.8,
              borderRadius: 2,
              bgcolor: isTimerCritical ? '#ef4444' : '#1e293b',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              transition: 'background-color 0.3s ease',
            }}
          >
            <TimerIcon fontSize="small" sx={{ color: isTimerCritical ? '#ffffff' : '#38bdf8' }} />
            <Typography variant="subtitle2" fontWeight={800} letterSpacing={1}>
              {formatTimer(remainingSeconds)}
            </Typography>
          </Paper>
        </Stack>
      </Paper>

      {errorMessage && (
        <Box sx={{ px: { xs: 2, md: 4 }, pt: 2 }}>
          <Alert severity="error" onClose={() => setErrorMessage(null)}>
            {errorMessage}
          </Alert>
        </Box>
      )}

      {/* Main Examination Layout */}
      <Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 1400, mx: 'auto' }}>
        <Grid container spacing={3}>
          {/* Center: Question and Response Area */}
          <Grid item xs={12} lg={8.5}>
            {currentQ && (
              <Card sx={{ borderRadius: 2, minHeight: 480, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <CardContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
                  {/* Question Header */}
                  <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Chip label={`Q${currentIdx + 1}`} size="small" color="primary" sx={{ fontWeight: 800 }} />
                      <Chip label={currentQ.questionType.replace(/_/g, ' ')} size="small" variant="outlined" />
                      {currentAnswer?.isMarkedForReview && (
                        <Chip
                          label="Marked for Review"
                          size="small"
                          color="warning"
                          icon={<BookmarkIcon />}
                          sx={{ fontWeight: 600 }}
                        />
                      )}
                    </Stack>
                    <Typography variant="subtitle2" fontWeight={700} color="var(--rbg-text-accent)">
                      {currentQ.marks} {currentQ.marks === 1 ? 'Mark' : 'Marks'}
                    </Typography>
                  </Stack>

                  {/* Question Text */}
                  <Typography variant="h6" fontWeight={700} color="var(--rbg-text-primary)" paragraph sx={{ lineHeight: 1.5 }}>
                    {currentQ.questionText}
                  </Typography>

                  <Divider sx={{ my: 2.5 }} />

                  {/* Inputs based on question type */}
                  {/* 1. Single Choice & True/False */}
                  {(currentQ.questionType === 'MCQ_SINGLE' || currentQ.questionType === 'TRUE_FALSE') && (
                    <RadioGroup
                      value={
                        currentAnswer?.selectedOptions && currentAnswer.selectedOptions.length > 0
                          ? currentAnswer.selectedOptions[0]
                          : ''
                      }
                      onChange={(e) => {
                        updateAnswer(currentQ.id, { selectedOptions: [e.target.value] }, true);
                      }}
                    >
                      <Stack spacing={1.5}>
                        {currentQ.options.map((opt) => {
                          const isSelected =
                            currentAnswer?.selectedOptions &&
                            currentAnswer.selectedOptions.includes(opt.optionLabel);
                          return (
                            <Paper
                              key={opt.optionLabel}
                              variant="outlined"
                              onClick={() =>
                                updateAnswer(currentQ.id, { selectedOptions: [opt.optionLabel] }, true)
                              }
                              sx={{
                                p: 1.5,
                                borderRadius: 2,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                bgcolor: isSelected ? '#eff6ff' : '#ffffff',
                                borderColor: isSelected ? '#3b82f6' : '#e2e8f0',
                                '&:hover': { bgcolor: 'var(--rbg-bg-subtle)' },
                              }}
                            >
                              <Radio checked={Boolean(isSelected)} value={opt.optionLabel} color="primary" />
                              <Typography variant="body1" fontWeight={600} sx={{ mr: 1.5, minWidth: 24 }}>
                                {opt.optionLabel}.
                              </Typography>
                              <Typography variant="body1">{opt.optionText}</Typography>
                            </Paper>
                          );
                        })}
                      </Stack>
                    </RadioGroup>
                  )}

                  {/* 2. Multiple Choice */}
                  {currentQ.questionType === 'MCQ_MULTIPLE' && (
                    <Box>
                      <Typography variant="caption" color="text.secondary" display="block" mb={1.5}>
                        Select all options that apply:
                      </Typography>
                      <Stack spacing={1.5}>
                        {currentQ.options.map((opt) => {
                          const selectedList = currentAnswer?.selectedOptions || [];
                          const isChecked = selectedList.includes(opt.optionLabel);
                          return (
                            <Paper
                              key={opt.optionLabel}
                              variant="outlined"
                              onClick={() => {
                                const nextList = isChecked
                                  ? selectedList.filter((l) => l !== opt.optionLabel)
                                  : [...selectedList, opt.optionLabel];
                                updateAnswer(currentQ.id, { selectedOptions: nextList }, true);
                              }}
                              sx={{
                                p: 1.5,
                                borderRadius: 2,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                bgcolor: isChecked ? '#eff6ff' : '#ffffff',
                                borderColor: isChecked ? '#3b82f6' : '#e2e8f0',
                                '&:hover': { bgcolor: 'var(--rbg-bg-subtle)' },
                              }}
                            >
                              <Checkbox checked={isChecked} color="primary" />
                              <Typography variant="body1" fontWeight={600} sx={{ mr: 1.5, minWidth: 24 }}>
                                {opt.optionLabel}.
                              </Typography>
                              <Typography variant="body1">{opt.optionText}</Typography>
                            </Paper>
                          );
                        })}
                      </Stack>
                    </Box>
                  )}

                  {/* 3. Short Answer & Descriptive */}
                  {(currentQ.questionType === 'SHORT_ANSWER' || currentQ.questionType === 'DESCRIPTIVE') && (
                    <Box sx={{ mt: 2 }}>
                      <TextField
                        fullWidth
                        multiline
                        rows={currentQ.questionType === 'DESCRIPTIVE' ? 8 : 3}
                        placeholder={
                          currentQ.questionType === 'DESCRIPTIVE'
                            ? 'Write your comprehensive explanation here...'
                            : 'Enter your short answer...'
                        }
                        value={currentAnswer?.answerText || ''}
                        onChange={(e) => updateAnswer(currentQ.id, { answerText: e.target.value }, false)}
                        helperText={`${(currentAnswer?.answerText || '').length} characters typed`}
                      />
                    </Box>
                  )}
                </CardContent>

                {/* Bottom Navigation & Action Bar */}
                <Box sx={{ p: 2.5, bgcolor: 'var(--rbg-bg-subtle)', borderTop: '1px solid var(--rbg-border)' }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Button
                      variant="outlined"
                      startIcon={<ArrowBackIcon />}
                      disabled={currentIdx === 0}
                      onClick={() => setCurrentIdx((prev) => Math.max(0, prev - 1))}
                      sx={{ textTransform: 'none', fontWeight: 600 }}
                    >
                      Previous
                    </Button>

                    <Button
                      variant="outlined"
                      color={currentAnswer?.isMarkedForReview ? 'warning' : 'inherit'}
                      startIcon={
                        currentAnswer?.isMarkedForReview ? <BookmarkIcon /> : <BookmarkBorderIcon />
                      }
                      onClick={() => {
                        updateAnswer(
                          currentQ.id,
                          { isMarkedForReview: !currentAnswer?.isMarkedForReview },
                          true
                        );
                      }}
                      sx={{ textTransform: 'none', fontWeight: 600 }}
                    >
                      {currentAnswer?.isMarkedForReview ? 'Marked for Review' : 'Mark for Review'}
                    </Button>

                    {currentIdx < questions.length - 1 ? (
                      <Button
                        variant="contained"
                        endIcon={<ArrowForwardIcon />}
                        onClick={() => setCurrentIdx((prev) => Math.min(questions.length - 1, prev + 1))}
                        sx={{ bgcolor: '#1e40af', textTransform: 'none', fontWeight: 600 }}
                      >
                        Next
                      </Button>
                    ) : (
                      <Button
                        variant="contained"
                        color="success"
                        endIcon={<SendIcon />}
                        onClick={() => setSubmitDialogOpen(true)}
                        sx={{ textTransform: 'none', fontWeight: 700, px: 3 }}
                      >
                        Submit Exam
                      </Button>
                    )}
                  </Stack>
                </Box>
              </Card>
            )}
          </Grid>

          {/* Right: Question Palette Navigation Sidebar */}
          <Grid item xs={12} lg={3.5}>
            <Card sx={{ borderRadius: 2, height: '100%' }}>
              <CardContent sx={{ p: 2.5 }}>
                <Typography variant="subtitle1" fontWeight={700} color="var(--rbg-text-primary)" mb={2}>
                  Question Palette
                </Typography>

                {/* Palette Grid */}
                <Grid container spacing={1} mb={3}>
                  {questions.map((q, idx) => {
                    const ans = answers[q.id];
                    const isAnswered =
                      (ans?.selectedOptions && ans.selectedOptions.length > 0) ||
                      (ans?.answerText && ans.answerText.trim().length > 0);
                    const isReview = ans?.isMarkedForReview;
                    const isCurrent = idx === currentIdx;

                    let bgcolor = '#f1f5f9';
                    let color = '#334155';
                    let borderColor = '#cbd5e1';

                    if (isAnswered) {
                      bgcolor = '#22c55e';
                      color = '#ffffff';
                      borderColor = '#16a34a';
                    }
                    if (isReview) {
                      bgcolor = '#eab308';
                      color = '#ffffff';
                      borderColor = '#ca8a04';
                    }

                    return (
                      <Grid item xs={2.4} key={q.id}>
                        <Button
                          fullWidth
                          onClick={() => setCurrentIdx(idx)}
                          sx={{
                            minWidth: 0,
                            height: 42,
                            p: 0,
                            borderRadius: 1.5,
                            fontWeight: 700,
                            fontSize: '0.85rem',
                            bgcolor,
                            color,
                            border: isCurrent ? '2.5px solid #1e40af' : `1px solid ${borderColor}`,
                            boxShadow: isCurrent ? '0 0 0 2px rgba(30, 64, 175, 0.3)' : 'none',
                            '&:hover': {
                              opacity: 0.9,
                              bgcolor,
                            },
                          }}
                        >
                          {idx + 1}
                        </Button>
                      </Grid>
                    );
                  })}
                </Grid>

                <Divider sx={{ mb: 2 }} />

                {/* Legend */}
                <Typography variant="caption" fontWeight={700} color="text.secondary" display="block" mb={1}>
                  PALETTE INDICATORS
                </Typography>
                <Stack spacing={1} mb={3}>
                  <Stack direction="row" alignItems="center" spacing={1.5}>
                    <Box sx={{ width: 16, height: 16, borderRadius: 0.5, bgcolor: '#22c55e' }} />
                    <Typography variant="caption">Answered ({answeredCount})</Typography>
                  </Stack>
                  <Stack direction="row" alignItems="center" spacing={1.5}>
                    <Box sx={{ width: 16, height: 16, borderRadius: 0.5, bgcolor: '#eab308' }} />
                    <Typography variant="caption">Marked for Review ({reviewCount})</Typography>
                  </Stack>
                  <Stack direction="row" alignItems="center" spacing={1.5}>
                    <Box sx={{ width: 16, height: 16, borderRadius: 0.5, bgcolor: 'var(--rbg-bg-muted)', border: '1px solid var(--rbg-border-strong)' }} />
                    <Typography variant="caption">Not Answered ({unansweredCount})</Typography>
                  </Stack>
                  <Stack direction="row" alignItems="center" spacing={1.5}>
                    <Box sx={{ width: 16, height: 16, borderRadius: 0.5, border: '2.5px solid #1e40af' }} />
                    <Typography variant="caption">Current Question</Typography>
                  </Stack>
                </Stack>

                <Button
                  variant="contained"
                  color="success"
                  fullWidth
                  size="large"
                  startIcon={<SendIcon />}
                  onClick={() => setSubmitDialogOpen(true)}
                  sx={{ textTransform: 'none', fontWeight: 700, py: 1.2 }}
                >
                  Submit Exam
                </Button>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Box>

      {/* Submit Confirmation Dialog */}
      <Dialog
        open={submitDialogOpen}
        onClose={() => setSubmitDialogOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ pb: 1, fontWeight: 700 }}>
          Submit Examination?
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" paragraph>
            Are you sure you want to finish and submit your exam? Once submitted, your answers cannot be altered.
          </Typography>

          <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, bgcolor: 'var(--rbg-bg-subtle)', mb: 2 }}>
            <Stack spacing={1}>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2">Total Questions:</Typography>
                <Typography variant="body2" fontWeight={700}>
                  {questions.length}
                </Typography>
              </Stack>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="success.main">
                  Answered:
                </Typography>
                <Typography variant="body2" fontWeight={700} color="success.main">
                  {answeredCount}
                </Typography>
              </Stack>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="warning.main">
                  Marked for Review:
                </Typography>
                <Typography variant="body2" fontWeight={700} color="warning.main">
                  {reviewCount}
                </Typography>
              </Stack>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="error.main">
                  Unanswered:
                </Typography>
                <Typography variant="body2" fontWeight={700} color="error.main">
                  {unansweredCount}
                </Typography>
              </Stack>
            </Stack>
          </Paper>

          {unansweredCount > 0 && (
            <Alert severity="warning" sx={{ fontSize: '0.8rem' }}>
              You have {unansweredCount} unanswered questions remaining.
            </Alert>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setSubmitDialogOpen(false)} sx={{ textTransform: 'none' }}>
            Resume Exam
          </Button>
          <Button
            variant="contained"
            color="success"
            onClick={handleFinalSubmit}
            disabled={submitting}
            startIcon={submitting ? <CircularProgress size={18} color="inherit" /> : <SendIcon />}
            sx={{ textTransform: 'none', fontWeight: 700, px: 3 }}
          >
            {submitting ? 'Submitting...' : 'Confirm Submit'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

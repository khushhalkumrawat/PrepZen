const express = require("express");
const mongoose = require("mongoose");
const TestResult = require("../models/TestResult");
const { authenticateToken } = require("./auth");

const router = express.Router();

router.use(authenticateToken);

// Prevent database operations when MongoDB is unavailable.
router.use((req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      success: false,
      message:
        "We're temporarily unable to load your test data. Please try again in a moment.",
    });
  }

  next();
});

function isNonNegativeInteger(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function validateTestResult(body) {

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return "Invalid request body.";
  }

  const {
    testId,
    totalQuestions,
    attempted,
    correct,
    incorrect,
    unanswered,
    score,
    maxScore,
    timeTakenSeconds,
    answers,
  } = body;

  if (typeof testId !== "string" || !testId.trim() || testId.length > 150) {
    return "A valid testId is required.";
  }

  const counts = [totalQuestions, attempted, correct, incorrect, unanswered];

  if (!counts.every(isNonNegativeInteger)) {
    return "Question counts must be non-negative integers.";
  }

  if (
    totalQuestions < 1 ||
    totalQuestions > 500 ||
    attempted > totalQuestions ||
    correct > attempted ||
    incorrect > attempted ||
    correct + incorrect !== attempted ||
    attempted + unanswered !== totalQuestions
  ) {
    return "Question counts are inconsistent or outside allowed limits.";
  }

  if (
    typeof score !== "number" ||
    !Number.isFinite(score) ||
    typeof maxScore !== "number" ||
    !Number.isFinite(maxScore) ||
    maxScore <= 0 ||
    maxScore > 100000 ||
    score < -maxScore ||
    score > maxScore
  ) {
    return "Invalid score or maximum score.";
  }

  if (!isNonNegativeInteger(timeTakenSeconds) || timeTakenSeconds > 86400) {
    return "Invalid test duration.";
  }

  if (!Array.isArray(answers) || answers.length !== totalQuestions) {
    return "Answers must contain one entry per question.";
  }

  const seenQuestionIds = new Set();

  for (const answer of answers) {
    if (
      !answer ||
      typeof answer !== "object" ||
      typeof answer.questionId !== "string" ||
      !answer.questionId.trim() ||
      answer.questionId.length > 150
    ) {
      return "Invalid answer data.";
    }

    if (seenQuestionIds.has(answer.questionId)) {
      return "Duplicate question IDs are not allowed.";
    }

    seenQuestionIds.add(answer.questionId);

    if (
      answer.markedForReview !== undefined &&
      typeof answer.markedForReview !== "boolean"
    ) {
      return "Invalid review marker.";
    }
    if (
      answer.answer !== null &&
      typeof answer.answer !== "string" &&
      (typeof answer.answer !== "number" || !Number.isFinite(answer.answer))
    ) {
      return "Invalid answer value.";
    }
  }
  return null;
}

// Save a test result for the authenticated student.
router.post("/", async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        message:
          "We're temporarily unable to save your test result. Please try again in a moment.",
      });
    }

    const validationError = validateTestResult(req.body);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const {
      testId,
      totalQuestions,
      attempted,
      correct,
      incorrect,
      unanswered,
      score,
      maxScore,
      timeTakenSeconds,
      answers,
    } = req.body;

    const result = await TestResult.create({
      studentId: req.studentId,
      testId: testId.trim(),
      totalQuestions,
      attempted,
      correct,
      incorrect,
      unanswered,
      score,
      maxScore,
      timeTakenSeconds,
      answers,
    });

    return res.status(201).json({
      success: true,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A result for this test already exists in your account.",
      });
    }

    console.error("Save result error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to save test result",
    });
  }
});

// Get only the authenticated student's history.
router.get("/", async (req, res) => {
  try {
    const query = TestResult.find({
      studentId: req.studentId,
    })
      .sort({ createdAt: -1 })
      .limit(100);

    // Summary mode: exclude large answer arrays.
    if (req.query.summary === "true") {
      const results = await query
        .select(
          "testId totalQuestions attempted correct incorrect unanswered score maxScore timeTakenSeconds createdAt -_id",
        )
        .lean();

      return res.json({ success: true, results });
    }

    // Default mode: retain complete results for analysis.
    const results = await query
      .select(
        "testId score maxScore createdAt answers.questionId answers.answer answers.markedForReview -_id",
      )
      .lean();

    return res.json({ success: true, results });
  } catch (error) {
    console.error("Fetch history error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch results",
    });
  }
});

// Get one result belonging to the authenticated student.
router.get("/:testId", async (req, res) => {
  try {
    const result = await TestResult.findOne({
      studentId: req.studentId,
      testId: req.params.testId,
    })
      .select(
        "testId totalQuestions attempted correct incorrect unanswered score maxScore timeTakenSeconds answers -_id",
      )
      .lean();

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Result not found",
      });
    }

    return res.json({ success: true, result });
  } catch (error) {
    console.error("Fetch result error:", error.message);

    return res.status(500).json({
      success: false,
      message:
        "We're temporarily unable to fetch your test results. Please try again in a moment.",
    });
  }
});

module.exports = router;

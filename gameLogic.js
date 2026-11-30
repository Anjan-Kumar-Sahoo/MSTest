/**
 * CPSS IAF – Colour Reaction Test: Core Game Logic Module
 * Pure business logic for question generation, Stroop validation, scoring, and state.
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CPSSLogic = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {

  const COLOURS = [
    { id: 'RED', label: 'RED', hex: '#ff334b' },
    { id: 'YELLOW', label: 'YELLOW', hex: '#ffd124' },
    { id: 'ORANGE', label: 'ORANGE', hex: '#ff7700' },
    { id: 'BLUE', label: 'BLUE', hex: '#00b4ff' }
  ];

  const INSTRUCTIONS = {
    WORD: 'WORD',
    COLOUR: 'COLOUR'
  };

  const DEFAULT_DURATION_SEC = 60;
  const MIN_TAP_INTERVAL_MS = 65; // Prevents race condition / synthetic duplicate submissions

  class GameSession {
    constructor(options = {}) {
      this.durationSec = options.durationSec || DEFAULT_DURATION_SEC;
      this.reset();
    }

    reset() {
      this.status = 'IDLE'; // 'IDLE', 'RUNNING', 'ENDED'
      this.attempted = 0;
      this.correct = 0;
      this.wrong = 0;
      this.reactionTimes = [];
      this.currentQuestion = null;
      this.lastSubmitTimestamp = 0;
      this.questionStartTime = 0;
      this.gameStartTime = 0;
      this.lastInstruction = null;
      this.instructionStreak = 0;
    }

    start(startTime = Date.now()) {
      this.reset();
      this.status = 'RUNNING';
      this.gameStartTime = startTime;
      this.currentQuestion = this.generateQuestion(startTime);
      return this.currentQuestion;
    }

    /**
     * Generates a Stroop stimulus and rule.
     * Guaranteed valid and unambiguous:
     * - Word: RED, YELLOW, ORANGE, or BLUE
     * - Font Colour: RED, YELLOW, ORANGE, or BLUE
     * - Exactly one active instruction (WORD or COLOUR)
     */
    generateQuestion(timestamp = Date.now()) {
      // Pick random word
      const wordObj = COLOURS[Math.floor(Math.random() * COLOURS.length)];

      // Pick random font colour (~75% incongruent for Stroop reflex, ~25% congruent)
      let fontColourObj;
      if (Math.random() < 0.25) {
        fontColourObj = wordObj;
      } else {
        const otherColours = COLOURS.filter(c => c.id !== wordObj.id);
        fontColourObj = otherColours[Math.floor(Math.random() * otherColours.length)];
      }

      // Determine active instruction: WORD or COLOUR
      let activeInstruction;
      if (this.instructionStreak >= 3) {
        activeInstruction = (this.lastInstruction === INSTRUCTIONS.WORD) ? INSTRUCTIONS.COLOUR : INSTRUCTIONS.WORD;
        this.instructionStreak = 1;
      } else {
        activeInstruction = Math.random() < 0.5 ? INSTRUCTIONS.WORD : INSTRUCTIONS.COLOUR;
        if (activeInstruction === this.lastInstruction) {
          this.instructionStreak++;
        } else {
          this.instructionStreak = 1;
        }
      }
      this.lastInstruction = activeInstruction;

      // Determine unambiguous correct answer
      const correctAnswer = (activeInstruction === INSTRUCTIONS.WORD)
        ? wordObj.id
        : fontColourObj.id;

      this.questionStartTime = timestamp;

      return {
        word: wordObj.label,
        fontColourHex: fontColourObj.hex,
        fontColourId: fontColourObj.id,
        activeInstruction: activeInstruction, // 'WORD' or 'COLOUR'
        wordActive: activeInstruction === INSTRUCTIONS.WORD,
        colourActive: activeInstruction === INSTRUCTIONS.COLOUR,
        correctAnswer: correctAnswer
      };
    }

    /**
     * Submits an answer.
     * Prevents duplicate/rapid submissions and ignores submissions after game end.
     */
    submitAnswer(selectedColourId, timestamp = Date.now()) {
      if (this.status !== 'RUNNING' || !this.currentQuestion) {
        return { accepted: false, reason: 'GAME_NOT_RUNNING' };
      }

      // Race condition & synthetic bounce guard
      if (this.lastSubmitTimestamp > 0 && (timestamp - this.lastSubmitTimestamp < MIN_TAP_INTERVAL_MS)) {
        return { accepted: false, reason: 'DUPLICATE_TAP_IGNORED' };
      }
      this.lastSubmitTimestamp = timestamp;

      const reactionTimeMs = Math.max(0, Math.round(timestamp - this.questionStartTime));
      this.reactionTimes.push(reactionTimeMs);

      this.attempted++;
      const isCorrect = (selectedColourId === this.currentQuestion.correctAnswer);

      if (isCorrect) {
        this.correct++;
      } else {
        this.wrong++;
      }

      const prevTarget = this.currentQuestion.correctAnswer;

      // Immediately generate next question
      this.currentQuestion = this.generateQuestion(timestamp);

      return {
        accepted: true,
        isCorrect: isCorrect,
        expectedAnswer: prevTarget,
        selectedAnswer: selectedColourId,
        attempted: this.attempted,
        correct: this.correct,
        wrong: this.wrong,
        reactionTimeMs: reactionTimeMs,
        nextQuestion: this.currentQuestion
      };
    }

    /**
     * Ends the game session and compiles final results safely.
     */
    end() {
      this.status = 'ENDED';
      return this.getResults();
    }

    /**
     * Safe calculation of score and accuracy, preventing division-by-zero.
     */
    getResults() {
      const attempted = this.attempted;
      const correct = this.correct;
      const wrong = this.wrong;

      let percentage = 0;
      if (attempted > 0) {
        percentage = (correct / attempted) * 100;
      }

      const avgReactionTime = this.reactionTimes.length > 0
        ? Math.round(this.reactionTimes.reduce((acc, t) => acc + t, 0) / this.reactionTimes.length)
        : 0;

      return {
        attempted: attempted,
        correct: correct,
        wrong: wrong,
        scoreRatio: `${correct} / ${attempted}`,
        percentage: Number(percentage.toFixed(1)),
        avgReactionTimeMs: avgReactionTime
      };
    }
  }

  return {
    COLOURS,
    INSTRUCTIONS,
    DEFAULT_DURATION_SEC,
    GameSession
  };
});

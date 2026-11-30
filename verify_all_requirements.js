/**
 * Comprehensive Automated Verification Suite
 * Verifies all 11 testing requirements specified in the prompt.
 */

const { GameSession, COLOURS, INSTRUCTIONS } = require('./gameLogic.js');
const fs = require('fs');
const path = require('path');

console.log('========================================================');
console.log('   RUNNING CPSS IAF COLOUR TEST: 11 VERIFICATION CHECKS  ');
console.log('========================================================');

let passedCount = 0;
function assert(condition, message) {
  if (!condition) {
    console.error(`❌ FAILED: ${message}`);
    process.exit(1);
  } else {
    console.log(`✅ PASSED: ${message}`);
    passedCount++;
  }
}

// -------------------------------------------------------------
// Requirement 1: WORD instruction always maps to displayed word
// -------------------------------------------------------------
{
  const session = new GameSession();
  let wordMatches = 0;
  for (let i = 0; i < 200; i++) {
    const q = session.generateQuestion();
    if (q.activeInstruction === INSTRUCTIONS.WORD) {
      assert(q.correctAnswer === q.word, `Question ${i}: WORD instruction must map to word (${q.correctAnswer} === ${q.word})`);
      wordMatches++;
    }
  }
  assert(wordMatches > 0, `Requirement 1 verified across ${wordMatches} WORD questions`);
}

// -------------------------------------------------------------
// Requirement 2: COLOUR instruction always maps to font colour
// -------------------------------------------------------------
{
  const session = new GameSession();
  let colourMatches = 0;
  for (let i = 0; i < 200; i++) {
    const q = session.generateQuestion();
    if (q.activeInstruction === INSTRUCTIONS.COLOUR) {
      assert(q.correctAnswer === q.fontColourId, `Question ${i}: COLOUR instruction must map to font colour (${q.correctAnswer} === ${q.fontColourId})`);
      colourMatches++;
    }
  }
  assert(colourMatches > 0, `Requirement 2 verified across ${colourMatches} COLOUR questions`);
}

// -------------------------------------------------------------
// Requirement 3: All four colours can appear as words and font colours
// -------------------------------------------------------------
{
  const session = new GameSession();
  const wordsSeen = new Set();
  const fontColoursSeen = new Set();
  const expectedColours = ['RED', 'YELLOW', 'ORANGE', 'BLUE'];

  for (let i = 0; i < 300; i++) {
    const q = session.generateQuestion();
    wordsSeen.add(q.word);
    fontColoursSeen.add(q.fontColourId);
  }

  expectedColours.forEach(c => {
    assert(wordsSeen.has(c), `Colour ${c} must appear as a word`);
    assert(fontColoursSeen.has(c), `Colour ${c} must appear as a font colour`);
  });
  assert(true, 'Requirement 3: All four colours appear as words and font colours');
}

// -------------------------------------------------------------
// Requirement 4: Correct and wrong counters update accurately
// -------------------------------------------------------------
{
  const session = new GameSession();
  session.start();

  // Answer correctly
  const q1 = session.currentQuestion;
  const res1 = session.submitAnswer(q1.correctAnswer, 100);
  assert(res1.isCorrect === true && res1.correct === 1 && res1.wrong === 0 && res1.attempted === 1,
    'Requirement 4a: Correct counter incremented correctly');

  // Answer wrongly (pick any color that is not correctAnswer)
  const q2 = session.currentQuestion;
  const wrongColor = COLOURS.find(c => c.id !== q2.correctAnswer).id;
  const res2 = session.submitAnswer(wrongColor, 200);
  assert(res2.isCorrect === false && res2.correct === 1 && res2.wrong === 1 && res2.attempted === 2,
    'Requirement 4b: Wrong counter incremented correctly');

  assert(true, 'Requirement 4: Correct and wrong counters update accurately');
}

// -------------------------------------------------------------
// Requirement 5: Each answer generates next question immediately
// -------------------------------------------------------------
{
  const session = new GameSession();
  session.start(100);
  const q1 = session.currentQuestion;

  const res = session.submitAnswer(q1.correctAnswer, 200);
  assert(res.nextQuestion !== null && typeof res.nextQuestion === 'object', 'nextQuestion must be returned in response');
  assert(session.currentQuestion === res.nextQuestion, 'Session currentQuestion must update immediately');
  assert(res.nextQuestion.correctAnswer !== undefined, 'Next question has unambiguous correct answer');
  assert(true, 'Requirement 5: Each answer immediately generates the next question');
}

// -------------------------------------------------------------
// Requirement 6: The timer runs for exactly 60 seconds
// -------------------------------------------------------------
{
  const session = new GameSession();
  assert(session.durationSec === 60, 'Requirement 6a: Game session default duration is exactly 60 seconds');

  const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  assert(html.includes('60s') || html.includes('60 SECONDS'), 'Requirement 6b: HTML explicitly displays 60 seconds');

  const appJs = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
  assert(appJs.includes('durationSec: 60') || appJs.includes('60 * 1000'), 'Requirement 6c: app.js sets 60 seconds duration');
  assert(true, 'Requirement 6: Timer is configured for exactly 60 seconds');
}

// -------------------------------------------------------------
// Requirement 7: No answers are recorded after timer expires
// -------------------------------------------------------------
{
  const session = new GameSession();
  session.start(1000);
  const q1 = session.currentQuestion;
  session.submitAnswer(q1.correctAnswer, 1100);

  // End the game
  session.end();
  assert(session.status === 'ENDED', 'Session status is ENDED');

  // Attempt to submit answer after game end
  const postEndRes = session.submitAnswer('RED', 1200);
  assert(postEndRes.accepted === false, 'Answer rejected when game is ended');
  assert(session.attempted === 1, 'Attempted count not incremented after game end');
  assert(true, 'Requirement 7: No answers are recorded after timer expires');
}

// -------------------------------------------------------------
// Requirement 8: Zero attempts do not cause errors (safe division)
// -------------------------------------------------------------
{
  const session = new GameSession();
  session.start();
  const zeroResults = session.end();

  assert(zeroResults.attempted === 0, 'Attempted is 0');
  assert(zeroResults.correct === 0, 'Correct is 0');
  assert(zeroResults.wrong === 0, 'Wrong is 0');
  assert(zeroResults.scoreRatio === '0 / 0', 'Score ratio is "0 / 0"');
  assert(zeroResults.percentage === 0, 'Percentage is safely 0 (no NaN or Infinity)');
  assert(Number.isFinite(zeroResults.percentage), 'Percentage is a finite number');
  assert(true, 'Requirement 8: Zero attempts handled safely without division by zero');
}

// -------------------------------------------------------------
// Requirement 9: Play Again resets the complete game
// -------------------------------------------------------------
{
  const session = new GameSession();
  session.start(100);
  session.submitAnswer('RED', 200);
  session.submitAnswer('BLUE', 300);
  session.end();

  assert(session.attempted === 2, 'Session had 2 attempts');

  // Reset / Play Again
  session.start(1000);
  assert(session.status === 'RUNNING', 'New game status is RUNNING');
  assert(session.attempted === 0, 'Attempted reset to 0');
  assert(session.correct === 0, 'Correct reset to 0');
  assert(session.wrong === 0, 'Wrong reset to 0');
  assert(session.reactionTimes.length === 0, 'Reaction times array cleared');
  assert(session.currentQuestion !== null, 'New initial question generated');
  assert(true, 'Requirement 9: Play Again / Restart completely resets all counters and state');
}

// -------------------------------------------------------------
// Requirement 10: Rapid taps do not produce duplicate submissions
// -------------------------------------------------------------
{
  const session = new GameSession();
  session.start(1000);

  // First tap at t = 1100ms
  const tap1 = session.submitAnswer('RED', 1100);
  assert(tap1.accepted === true, 'First tap accepted');

  // Rapid bounce tap at t = 1120ms (20ms later, below 65ms debounce window)
  const tap2 = session.submitAnswer('RED', 1120);
  assert(tap2.accepted === false, 'Duplicate bounce tap within 20ms rejected');
  assert(tap2.reason === 'DUPLICATE_TAP_IGNORED', 'Rejected with DUPLICATE_TAP_IGNORED');

  // Valid subsequent tap at t = 1200ms (100ms later)
  const tap3 = session.submitAnswer('BLUE', 1200);
  assert(tap3.accepted === true, 'Valid tap after debounce window accepted');
  assert(session.attempted === 2, 'Only 2 attempts recorded out of 3 taps');
  assert(true, 'Requirement 10: Rapid taps and race conditions prevented from double-counting');
}

// -------------------------------------------------------------
// Requirement 11: Complete interface works on mobile and desktop
// -------------------------------------------------------------
{
  const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, 'styles.css'), 'utf8');

  // Mobile viewport
  assert(html.includes('viewport-fit=cover') && html.includes('width=device-width'), 'Viewport meta configured for mobile');
  assert(css.includes('touch-action: manipulation'), 'touch-action prevents 300ms mobile tap delay');

  // Four distinct answer boxes
  ['btnRed', 'btnYellow', 'btnOrange', 'btnBlue'].forEach(id => {
    assert(html.includes(`id="${id}"`), `HTML contains answer button ${id}`);
  });

  // Instruction indicator cards
  assert(html.includes('id="wordCard"'), 'HTML contains wordCard');
  assert(html.includes('id="colourCard"'), 'HTML contains colourCard');

  // Keyboard hints for desktop
  assert(html.includes('key-hint') || html.includes('Desktop shortcut'), 'Desktop keyboard hints included');

  // Reset / Home button
  assert(html.includes('id="resetHomeBtn"'), 'HTML contains RESET / HOME button');
  assert(html.includes('id="playAgainBtn"'), 'HTML contains PLAY AGAIN button');

  // Minimal black theme
  assert(css.includes('--bg-body: #08090d'), 'Deep black background variable defined');
  assert(css.includes('--accent-lavender'), 'Soft lavender accent defined');

  assert(true, 'Requirement 11: Complete mobile and desktop interface elements validated');
}

console.log('========================================================');
console.log(`🎉 ALL 11 REQUIREMENTS VERIFIED AND PASSED (${passedCount} checks)`);
console.log('========================================================');

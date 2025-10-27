// ======== Default Question Bank (Fallback) ==========
const questionBank = {
  gk: [
    { question: "Who is the President of India (2025)?", options: ["Narendra Modi", "Droupadi Murmu", "Rahul Gandhi", "Amit Shah"], answer: "Droupadi Murmu" },
    { question: "National animal of India?", options: ["Elephant", "Tiger", "Lion", "Peacock"], answer: "Tiger" },
    { question: "Which is the largest ocean?", options: ["Atlantic", "Pacific", "Indian", "Arctic"], answer: "Pacific" },
    { question: "Where is Taj Mahal located?", options: ["Delhi", "Agra", "Jaipur", "Lucknow"], answer: "Agra" },
    { question: "What is the capital of Maharashtra?", options: ["Nagpur", "Mumbai", "Pune", "Nashik"], answer: "Mumbai" }
  ]
};

let current = 0;
let userAnswers = [];
let selectedExam = localStorage.getItem("examType") || "gk";
let questions = [];
let time = 3 * 60 * 60; // 3 hours default
let timerInterval;

// ======== Check Login Before Test =========
const loggedInUser = localStorage.getItem("loggedInUser");
if (!loggedInUser) {
  alert("Please log in to start a test!");
  window.location.href = "login.html";
}

// ======== On Page Load =========
window.onload = async () => {
  const examTitle = document.getElementById("examTitle");
  if (examTitle) {
    examTitle.innerText = `Exam: ${selectedExam.toUpperCase()} | User: ${loggedInUser}`;
    await loadQuestions();
    loadQuestion();
    startTimer();
  }
};

// ======== Load Questions (From API or Local) =========
async function loadQuestions() {
  try {
    const apiUrl = getExamApi(selectedExam);
    const res = await fetch(apiUrl);
    const data = await res.json();

    // Parse API data format
    if (data.results && data.results.length > 0) {
      questions = data.results.map((q) => ({
        question: decodeHTML(q.question),
        options: shuffleArray([...q.incorrect_answers, q.correct_answer].map(decodeHTML)),
        answer: decodeHTML(q.correct_answer),
      }));
    } else {
      throw new Error("No data found");
    }
  } catch (err) {
    console.warn("⚠️ API failed, using local fallback:", err);
    questions = questionBank[selectedExam] || [];
  }

  // Take only 5 random questions for demo
// ======== Load Questions (From API or Local) =========
async function loadQuestions() {
  try {
    const apiUrl = getExamApi(selectedExam);
    const res = await fetch(apiUrl);
    const data = await res.json();

    // ✅ Parse and prepare questions
    if (data && data.results && data.results.length > 0) {
      questions = data.results.map((q) => ({
        question: decodeHTML(q.question),
        options: shuffleArray(
          [...q.incorrect_answers, q.correct_answer].map(decodeHTML)
        ),
        answer: decodeHTML(q.correct_answer),
      }));
    } else {
      throw new Error("No data found from API");
    }
  } catch (err) {
    console.warn("⚠️ API failed, using local fallback:", err);
    questions = questionBank[selectedExam] || [];
  }

  // ✅ Show a proper message if still no questions
  if (!questions || questions.length === 0) {
    document.getElementById("questionArea").innerHTML =
      "⚠️ No questions found for this subject. Please try another one.";
    return;
  }

  // ✅ Display first question
  currentQuestion = 0;
  showQuestion();
}
}

// ======== API URL for Each Exam Type =========
function getExamApi(exam) {
  const subject = (localStorage.getItem("subject") || "").toLowerCase();
  let category = 9; // Default: General Knowledge

  if (subject.includes("physics")) category = 17;
  else if (subject.includes("chemistry")) category = 30;
  else if (subject.includes("biology")) category = 27;
  else if (subject.includes("math")) category = 19;
  else if (subject.includes("gk") || subject.includes("general")) category = 9;
  else if (subject.includes("computer")) category = 18;
  else if (subject.includes("history")) category = 23;
  else if (subject.includes("sports")) category = 21;

  return `https://opentdb.com/api.php?amount=50&category=${category}&type=multiple`;
}


// ======== Decode HTML entities from API =========
function decodeHTML(str) {
  const txt = document.createElement("textarea");
  txt.innerHTML = str;
  return txt.value;
}

// ======== Shuffle Options =========
function shuffleArray(arr) {
  return arr.sort(() => Math.random() - 0.5);
}

// ======== Load Current Question =========
function loadQuestion() {
  const q = questions[current];
  const area = document.getElementById("questionArea");
  area.innerHTML = `
    <h3>Q${current + 1}. ${q.question}</h3>
    ${q.options
      .map(
        (opt) => `
      <label class="option">
        <input type="radio" name="answer" value="${opt}"
        ${userAnswers[current] === opt ? "checked" : ""}>
        ${opt}
      </label>
    `
      )
      .join("")}
  `;
}

// ======== Navigation Functions =========
function nextQuestion() {
  saveAnswer();
  if (current < questions.length - 1) {
    current++;
    loadQuestion();
  }
}

function prevQuestion() {
  saveAnswer();
  if (current > 0) {
    current--;
    loadQuestion();
  }
}

// ======== Save Answer =========
function saveAnswer() {
  const selected = document.querySelector('input[name="answer"]:checked');
  if (selected) userAnswers[current] = selected.value;
}

// ======== Timer (3 hours) =========
function startTimer() {
  timerInterval = setInterval(() => {
    let hours = Math.floor(time / 3600);
    let minutes = Math.floor((time % 3600) / 60);
    let seconds = time % 60;
    document.getElementById("timer").textContent =
      `${hours}:${minutes < 10 ? "0" : ""}${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
    time--;

    if (time < 0) {
      clearInterval(timerInterval);
      submitTest();
    }
  }, 1000);
}

// ======== Submit Test =========
function submitTest() {
  saveAnswer();
  clearInterval(timerInterval);

  let score = 0;
  for (let i = 0; i < questions.length; i++) {
    if (userAnswers[i] === questions[i].answer) score++;
  }

  localStorage.setItem("score", score);
  localStorage.setItem("total", questions.length);
  saveHistory(score);
  saveLeaderboard(score);

  alert("✅ Test submitted successfully!");
  window.location.href = "result.html";
}

// ======== Save History (User Specific) =========
function saveHistory(score) {
  const user = localStorage.getItem("loggedInUser");
  if (!user) return;

  const allHistories = JSON.parse(localStorage.getItem("userHistories")) || {};

  if (!allHistories[user]) {
    allHistories[user] = [];
  }

  const date = new Date().toLocaleString();
  allHistories[user].push({
    exam: selectedExam,
    score,
    total: questions.length,
    date
  });

  localStorage.setItem("userHistories", JSON.stringify(allHistories));
}

// ======== Save Leaderboard =========
function saveLeaderboard(score) {
  const leaderboard = JSON.parse(localStorage.getItem("leaderboard")) || [];
  const existing = leaderboard.find((u) => u.name === loggedInUser);

  if (existing) {
    existing.bestScore = Math.max(existing.bestScore, score);
    existing.lastExam = selectedExam;
  } else {
    leaderboard.push({
      name: loggedInUser,
      bestScore: score,
      lastExam: selectedExam,
      date: new Date().toLocaleString(),
    });
  }

  leaderboard.sort((a, b) => b.bestScore - a.bestScore);
  localStorage.setItem("leaderboard", JSON.stringify(leaderboard.slice(0, 10)));
}

// ======== Attach Button Event Listeners =========
document.addEventListener("DOMContentLoaded", () => {
  const nextBtn = document.getElementById("nextBtn");
  const prevBtn = document.getElementById("prevBtn");
  const submitBtn = document.getElementById("submitBtn");

  if (nextBtn) nextBtn.addEventListener("click", nextQuestion);
  if (prevBtn) prevBtn.addEventListener("click", prevQuestion);
  if (submitBtn) submitBtn.addEventListener("click", submitTest);
});

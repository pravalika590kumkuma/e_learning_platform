// js/quiz.js
let currentUserData = null;
let currentQuizData = null;
const urlParams = new URLSearchParams(window.location.search);
const quizId = urlParams.get('id');

const titleDisplay = document.getElementById('quiz-title-display');
const quizIframe = document.getElementById('quiz-iframe');
const quizImageContainer = document.getElementById('quiz-image-container');
const quizImagePreview = document.getElementById('quiz-image-preview');
const quizLink = document.getElementById('quiz-link');
const qNavGrid = document.getElementById('q-nav-grid');
const qList = document.getElementById('questions-list');
const resultArea = document.getElementById('quiz-result-area');
const formBtn = document.querySelector('#quiz-submission-form button');

const logActivity = async (actionDesc) => {
  if(!currentUserData) return;
  try {
    return await db.collection("activity_logs").add({
      studentId: currentUserData.uid,
      studentName: currentUserData.name,
      rollno: currentUserData.rollno,
      branch: currentUserData.branch,
      action: actionDesc,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    console.error("Failed to log activity", err);
  }
};

const initQuiz = async () => {
  if (!quizId) {
    titleDisplay.textContent = 'Invalid Quiz ID';
    return;
  }

  try {
    const docSnap = await db.collection("quizzes").doc(quizId).get();
    if (docSnap.exists) {
      currentQuizData = docSnap.data();
      renderQuizUI();
    } else {
      titleDisplay.textContent = 'Quiz not found';
    }
  } catch (err) {
    console.error("Error fetching quiz", err);
  }
};

const renderQuizUI = () => {
  titleDisplay.textContent = currentQuizData.title;
  
  // Handle Document/Image Loading
  if (currentQuizData.documentUrl) {
    const isImage = window.urlHelper.isImageURL(currentQuizData.documentUrl);
    
    // Get appropriate links from urlHelper
    const downloadUrl = window.urlHelper.getDirectLink(currentQuizData.documentUrl, 'download');
    const embedUrl = window.urlHelper.getDirectLink(currentQuizData.documentUrl, 'embed');
    const directUrl = window.urlHelper.getDirectLink(currentQuizData.documentUrl, 'view');

    // Update Download/View link (force download mode)
    quizLink.href = downloadUrl;

    if (isImage) {
      quizImagePreview.src = directUrl;
      quizImageContainer.classList.remove('hidden');
      quizIframe.classList.add('hidden');
    } else {
      quizIframe.src = embedUrl; // Use embed (preview) for iframe
      quizIframe.classList.remove('hidden');
      quizImageContainer.classList.add('hidden');
    }
  } else {
    // No document attached
    document.querySelector('.document-viewer')?.classList.add('hidden');
  }

  qNavGrid.innerHTML = '';
  qList.innerHTML = '';

  const numQuestions = currentQuizData.correctAnswers.length;

  for (let i = 0; i < numQuestions; i++) {
    const qNum = i + 1;
    
    // Sidebar Navigation Grid
    const navBtn = document.createElement('div');
    navBtn.className = 'q-nav-btn unanswered';
    navBtn.id = `nav-btn-${i}`;
    navBtn.textContent = qNum;
    navBtn.addEventListener('click', () => {
      document.getElementById(`q-item-${i}`).scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    qNavGrid.appendChild(navBtn);

    // Question Details in Form
    const qItem = document.createElement('div');
    qItem.className = 'q-item';
    qItem.id = `q-item-${i}`;
    
    qItem.innerHTML = `
      <h5>Question ${qNum}</h5>
      <div class="options-group">
        <label>
          <input type="radio" name="ans-${i}" value="A" class="option-radio">
          <div class="option-label">A</div>
        </label>
        <label>
          <input type="radio" name="ans-${i}" value="B" class="option-radio">
          <div class="option-label">B</div>
        </label>
        <label>
          <input type="radio" name="ans-${i}" value="C" class="option-radio">
          <div class="option-label">C</div>
        </label>
        <label>
          <input type="radio" name="ans-${i}" value="D" class="option-radio">
          <div class="option-label">D</div>
        </label>
      </div>
    `;

    qList.appendChild(qItem);

    // Event listeners to update Status in Navbar
    const radios = qItem.querySelectorAll(`input[name="ans-${i}"]`);
    radios.forEach(r => {
      r.addEventListener('change', () => {
        navBtn.classList.remove('unanswered');
        navBtn.classList.add('answered');
      });
    });
  }
};

document.getElementById('quiz-submission-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  if (!currentQuizData) return;

  let score = 0;
  const numQuestions = currentQuizData.correctAnswers.length;

  // Evaluate
  currentQuizData.correctAnswers.forEach((correctAns, idx) => {
    const selectedObj = document.querySelector(`input[name="ans-${idx}"]:checked`);
    const studentAns = selectedObj ? selectedObj.value : null;

    if (studentAns === correctAns) {
      score++;
    }

    // Disable inputs
    const groupItems = document.querySelectorAll(`input[name="ans-${idx}"]`);
    groupItems.forEach(i => i.disabled = true);
  });

  // Hide button, show result
  formBtn.style.display = 'none';
  resultArea.classList.remove('hidden');
  
  const scoreDisplay = document.getElementById('score-display');
  const scoreMessage = document.getElementById('score-message');
  
  scoreDisplay.textContent = `Score: ${score} / ${numQuestions}`;
  
  if (score === numQuestions) {
    scoreDisplay.style.color = 'var(--success-color)';
    scoreMessage.textContent = 'Excellent! You got all answers correct.';
  } else if (score >= numQuestions / 2) {
    scoreDisplay.style.color = 'var(--text-primary)';
    scoreMessage.textContent = 'Good job! Review the document for mistakes.';
  } else {
    scoreDisplay.style.color = 'var(--danger-color)';
    scoreMessage.textContent = 'Please review the course material carefully.';
  }

  // Submit to DB for Tracking
  try {
    db.collection("quiz_scores").add({
      studentId: currentUserData.uid,
      studentName: currentUserData.name,
      rollno: currentUserData.rollno,
      branch: currentUserData.branch,
      quizId: quizId,
      quizTitle: currentQuizData.title,
      score: score,
      totalQuestions: numQuestions,
      timestamp: new Date().toISOString()
    });
    // Log as general activity
    await logActivity(`Completed Quiz: ${currentQuizData.title} (Score: ${score}/${numQuestions})`);
  } catch(e) { console.error("Could not save score", e); }
});

// Check auth and init
window.checkAuthState("student").then((userData) => {
  currentUserData = userData;
  initQuiz();
}).catch((err) => {
  console.log("Not authorized", err);
});

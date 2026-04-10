// js/faculty.js
let currentUserData = null;

document.getElementById('logout-btn').addEventListener('click', window.logoutUser);

// Tab Navigation Logic
const tabs = document.querySelectorAll('.sidebar-link');
const modules = document.querySelectorAll('.module-section');

const loadSectionData = (targetId) => {
  if(targetId === 'overview-module') fetchOverview();
  if(targetId === 'announcements-module') fetchAnnouncements();
  if(targetId === 'doubts-module') fetchDoubts();
  if(targetId === 'activity-module') fetchActivityLogs();
  
  if(targetId === 'assignments-module') {
    fetchAssignmentSubmissions();
    fetchAssignmentsList();
  }
  if(targetId === 'videos-module') fetchVideosList();
  if(targetId === 'live-module') fetchLiveList();
  if(targetId === 'images-module') fetchImagesList();
  
  if(targetId === 'quizzes-module') {
    fetchQuizScores();
    fetchQuizzesList();
  }
};

const activateTab = (targetId) => {
  tabs.forEach(t => t.classList.remove('active'));
  modules.forEach(m => m.classList.remove('active'));
  
  const tab = document.querySelector(`.sidebar-link[data-target="${targetId}"]`);
  if(tab) {
    tab.classList.add('active');
    const badge = tab.querySelector('.new-badge');
    if(badge) badge.remove();
    let storageKey = targetId.split('-')[0];
    localStorage.setItem(`faculty_last_seen_${storageKey}`, Date.now());
  }
  
  const mod = document.getElementById(targetId);
  if(mod) mod.classList.add('active');

  loadSectionData(targetId);
  if(targetId !== 'overview-module') {
    fetchOverviewCounters(); 
  }
};

tabs.forEach(tab => {
  tab.addEventListener('click', () => activateTab(tab.getAttribute('data-target')));
});

document.querySelectorAll('.overview-card').forEach(card => {
  card.addEventListener('click', () => {
    activateTab(card.getAttribute('data-link'));
  });
});

const showSuccessMsg = (id, text) => {
  const el = document.getElementById(id);
  el.textContent = text;
  setTimeout(() => el.textContent = '', 3000);
}

// Ensure Auth and Get Faculty Data
window.checkAuthState("faculty").then((userData) => {
  currentUserData = userData;
  document.getElementById('user-info').innerHTML = `Prof. ${userData.name} <span class="badge">${userData.branch}</span>`;
  
  setupAssignmentsForm();
  setupVideosForm();
  setupLiveClassForm();
  setupAnnouncementForm();
  setupQuizForm();
  setupImageForm();
  
  activateTab('overview-module');
}).catch((err) => {
  console.log("Not authorized", err);
});

// CREATE FORMS
const setupAssignmentsForm = () => {
  const form = document.getElementById('assignment-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    await db.collection("assignments").add({
      facultyId: currentUserData.uid,
      branch: currentUserData.branch,
      title: document.getElementById('assign-title').value,
      description: document.getElementById('assign-desc').value,
      dueDate: document.getElementById('assign-date').value,
      materialUrl: document.getElementById('assign-url').value || null,
      createdAt: new Date().toISOString()
    });
    form.reset();
    showSuccessMsg('assign-msg', 'Assignment created successfully!');
    fetchAssignmentsList();
  });
};

const setupVideosForm = () => {
  const form = document.getElementById('video-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    await db.collection("videos").add({
      facultyId: currentUserData.uid,
      branch: currentUserData.branch,
      title: document.getElementById('video-title').value,
      videoUrl: document.getElementById('video-url').value,
      createdAt: new Date().toISOString()
    });
    form.reset();
    showSuccessMsg('video-msg', 'Video uploaded successfully!');
    fetchVideosList();
  });
};

const setupLiveClassForm = () => {
  const form = document.getElementById('live-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    await db.collection("live_classes").add({
      facultyId: currentUserData.uid,
      branch: currentUserData.branch,
      title: document.getElementById('live-title').value,
      link: document.getElementById('live-url').value,
      scheduledTime: document.getElementById('live-time').value,
      createdAt: new Date().toISOString()
    });
    form.reset();
    showSuccessMsg('live-msg', 'Live class scheduled successfully!');
    fetchLiveList();
  });
};

const setupQuizForm = () => {
  const form = document.getElementById('quiz-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const answersString = document.getElementById('quiz-answers').value;
    const answersArray = answersString.split(',').map(s => s.trim().toUpperCase());

    await db.collection("quizzes").add({
      facultyId: currentUserData.uid,
      branch: currentUserData.branch,
      title: document.getElementById('quiz-title').value,
      documentUrl: document.getElementById('quiz-url').value,
      correctAnswers: answersArray,
      createdAt: new Date().toISOString()
    });
    form.reset();
    showSuccessMsg('quiz-msg', 'Quiz published successfully!');
    fetchQuizzesList();
  });
};

const setupImageForm = () => {
  const form = document.getElementById('image-form');
  if(!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    await db.collection("images").add({
      facultyId: currentUserData.uid,
      facultyName: currentUserData.name,
      branch: currentUserData.branch,
      title: document.getElementById('image-title').value,
      description: document.getElementById('image-desc').value,
      url: document.getElementById('image-url').value,
      createdAt: new Date().toISOString()
    });
    form.reset();
    showSuccessMsg('image-msg', 'Image shared successfully!');
    fetchImagesList();
  });
};

const setupAnnouncementForm = () => {
  const form = document.getElementById('announcement-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    await db.collection("announcements").add({
      facultyId: currentUserData.uid,
      facultyName: currentUserData.name,
      branch: currentUserData.branch,
      content: document.getElementById('ann-content').value,
      createdAt: new Date().toISOString()
    });
    form.reset();
    fetchAnnouncements();
  });
};


// GENERIC DELETE ATTACHER
const attachDeleteEvents = (className, collectionName, callback) => {
  document.querySelectorAll(className).forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const id = e.currentTarget.getAttribute('data-id');
      await db.collection(collectionName).doc(id).delete();
      callback();
    });
  });
};

// FETCH LISTS FOR DELETION
const fetchAnnouncements = async () => {
  if(!currentUserData) return;
  const snapshot = await db.collection("announcements").where("branch", "==", currentUserData.branch).get();
  const list = document.getElementById('announcement-list');
  list.innerHTML = '';
  if (snapshot.empty) return list.innerHTML = '<p class="text-secondary">No active announcements.</p>';
  
  const sortedDocs = snapshot.docs.sort((a,b) => new Date(b.data().createdAt) - new Date(a.data().createdAt));
  sortedDocs.forEach((docSnap) => {
    const data = docSnap.data();
    const deleteBtn = data.facultyId === currentUserData.uid ? 
      `<button class="btn btn-danger btn-small delete-ann" data-id="${docSnap.id}"><i class="fa-solid fa-trash"></i></button>` : '';
    
    list.innerHTML += `<div class="item-card">
      <div style="display: flex; justify-content: space-between;">
        <p>${data.content}</p>
        ${deleteBtn}
      </div>
      <small class="fs-sm">${new Date(data.createdAt).toLocaleString()} - Prof. ${data.facultyName || 'Unknown'}</small>
    </div>`;
  });
  attachDeleteEvents('.delete-ann', "announcements", fetchAnnouncements);
};

const fetchAssignmentsList = async () => {
  if(!currentUserData) return;
  const snapshot = await db.collection("assignments").where("branch", "==", currentUserData.branch).get();
  const list = document.getElementById('faculty-assignment-list');
  list.innerHTML = '';
  if (snapshot.empty) return list.innerHTML = '<p class="text-secondary">No active assignments.</p>';
  
  snapshot.forEach((docSnap) => {
    const data = docSnap.data();
    const deleteBtn = data.facultyId === currentUserData.uid ? `<button class="btn btn-danger btn-small del-assign" data-id="${docSnap.id}"><i class="fa-solid fa-trash"></i></button>` : '';
    const linkHTML = data.materialUrl ? `<a href="${window.urlHelper.getDirectLink(data.materialUrl, 'view')}" target="_blank" class="fs-sm"><i class="fa-solid fa-link"></i> View Material</a>` : '';
    list.innerHTML += `<div class="item-card" style="display:flex; justify-content: space-between; align-items:center;">
      <div><h4 class="text-primary">${data.title}</h4><p class="fs-sm mb-1">Due: ${data.dueDate}</p>${linkHTML}</div>
      ${deleteBtn}
    </div>`;
  });
  attachDeleteEvents('.del-assign', "assignments", fetchAssignmentsList);
};

const fetchVideosList = async () => {
  if(!currentUserData) return;
  const snapshot = await db.collection("videos").where("branch", "==", currentUserData.branch).get();
  const list = document.getElementById('faculty-video-list');
  list.innerHTML = '';
  if (snapshot.empty) return list.innerHTML = '<p class="text-secondary">No active videos.</p>';
  
  snapshot.forEach((docSnap) => {
    const data = docSnap.data();
    const deleteBtn = data.facultyId === currentUserData.uid ? `<button class="btn btn-danger btn-small del-video" data-id="${docSnap.id}"><i class="fa-solid fa-trash"></i></button>` : '';
    list.innerHTML += `<div class="item-card" style="display:flex; justify-content: space-between; align-items:center;">
      <div><h4 class="text-primary">${data.title}</h4><a href="${window.urlHelper.getDirectLink(data.videoUrl, 'view')}" target="_blank" class="fs-sm">View Link</a></div>
      ${deleteBtn}
    </div>`;
  });
  attachDeleteEvents('.del-video', "videos", fetchVideosList);
};

const fetchLiveList = async () => {
  if(!currentUserData) return;
  const snapshot = await db.collection("live_classes").where("branch", "==", currentUserData.branch).get();
  const list = document.getElementById('faculty-live-list');
  list.innerHTML = '';
  if (snapshot.empty) return list.innerHTML = '<p class="text-secondary">No scheduled classes.</p>';
  
  snapshot.forEach((docSnap) => {
    const data = docSnap.data();
    const deleteBtn = data.facultyId === currentUserData.uid ? `<button class="btn btn-danger btn-small del-live" data-id="${docSnap.id}"><i class="fa-solid fa-trash"></i></button>` : '';
    list.innerHTML += `<div class="item-card" style="display:flex; justify-content: space-between; align-items:center;">
      <div><h4 class="text-primary">${data.title}</h4><p class="fs-sm mb-0">${new Date(data.scheduledTime).toLocaleString()}</p></div>
      ${deleteBtn}
    </div>`;
  });
  attachDeleteEvents('.del-live', "live_classes", fetchLiveList);
};

const fetchImagesList = async () => {
  if(!currentUserData) return;
  const snapshot = await db.collection("images").where("branch", "==", currentUserData.branch).get();
  const list = document.getElementById('faculty-image-list');
  list.innerHTML = '';
  if (snapshot.empty) return list.innerHTML = '<p class="text-secondary">No active images.</p>';
  
  snapshot.forEach((docSnap) => {
    const data = docSnap.data();
    const deleteBtn = data.facultyId === currentUserData.uid ? `<button class="btn btn-danger btn-small del-image" data-id="${docSnap.id}"><i class="fa-solid fa-trash"></i></button>` : '';
    list.innerHTML += `<div class="item-card" style="display:flex; justify-content: space-between; align-items:center;">
      <div><h4 class="text-primary">${data.title}</h4><p class="fs-sm mb-0">By: ${data.facultyName}</p></div>
      ${deleteBtn}
    </div>`;
  });
  attachDeleteEvents('.del-image', "images", fetchImagesList);
};

const fetchQuizzesList = async () => {
  if(!currentUserData) return;
  const snapshot = await db.collection("quizzes").where("branch", "==", currentUserData.branch).get();
  const list = document.getElementById('faculty-quiz-list');
  list.innerHTML = '';
  if (snapshot.empty) return list.innerHTML = '<p class="text-secondary">No active quizzes.</p>';
  
  snapshot.forEach((docSnap) => {
    const data = docSnap.data();
    const deleteBtn = data.facultyId === currentUserData.uid ? `<button class="btn btn-danger btn-small del-quiz" data-id="${docSnap.id}"><i class="fa-solid fa-trash"></i></button>` : '';
    list.innerHTML += `<div class="item-card" style="display:flex; justify-content: space-between; align-items:center;">
      <div><h4 class="text-primary">${data.title}</h4></div>
      ${deleteBtn}
    </div>`;
  });
  attachDeleteEvents('.del-quiz', "quizzes", fetchQuizzesList);
};


// OVERVIEW COUNT FETCH & ALERTS
const getAndMarkCount = async (collectionName, domIdBase, tabTargetId, timestampField="createdAt") => {
  let query = db.collection(collectionName).where("branch", "==", currentUserData.branch);
  if(collectionName === "users") query = query.where("role", "==", "student");
  
  const snapshot = await query.get();
  const internalStorageKey = tabTargetId.split('-')[0];
  const lastSeen = localStorage.getItem(`faculty_last_seen_${internalStorageKey}`) || 0;
  
  let total = 0;
  let newCount = 0;

  snapshot.forEach(doc => {
    total++;
    const createdTime = new Date(doc.data()[timestampField]).getTime();
    if (createdTime > lastSeen) newCount++;
  });

  const countSpan = document.getElementById(`count-${domIdBase}`);
  if(!countSpan) return total; 
  
  if (newCount > 0) {
    countSpan.innerHTML = `${total} &nbsp;<span style="color: var(--danger-color); font-size: 0.8rem;">(+${newCount} New)</span>`;
    const tab = document.querySelector(`.sidebar-link[data-target="${tabTargetId}"]`);
    if(tab && !tab.querySelector('.new-badge') && !tab.classList.contains('active')) {
      tab.innerHTML += ` <span class="new-badge" style="color: var(--danger-color); font-size: 0.6rem; vertical-align: super;">🔴</span>`;
    }
  } else {
    countSpan.textContent = total;
  }
  return total;
};

const fetchOverviewCounters = async () => {
  if(!currentUserData) return;
  await getAndMarkCount("doubts", "doubts", "doubts-module");
  await getAndMarkCount("activity_logs", "activity", "activity-module", "timestamp");
  await getAndMarkCount("assignment_submissions", "submissions", "assignments-module", "submittedAt");
  await getAndMarkCount("quiz_scores", "quiz_scores", "quizzes-module", "timestamp");
};

const fetchStudentsList = async () => {
  const snapshot = await db.collection("users").where("role", "==", "student").where("branch", "==", currentUserData.branch).get();
  const list = document.getElementById('students-list');
  list.innerHTML = '';
  document.getElementById('count-students').textContent = snapshot.size;

  if(snapshot.empty) return list.innerHTML = '<p class="text-secondary fs-sm">No students registered.</p>';

  snapshot.forEach(doc => {
    const s = doc.data();
    const div = document.createElement('div');
    div.className = 'item-card';
    div.style.display = 'flex';
    div.style.alignItems = 'center';
    div.style.gap = '1rem';
    div.style.cursor = 'pointer';
    div.style.transition = 'var(--transition)';
    
    div.innerHTML = `
      <i class="fa-solid fa-user-graduate text-primary" style="font-size: 1.5rem;"></i>
      <div><h4 style="margin: 0;">${s.name}</h4><small class="text-secondary">Roll No: ${s.rollno}</small></div>
      <div style="margin-left: auto;"><button class="btn btn-outline btn-small">Analysis</button></div>
    `;
    
    div.addEventListener('click', () => showStudentAnalysis(s.uid, s.name));
    list.appendChild(div);
  });
};

const showStudentAnalysis = async (studentId, studentName) => {
  const modal = document.getElementById('analysis-modal');
  document.getElementById('analysis-student-name').textContent = `Analysis: ${studentName}`;
  modal.classList.remove('hidden');

  // Loading states
  document.getElementById('analysis-quizzes-list').innerHTML = 'Loading...';
  document.getElementById('analysis-assignments-list').innerHTML = 'Loading...';
  document.getElementById('analysis-activity-list').innerHTML = 'Loading...';
  document.getElementById('analysis-avg-score').textContent = '-%';
  document.getElementById('analysis-total-activities').textContent = '0';

  try {
    // 1. Fetch Quiz Scores
    const quizSnap = await db.collection("quiz_scores").where("studentId", "==", studentId).get();
    let totalScore = 0;
    let totalPossible = 0;
    let quizHTML = '';

    if (quizSnap.empty) {
      quizHTML = '<p class="text-secondary">No quizzes attempted.</p>';
    } else {
      quizSnap.forEach(doc => {
        const d = doc.data();
        totalScore += d.score;
        totalPossible += d.totalQuestions;
        quizHTML += `<div style="padding: 0.5rem; border-bottom: 1px solid rgba(255,255,255,0.05);">
          <strong>${d.quizTitle}</strong>: ${d.score}/${d.totalQuestions} 
          <small class="text-secondary">(${new Date(d.timestamp).toLocaleDateString()})</small>
        </div>`;
      });
      const avg = totalPossible > 0 ? Math.round((totalScore / totalPossible) * 100) : 0;
      document.getElementById('analysis-avg-score').textContent = `${avg}%`;
    }
    document.getElementById('analysis-quizzes-list').innerHTML = quizHTML;

    // 2. Fetch Assignments
    const assignSnap = await db.collection("assignment_submissions").where("studentId", "==", studentId).get();
    let assignHTML = '';
    if (assignSnap.empty) {
      assignHTML = '<p class="text-secondary">No assignments submitted.</p>';
    } else {
      assignSnap.forEach(doc => {
        const d = doc.data();
        assignHTML += `<div style="padding: 0.5rem; border-bottom: 1px solid rgba(255,255,255,0.05); display: flex; justify-content: space-between;">
          <span>Submitted on ${new Date(d.submittedAt).toLocaleDateString()}</span>
          <a href="${d.submissionUrl}" target="_blank" class="text-primary">View</a>
        </div>`;
      });
    }
    document.getElementById('analysis-assignments-list').innerHTML = assignHTML;

    // 3. Fetch Activity Logs
    const activitySnap = await db.collection("activity_logs").where("studentId", "==", studentId).get();
    let activityHTML = '';
    document.getElementById('analysis-total-activities').textContent = activitySnap.size;

    if (activitySnap.empty) {
      activityHTML = '<p class="text-secondary">No interaction history found.</p>';
    } else {
      const sorted = activitySnap.docs.sort((a,b) => new Date(b.data().timestamp) - new Date(a.data().timestamp));
      sorted.slice(0, 10).forEach(doc => {
        const d = doc.data();
        activityHTML += `<div style="padding: 0.4rem; border-left: 2px solid var(--accent-color); margin-bottom: 0.5rem; background: rgba(255,255,255,0.02);">
          <p style="margin:0;">${d.action}</p>
          <small class="text-secondary">${new Date(d.timestamp).toLocaleString()}</small>
        </div>`;
      });
    }
    document.getElementById('analysis-activity-list').innerHTML = activityHTML;

  } catch (err) {
    console.error("Error loading analysis", err);
  }
};

document.getElementById('close-analysis').addEventListener('click', () => {
  document.getElementById('analysis-modal').classList.add('hidden');
});

const fetchOverview = async () => {
  fetchOverviewCounters();
  fetchStudentsList();
};

// DATA FETCHERS
const fetchAssignmentSubmissions = async () => {
  if(!currentUserData) return;
  const snapshot = await db.collection("assignment_submissions").where("branch", "==", currentUserData.branch).get();
  const list = document.getElementById('submissions-list');
  list.innerHTML = '';
  if (snapshot.empty) return list.innerHTML = '<p class="text-secondary">No submissions yet.</p>';

  const sortedDocs = snapshot.docs.sort((a,b) => new Date(b.data().submittedAt) - new Date(a.data().submittedAt));
  sortedDocs.forEach((docSnap) => {
    const data = docSnap.data();
    list.innerHTML += `<div class="item-card">
      <div style="display: flex; justify-content: space-between; align-items: start;">
        <div><h4 style="color: var(--accent-color); margin-bottom: 0.2rem;">${data.studentName}</h4>
        <p class="fs-sm text-secondary">Submitted: ${new Date(data.submittedAt).toLocaleString()}</p></div>
        <a href="${data.submissionUrl}" target="_blank" class="btn btn-outline btn-small"><i class="fa-solid fa-link"></i> View Work</a>
      </div>
    </div>`;
  });
};

const fetchQuizScores = async () => {
  if(!currentUserData) return;
  const snapshot = await db.collection("quiz_scores").where("branch", "==", currentUserData.branch).get();
  const list = document.getElementById('quiz-scores-list');
  list.innerHTML = '';
  if (snapshot.empty) return list.innerHTML = '<p class="text-secondary">No quiz scores recorded.</p>';

  const sortedDocs = snapshot.docs.sort((a,b) => new Date(b.data().timestamp) - new Date(a.data().timestamp));
  sortedDocs.forEach((docSnap) => {
    const data = docSnap.data();
    list.innerHTML += `<div class="item-card">
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <div><h4 style="color: var(--text-primary); margin-bottom: 0.2rem;">${data.studentName} (${data.rollno})</h4>
        <p class="fs-sm text-secondary">Quiz: ${data.quizTitle}</p></div>
        <div style="text-align: right;"><h3 style="color: var(--accent-color); margin: 0;">${data.score} / ${data.totalQuestions}</h3>
        <small class="fs-sm text-secondary">${new Date(data.timestamp).toLocaleString()}</small></div>
      </div>
    </div>`;
  });
};

// DOUBTS - SINGLE ANSWER LOGIC
const fetchDoubts = async () => {
  if(!currentUserData) return;
  const snapshot = await db.collection("doubts").where("branch", "==", currentUserData.branch).get();
  const list = document.getElementById('doubts-list');
  list.innerHTML = '';
  if (snapshot.empty) return list.innerHTML = '<p class="text-secondary">No incoming doubts.</p>';

  const sortedDocs = snapshot.docs.sort((a,b) => new Date(b.data().createdAt) - new Date(a.data().createdAt));
  sortedDocs.forEach((docSnap) => {
    const data = docSnap.data();
    const id = docSnap.id;
    
    let repliesHTML = '';
    let hasReplies = false;
    if (data.replies && data.replies.length > 0) {
      hasReplies = true;
      repliesHTML = data.replies.map(r => `
        <div style="margin-top: 0.5rem; padding: 0.5rem; background: rgba(59, 130, 246, 0.1); border-left: 3px solid var(--accent-color);">
          <strong>${r.facultyName}:</strong> ${r.text}
        </div>
      `).join('');
    }

    let replyFormHTML = '';
    // Rules: Disable reply array completely if another faculty answered
    if(!hasReplies) {
      replyFormHTML = `
      <div style="display: flex; gap: 0.5rem; margin-top: 1rem;">
        <input type="text" id="reply-input-${id}" class="form-control" placeholder="Type a reply..." style="padding: 0.4rem; font-size: 0.9rem;">
        <button class="btn btn-primary btn-small reply-btn" data-id="${id}">Reply</button>
      </div>`;
    } else {
      replyFormHTML = `<p class="fs-sm text-secondary mt-1"><i class="fa-solid fa-lock"></i> This doubt has been resolved.</p>`;
    }

    const deleteHTML = `<button class="btn btn-danger btn-small delete-doubt" data-id="${id}"><i class="fa-solid fa-trash"></i></button>`;

    const div = document.createElement('div');
    div.className = 'item-card';
    div.innerHTML = `
      <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
        <strong>Question from Student:</strong>
        ${deleteHTML}
      </div>
      <p style="font-size: 1.1rem; color: var(--text-primary); margin-bottom: 1rem;">${data.text}</p>
      <div class="replies-section">${repliesHTML}</div>
      ${replyFormHTML}
    `;
    list.appendChild(div);
  });

  attachDeleteEvents('.delete-doubt', "doubts", fetchDoubts);

  document.querySelectorAll('.reply-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const id = e.currentTarget.getAttribute('data-id');
      const text = document.getElementById(`reply-input-${id}`).value;
      if (!text) return;
      
      await db.collection("doubts").doc(id).update({
        replies: firebase.firestore.FieldValue.arrayUnion({
          facultyName: currentUserData.name,
          text: text,
          createdAt: new Date().toISOString()
        })
      });
      fetchDoubts();
    });
  });
};

// ACTIVITY LOGS
const fetchActivityLogs = async () => {
  if(!currentUserData) return;
  const snapshot = await db.collection("activity_logs").where("branch", "==", currentUserData.branch).get();
  const list = document.getElementById('activity-list');
  list.innerHTML = '';
  if (snapshot.empty) return list.innerHTML = '<p class="text-secondary">No recent student activity.</p>';

  const sortedDocs = snapshot.docs.sort((a,b) => new Date(b.data().timestamp) - new Date(a.data().timestamp));
  sortedDocs.forEach((docSnap) => {
    const data = docSnap.data();
    list.innerHTML += `
      <div style="padding: 0.8rem; border-bottom: 1px solid rgba(255,255,255,0.1);">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <div>
            <strong style="color: var(--accent-color);">${data.studentName} (${data.rollno})</strong>
            <p style="margin: 0.2rem 0;">${data.action}</p>
          </div>
          <small class="text-secondary">${new Date(data.timestamp).toLocaleString()}</small>
        </div>
      </div>
    `;
  });
};

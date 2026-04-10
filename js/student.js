// js/student.js
let currentUserData = null;

document.getElementById('logout-btn').addEventListener('click', window.logoutUser);

// Activity Logger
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

// Tab Navigation Logic
const tabs = document.querySelectorAll('.sidebar-link');
const modules = document.querySelectorAll('.module-section');

const loadSectionData = (targetId) => {
  if(targetId === 'overview-module') fetchOverview();
  if(targetId === 'announcements-module') fetchAnnouncements();
  if(targetId === 'videos-module') fetchVideos();
  if(targetId === 'live-module') fetchLiveClasses();
  if(targetId === 'assignments-module') fetchAssignments();
  if(targetId === 'images-module') fetchImages();
  if(targetId === 'quizzes-module') fetchQuizzes();
  if(targetId === 'doubts-module') fetchDoubts();
};

const activateTab = (targetId) => {
  tabs.forEach(t => t.classList.remove('active'));
  modules.forEach(m => m.classList.remove('active'));
  
  const tab = document.querySelector(`.sidebar-link[data-target="${targetId}"]`);
  if(tab) {
    tab.classList.add('active');
    // Clear badge visually
    const badge = tab.querySelector('.new-badge');
    if(badge) badge.remove();

    // Map targetId to storage key
    let storageKey = targetId.split('-')[0]; // e.g., 'announcements'
    if(storageKey === 'live') storageKey = 'live_classes';
    localStorage.setItem(`last_seen_${storageKey}`, Date.now());
  }
  
  const mod = document.getElementById(targetId);
  if(mod) mod.classList.add('active');

  loadSectionData(targetId);
  if(targetId !== 'overview-module') {
    // Re-check overview silently to clear marks
    fetchOverviewCounters(); 
  }
};

tabs.forEach(tab => {
  tab.addEventListener('click', () => {
    activateTab(tab.getAttribute('data-target'));
  });
});

// Overview Cards Navigation
document.querySelectorAll('.overview-card').forEach(card => {
  card.addEventListener('click', () => {
    const targetLink = card.getAttribute('data-link');
    activateTab(targetLink);
  });
});

window.checkAuthState("student").then((userData) => {
  currentUserData = userData;
  document.getElementById('user-info').innerHTML = `${userData.name} <span class="badge">${userData.branch}</span>`;
  
  // Setup forms
  setupDoubtForm();
  
  // Load default tab
  activateTab('overview-module');
}).catch((err) => {
  console.log("Not authorized", err);
});


// OVERVIEW COUNT FETCH & NEW ALERTS
const getAndMarkCount = async (collectionName, domIdBase, tabTargetId) => {
  const snapshot = await db.collection(collectionName).where("branch", "==", currentUserData.branch).get();
  const lastSeen = localStorage.getItem(`last_seen_${collectionName}`) || 0;
  
  let total = 0;
  let newCount = 0;

  snapshot.forEach(doc => {
    total++;
    const createdTime = new Date(doc.data().createdAt).getTime();
    if (createdTime > lastSeen) {
      newCount++;
    }
  });

  const countSpan = document.getElementById(`count-${domIdBase}`);
  
  if (newCount > 0) {
    countSpan.innerHTML = `${total} &nbsp;<span style="color: var(--danger-color); font-size: 0.8rem;">(+${newCount} New)</span>`;
    
    // Add red dot to sidebar
    const tab = document.querySelector(`.sidebar-link[data-target="${tabTargetId}"]`);
    if(tab && !tab.querySelector('.new-badge') && !tab.classList.contains('active')) {
      tab.innerHTML += ` <span class="new-badge" style="color: var(--danger-color); font-size: 0.6rem; vertical-align: super;">🔴</span>`;
    }
  } else {
    countSpan.textContent = total;
  }
};

const fetchOverviewCounters = async () => {
  if(!currentUserData) return;
  await getAndMarkCount("announcements", "announcements", "announcements-module");
  await getAndMarkCount("videos", "videos", "videos-module");
  await getAndMarkCount("live_classes", "live", "live-module");
  await getAndMarkCount("assignments", "assignments", "assignments-module");
  await getAndMarkCount("images", "images", "images-module");
  await getAndMarkCount("quizzes", "quizzes", "quizzes-module");
};

const fetchFacultyDir = async () => {
  const snapshot = await db.collection("users")
    .where("role", "==", "faculty")
    .where("branch", "==", currentUserData.branch)
    .get();
  
  const list = document.getElementById('faculty-list');
  list.innerHTML = '';
  
  if(snapshot.empty) {
    list.innerHTML = '<p class="text-secondary fs-sm">No faculty assigned yet.</p>';
    return;
  }

  snapshot.forEach(doc => {
    const f = doc.data();
    list.innerHTML += `<div class="item-card" style="display: flex; align-items: center; gap: 1rem;">
      <i class="fa-solid fa-chalkboard-user text-primary" style="font-size: 1.5rem;"></i>
      <div>
        <h4 style="margin: 0;">Prof. ${f.name}</h4>
        <small class="text-secondary">${f.email}</small>
      </div>
    </div>`;
  });
};

const fetchOverview = async () => {
  fetchOverviewCounters();
  fetchFacultyDir();
};

// ANNOUNCEMENTS
const fetchAnnouncements = async () => {
  if(!currentUserData) return;
  const snapshot = await db.collection("announcements").where("branch", "==", currentUserData.branch).get();
  const list = document.getElementById('announcement-list');
  list.innerHTML = '';
  
  if (snapshot.empty) {
    list.innerHTML = '<p class="text-secondary">No recent announcements.</p>';
    return;
  }
  const sortedDocs = snapshot.docs.sort((a,b) => new Date(b.data().createdAt) - new Date(a.data().createdAt));
  sortedDocs.forEach((docSnap) => {
    const data = docSnap.data();
    const div = document.createElement('div');
    div.className = 'item-card';
    div.innerHTML = `
      <p style="font-size: 1.1rem; color: var(--text-primary);">${data.content}</p>
      <small style="color: var(--accent-color); font-weight: bold;">Prof. ${data.facultyName}</small>
      <small class="fs-sm" style="margin-left: 1rem;">${new Date(data.createdAt).toLocaleString()}</small>
    `;
    list.appendChild(div);
  });
};

// VIDEOS
const fetchVideos = async () => {
  if(!currentUserData) return;
  const snapshot = await db.collection("videos").where("branch", "==", currentUserData.branch).get();
  const list = document.getElementById('video-list');
  list.innerHTML = '';
  if(snapshot.empty) {
    list.innerHTML = '<p class="text-secondary fs-sm">No videos uploaded.</p>';
    return;
  }
  
  snapshot.forEach(docSnap => {
    const d = docSnap.data();
    const div = document.createElement('div');
    div.className = 'item-card';
    const directUrl = window.urlHelper.getDirectLink(d.videoUrl);

    let mediaHTML = `<a href="${directUrl}" target="_blank" class="btn btn-primary btn-small mt-1 ex-link"><i class="fa-solid fa-play"></i> Watch / Download Video</a>`;
    
    try {
        const urlObj = new URL(d.videoUrl);
        const urlLower = urlObj.pathname.toLowerCase();
        if(urlLower.endsWith('.mp4')) {
          mediaHTML = `<video controls class="media-player" style="width: 100%; margin-top: 10px; border-radius: 8px;"><source src="${d.videoUrl}" type="video/mp4">Your browser does not support the video tag.</video>`;
        } else if (urlLower.endsWith('.mp3')) {
          mediaHTML = `<audio controls class="media-player" style="width: 100%; margin-top: 10px;"><source src="${d.videoUrl}" type="audio/mpeg">Your browser does not support the audio element.</audio>`;
        }
    } catch(e) { /* fallback to link if invalid URL */ }

    div.innerHTML = `<h4 class="text-primary">${d.title}</h4>${mediaHTML}`;
    
    // Attach Tracking
    const link = div.querySelector('.ex-link');
    if(link) {
      link.addEventListener('click', async (e) => {
        e.preventDefault();
        await logActivity(`Clicked External Link for Video: ${d.title}`);
        window.open(directUrl, '_blank');
      });
    }
    const player = div.querySelector('.media-player');
    if(player) {
      player.addEventListener('play', async () => await logActivity(`Played Media: ${d.title}`), { once: true });
    }

    list.appendChild(div);
  });
};

// LIVE CLASSES
const fetchLiveClasses = async () => {
  if(!currentUserData) return;
  const snapshot = await db.collection("live_classes").where("branch", "==", currentUserData.branch).get();
  const list = document.getElementById('live-list');
  list.innerHTML = '';
  if(snapshot.empty) {
    list.innerHTML = '<p class="text-secondary fs-sm">No live classes scheduled.</p>';
    return;
  }
  snapshot.forEach(docSnap => {
    const d = docSnap.data();
    const div = document.createElement('div');
    div.className = 'item-card';
    div.innerHTML = `<h4 class="text-primary">${d.title}</h4><p class="text-secondary mb-1"><i class="fa-regular fa-calendar"></i> ${new Date(d.scheduledTime).toLocaleString()}</p><a href="${d.link}" target="_blank" class="btn btn-primary btn-small join-class">Join Class</a>`;
    
    const joinBtn = div.querySelector('.join-class');
    joinBtn.addEventListener('click', async (e) => {
        e.preventDefault();
        await logActivity(`Joined Live Class: ${d.title}`);
        window.open(d.link, '_blank');
    });

    list.appendChild(div);
  });
};

// ASSIGNMENTS
const fetchAssignments = async () => {
  if(!currentUserData) return;
  const snapshot = await db.collection("assignments").where("branch", "==", currentUserData.branch).get();
  const list = document.getElementById('assign-list');
  list.innerHTML = '';
  if(snapshot.empty) {
    list.innerHTML = '<p class="text-secondary fs-sm">No assignments uploaded.</p>';
    return;
  }

  snapshot.forEach(docSnap => {
    const d = docSnap.data();
    const assignmentId = docSnap.id;
    const div = document.createElement('div');
    div.className = 'item-card';
    div.innerHTML = `
      <h4 class="text-primary">${d.title}</h4>
      <p class="fs-sm mb-1">${d.description}</p>
      <p class="text-secondary mb-1"><i class="fa-regular fa-clock"></i> Due: <span style="color: var(--danger-color);">${d.dueDate}</span></p>
      
      ${d.materialUrl ? `
      <div style="margin: 1rem 0;">
        <a href="${window.urlHelper.getDirectLink(d.materialUrl, 'download')}" target="_blank" class="btn btn-outline btn-small" style="width: 100%; border-color: var(--accent-color); color: var(--accent-color);">
          <i class="fa-solid fa-download"></i> Download / View Assignment Material
        </a>
      </div>` : ''}
      <div style="background: rgba(0,0,0,0.2); padding: 1rem; border-radius: 8px; margin-top: 1rem;">
        <h5 class="mb-1">Student Submission</h5>
        <form id="submit-form-${assignmentId}" class="submit-form" style="display: flex; gap: 0.5rem; align-items: stretch;">
          <input type="url" id="submit-url-${assignmentId}" class="form-control" style="flex: 1;" placeholder="Submit your Google Drive/Doc link here..." required>
          <button type="submit" class="btn btn-primary btn-small" style="margin: 0;">Submit</button>
        </form>
        <p id="submit-msg-${assignmentId}" class="fs-sm mt-1" style="color: var(--success-color); display: none;">Submitted successfully!</p>
      </div>
    `;
    list.appendChild(div);

    const form = document.getElementById(`submit-form-${assignmentId}`);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const url = document.getElementById(`submit-url-${assignmentId}`).value;
      await db.collection("assignment_submissions").add({
        assignmentId: assignmentId,
        studentId: currentUserData.uid,
        studentName: currentUserData.name,
        branch: currentUserData.branch,
        submissionUrl: url,
        submittedAt: new Date().toISOString()
      });
      document.getElementById(`submit-msg-${assignmentId}`).style.display = 'block';
      logActivity(`Submitted Assignment: ${d.title}`);
      form.reset();
    });
  });
};

// IMAGES
const fetchImages = async () => {
  if(!currentUserData) return;
  const snapshot = await db.collection("images").where("branch", "==", currentUserData.branch).get();
  const list = document.getElementById('images-list');
  list.innerHTML = '';
  if(snapshot.empty) {
    list.innerHTML = '<p class="text-secondary fs-sm">No images shared.</p>';
    return;
  }
  
  snapshot.forEach(docSnap => {
    const d = docSnap.data();
    const div = document.createElement('div');
    div.className = 'item-card';
    div.innerHTML = `
      <h4 class="text-primary mb-1">${d.title}</h4>
      <small style="color: var(--accent-color); font-weight: bold; margin-bottom: 0.5rem; display: block;">Prof. ${d.facultyName}</small>
      ${d.description ? `<p class="fs-sm text-secondary mb-2">${d.description}</p>` : ''}
      <div style="position: relative;">
        <img src="${window.urlHelper.getDirectLink(d.url, 'view')}" alt="${d.title}" class="trackable-img" style="width: 100%; border-radius: 6px; box-shadow: 0 4px 6px rgba(0,0,0,0.3); cursor: pointer;">
        <a href="${window.urlHelper.getDirectLink(d.url, 'download')}" target="_blank" download="${d.title}" class="btn btn-primary btn-small" style="position: absolute; bottom: 10px; right: 10px; opacity: 0.9;">
          <i class="fa-solid fa-download"></i> Download / View
        </a>
      </div>
    `;
    
    const img = div.querySelector('.trackable-img');
    img.addEventListener('click', async () => await logActivity(`Viewed Image Note: ${d.title}`), { once: true });

    list.appendChild(div);
  });
};

// QUIZZES
const fetchQuizzes = async () => {
  if(!currentUserData) return;
  const snapshot = await db.collection("quizzes").where("branch", "==", currentUserData.branch).get();
  const list = document.getElementById('quiz-list-container');
  list.innerHTML = '';
  document.getElementById('quiz-interactive')?.classList.add('hidden');
  
  if (snapshot.empty) {
    list.innerHTML = '<p class="text-secondary">No quizzes.</p>';
    return;
  }
  
  snapshot.forEach((docSnap) => {
    const data = docSnap.data();
    const quizId = docSnap.id;
    const div = document.createElement('div');
    div.className = 'item-card';
    div.style.cursor = 'pointer';
    div.style.border = '1px solid var(--accent-color)';
    div.innerHTML = `
      <h3 style="color: var(--text-primary);"><i class="fa-solid fa-file-lines text-gradient"></i> ${data.title}</h3>
      <p class="fs-sm mt-1">Click to attempt.</p>
    `;
    div.addEventListener('click', async () => {
      await logActivity(`Started Quiz: ${data.title}`);
      window.location.href = `quiz.html?id=${quizId}`;
    });
    list.appendChild(div);
  });
};

// DOUBTS
const setupDoubtForm = () => {
  const form = document.getElementById('doubt-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    await db.collection("doubts").add({
      studentId: currentUserData.uid,
      studentName: currentUserData.name,
      branch: currentUserData.branch,
      text: document.getElementById('doubt-content').value,
      createdAt: new Date().toISOString(),
      replies: []
    });
    form.reset();
    fetchDoubts();
  });
};

const fetchDoubts = async () => {
  if(!currentUserData) return;
  const snapshot = await db.collection("doubts").where("branch", "==", currentUserData.branch).get();
  const list = document.getElementById('doubts-list');
  list.innerHTML = '';
  
  if (snapshot.empty) {
    list.innerHTML = '<p class="text-secondary">No doubts posted yet.</p>';
    return;
  }

  const sortedDocs = snapshot.docs.sort((a,b) => new Date(b.data().createdAt) - new Date(a.data().createdAt));

  sortedDocs.forEach((docSnap) => {
    const data = docSnap.data();
    const id = docSnap.id;
    
    let repliesHTML = '';
    if (data.replies && data.replies.length > 0) {
      repliesHTML = data.replies.map(r => `
        <div style="margin-top: 0.5rem; padding: 0.5rem; background: rgba(59, 130, 246, 0.1); border-left: 3px solid var(--accent-color);">
          <strong>Prof. ${r.facultyName}:</strong> ${r.text}
        </div>
      `).join('');
    }

    const deleteBtnHTML = data.studentId === currentUserData.uid ? 
      `<button class="btn btn-danger btn-small delete-doubt" data-id="${id}"><i class="fa-solid fa-trash"></i></button>` : '';

    const div = document.createElement('div');
    div.className = 'item-card';
    div.innerHTML = `
      <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
        <strong><i class="fa-solid fa-user"></i> ${data.studentName}:</strong>
        ${deleteBtnHTML}
      </div>
      <p style="font-size: 1.1rem; color: var(--text-primary); margin-bottom: 1rem;">${data.text}</p>
      
      <div class="replies-section">
        ${repliesHTML}
      </div>
    `;
    list.appendChild(div);
  });

  // Attach Delete Events for own doubts
  document.querySelectorAll('.delete-doubt').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const id = e.currentTarget.getAttribute('data-id');
      await db.collection("doubts").doc(id).delete();
      fetchDoubts();
    });
  });
};


const loginInput = document.getElementById('login_input');
const passwordInput = document.getElementById('password_input');
const loginButton = document.getElementById('login_button');
const messageBox = document.getElementById('message_box');
const roleStudent = document.getElementById('role_student');
const roleTeacher = document.getElementById('role_teacher');
const registerButton = document.getElementById('register_button');


function showMessage(element, text, color) {
    if (!element) return;
    element.textContent = text;
    element.style.color = color;
}

function showModalMessage(text, type) {
    const box = document.getElementById('modal_message');
    if (!box) return;
    box.textContent = text;
    box.className = 'modal_message ' + type;
    box.style.display = 'block';
}


//ВАЛІДАЦІЯ ЛОГІНУ

if (loginInput) {
    loginInput.addEventListener('blur', function () {
        const v = loginInput.value.trim();
        if (v.length > 0 && v.length < 4) {
            showMessage(messageBox, 'Логін занадто короткий (мінімум 4 символи)!', '#e1256a');
            loginInput.style.borderColor = '#e1256a';
            loginInput.style.borderWidth = '2px';
        } else {
            if (messageBox) messageBox.textContent = '';
            loginInput.style.borderColor = '';
        }
    });
}


//ВХІД
async function loginOnServer(username, password, role) {
    try {
        const response = await fetch('http://localhost:5000/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password, role }),
        });
        return await response.json();
    } catch {
        return { error: "Помилка з'єднання з сервером." };
    }
}

async function handleLogin(event) {
    event.preventDefault();

    const username = loginInput.value.trim();
    const password = passwordInput.value.trim();
    const role = (roleTeacher && roleTeacher.checked) ? 'teacher' : 'student';

    const data = await loginOnServer(username, password, role);

    if (data.error) {
        showMessage(messageBox, data.error, '#e1256a');
        return;
    }

    const greeting = role === 'teacher' ? 'викладачу' : 'учню';
    showMessage(messageBox, `Успішний вхід! Вітаємо, ${greeting}.`, '#06bc6d');

    localStorage.setItem('currentUser', data.username);
    localStorage.setItem('userRole', role);

    setTimeout(() => {
        window.location.href = role === 'teacher' ? 'teacher_dashboard.html' : 'student_dashboard.html';
    }, 1000);
}

if (loginButton) {
    loginButton.addEventListener('click', handleLogin);
}


if (roleTeacher) {
    roleTeacher.addEventListener('change', function () {
        showMessage(messageBox, 'Саме час для того, щоб навчити дітей ділити в стовпчик!', '#03033d');
    });
}

if (roleStudent) {
    roleStudent.addEventListener('change', function () {
        showMessage(messageBox, 'Скоріше! Сьогодні треба встигнути повторити ділення десяткових дробів!', '#03033d');
    });
}


//РЕЄСТРАЦІЯ

async function handleRegister(event) {
    event.preventDefault();

    const username = loginInput.value.trim();
    const password = passwordInput.value.trim();
    const role = (roleTeacher && roleTeacher.checked) ? 'teacher' : 'student';

    if (username.length < 4 || password.length < 4) {
        showMessage(messageBox, 'Логін і пароль мають містити мінімум 4 символи!', '#e1256a');
        return;
    }

    try {
        const response = await fetch('http://localhost:5000/api/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password, role }),
        });
        const data = await response.json();

        if (data.error) {
            showMessage(messageBox, `Помилка: ${data.error}`, '#e1256a');
            return;
        }

        localStorage.setItem('currentUser', username);
        localStorage.setItem('userRole', role);

        if (role === 'teacher') {
            localStorage.setItem('pendingTeacherModal', username);
            showMessage(messageBox, 'Реєстрація успішна! Заповніть анкету вчителя.', '#06bc6d');
            setTimeout(() => { window.location.href = 'index.html'; }, 800);
        } else {
            showMessage(messageBox, 'Успішна реєстрація! Виконуємо вхід...', '#06bc6d');
            setTimeout(() => { window.location.href = 'index.html'; }, 2000);
        }
    } catch {
        showMessage(messageBox, "Помилка з'єднання з сервером.", '#e1256a');
    }
}

if (registerButton) {
    registerButton.addEventListener('click', handleRegister);
}

// =====================================================================
// === МОДАЛЬНЕ ВІКНО АНКЕТИ ВЧИТЕЛЯ ===
// =====================================================================

async function loadTeacherDataIntoModal(username) {
    try {
        const response = await fetch(`http://localhost:5000/api/teachers/profile/${username}`);
        if (!response.ok) return;
        const teacher = await response.json();
        if (!teacher) return;

        const fullnameInput = document.getElementById('teacher_fullname');
        const subjectInput = document.getElementById('teacher_subject');
        const bioInput = document.getElementById('teacher_bio');
        const visibleCheckbox = document.getElementById('teacher_visible');
        const photoPreview = document.getElementById('photo_preview');
        const photoPlaceholder = document.getElementById('photo_placeholder');
        const photoFilename = document.getElementById('photo_filename');

        if (fullnameInput && teacher.fullName && teacher.fullName !== "Новий вчитель (Змініть ім'я)") {
            fullnameInput.value = teacher.fullName;
        }
        if (subjectInput && teacher.subject && teacher.subject !== 'Не вказано') {
            subjectInput.value = teacher.subject;
        }
        if (bioInput && teacher.bio && teacher.bio !== 'Розкажіть про себе...') {
            bioInput.value = teacher.bio;
        }
        if (visibleCheckbox) {
            visibleCheckbox.checked = !!teacher.isVisible;
        }
        if (teacher.photo && photoPreview && photoPlaceholder) {
            photoPreview.src = `http://localhost:5000/assets/teacher_photos/${teacher.photo}`;
            photoPreview.style.display = 'block';
            photoPlaceholder.style.display = 'none';
            if (photoFilename) photoFilename.textContent = teacher.photo;
        }
    } catch (err) {
        console.warn('Не вдалося завантажити дані анкети:', err);
    }
}

function initModalPhotoUpload() {
    const photoArea = document.getElementById('photo_placeholder');
    if (!photoArea) return;

    // Замінюємо вузол, щоб скинути старі обробники
    const newPhotoArea = photoArea.cloneNode(true);
    photoArea.parentNode.replaceChild(newPhotoArea, photoArea);

    newPhotoArea.addEventListener('click', () => {
        const inp = document.getElementById('teacher_photo');
        if (inp) inp.click();
    });

    const photoInput = document.getElementById('teacher_photo');
    if (!photoInput) return;

    const newPhotoInput = photoInput.cloneNode(true);
    photoInput.parentNode.replaceChild(newPhotoInput, photoInput);

    newPhotoInput.addEventListener('change', function () {
        const file = this.files[0];
        if (!file) return;

        const fn = document.getElementById('photo_filename');
        if (fn) fn.textContent = file.name;

        const reader = new FileReader();
        reader.onload = (e) => {
            const preview = document.getElementById('photo_preview');
            const placeholder = document.getElementById('photo_placeholder');
            if (preview) { preview.src = e.target.result; preview.style.display = 'block'; }
            if (placeholder) placeholder.style.display = 'none';
        };
        reader.readAsDataURL(file);
    });
}

function resetModalFields() {
    const fields = {
        teacher_fullname: el => { el.value = ''; },
        teacher_subject: el => { el.value = ''; },
        teacher_bio: el => { el.value = ''; },
        teacher_visible: el => { el.checked = false; },
    };

    Object.entries(fields).forEach(([id, apply]) => {
        const el = document.getElementById(id);
        if (el) apply(el);
    });

    const photoPreview = document.getElementById('photo_preview');
    const photoPlaceholder = document.getElementById('photo_placeholder');
    const photoFilename = document.getElementById('photo_filename');
    const modalMessage = document.getElementById('modal_message');

    if (photoPreview) { photoPreview.src = ''; photoPreview.style.display = 'none'; }
    if (photoPlaceholder) photoPlaceholder.style.display = 'flex';
    if (photoFilename) photoFilename.textContent = 'Файл не обрано';
    if (modalMessage) { modalMessage.textContent = ''; modalMessage.style.display = 'none'; }
}

function openTeacherModal(username) {
    const overlay = document.getElementById('teacher_modal_overlay');
    if (!overlay) return;

    resetModalFields();
    loadTeacherDataIntoModal(username);
    initModalPhotoUpload();

    overlay.style.display = 'flex';

    const saveBtn = document.getElementById('modal_save_btn');
    if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.textContent = 'Зберегти і продовжити';
        saveBtn.onclick = () => saveTeacherProfile(username);
    }

    const skipBtn = document.getElementById('modal_skip_btn');
    if (skipBtn) {
        skipBtn.onclick = () => {
            localStorage.removeItem('pendingTeacherModal');
            overlay.style.display = 'none';
        };
    }
}

async function saveTeacherProfile(username) {
    const fullName = document.getElementById('teacher_fullname').value.trim();
    const subject = document.getElementById('teacher_subject').value.trim();
    const bio = document.getElementById('teacher_bio').value.trim();
    const isVisible = document.getElementById('teacher_visible').checked;
    const photoInput = document.getElementById('teacher_photo');
    const photoFile = photoInput && photoInput.files[0] ? photoInput.files[0] : null;

    if (!fullName) {
        showModalMessage("Будь ласка, вкажіть своє повне ім'я.", 'error');
        return;
    }

    const saveBtn = document.getElementById('modal_save_btn');
    saveBtn.disabled = true;
    saveBtn.textContent = 'Збереження...';

    try {
        const formData = new FormData();
        formData.append('username', username);
        formData.append('fullName', fullName || 'Новий вчитель');
        formData.append('subject', subject || 'Не вказано');
        formData.append('bio', bio || 'Розкажіть про себе...');
        formData.append('isVisible', isVisible ? 'true' : 'false');
        if (photoFile) formData.append('photo', photoFile);

        const response = await fetch('http://localhost:5000/api/teachers/profile', {
            method: 'PUT',
            body: formData,
        });
        const data = await response.json();

        localStorage.removeItem('pendingTeacherModal');
        const overlay = document.getElementById('teacher_modal_overlay');
        if (overlay) overlay.style.display = 'none';
        if (data.error) console.error('Помилка збереження:', data.error);

        window.location.href = 'index.html';
    } catch {
        showModalMessage("Сервер не відповідає. Спробуйте пізніше.", 'error');
        saveBtn.disabled = false;
        saveBtn.textContent = 'Зберегти і продовжити';
    }
}


function updateUserHeader() {
    const currentUser = localStorage.getItem('currentUser');
    const userRole = localStorage.getItem('userRole');

    const loginLink = document.getElementById('login_link');
    const profileDropdown = document.getElementById('user_profile_dropdown');
    const displayUsername = document.getElementById('display_username');
    const displayRole = document.getElementById('display_role');
    const logoutButton = document.getElementById('logout_button');
    const editProfileLi = document.getElementById('edit_profile_li');

    if (currentUser) {
        if (loginLink) loginLink.style.display = 'none';
        if (profileDropdown) { profileDropdown.style.display = 'flex'; profileDropdown.style.alignItems = 'stretch'; }
        if (displayUsername) displayUsername.textContent = currentUser;
        if (displayRole) displayRole.textContent = (userRole === 'teacher') ? 'Вчитель' : 'Учень';
        if (editProfileLi) editProfileLi.style.display = (userRole === 'teacher') ? 'block' : 'none';
    }

    if (logoutButton) {
        logoutButton.onclick = function (event) {
            event.preventDefault();
            localStorage.removeItem('currentUser');
            localStorage.removeItem('userRole');
            window.location.href = 'index.html';
        };
    }

    const editProfileBtn = document.getElementById('edit_profile_btn');
    if (editProfileBtn && currentUser) {
        editProfileBtn.onclick = function (event) {
            event.preventDefault();
            editProfileBtn.blur();
            openTeacherModal(currentUser);
        };
    }

    const profileBtn = document.querySelector('#user_profile_dropdown .profile_btn');
    if (profileBtn && currentUser) {
        profileBtn.href = userRole === 'teacher' ? 'teacher_dashboard.html' : 'student_dashboard.html';
    }

    const goDashboardBtn = document.getElementById('go_to_dashboard_btn');
    if (goDashboardBtn && currentUser) {
        goDashboardBtn.href = userRole === 'teacher' ? 'teacher_dashboard.html' : 'student_dashboard.html';
    }
}

//КОМЕНТАРІ

async function loadAllTeachersComments() {
    const commentSections = document.querySelectorAll('.teacher_comments');

    commentSections.forEach(async (section) => {
        const teacherId = section.getAttribute('data-teacher');
        const listContainer = section.querySelector('.comments_list');
        if (!teacherId || !listContainer) return;

        try {
            const response = await fetch(`http://localhost:5000/api/comments/${teacherId}`);
            const comments = await response.json();

            if (comments.length === 0) {
                listContainer.innerHTML = '<p style="color: white; font-style:italic; margin-left:10px;"> Відгуків поки немає. Будьте першим!</p>';
                return;
            }

            listContainer.innerHTML = comments.map(c => `
                <div class="comment_item">
                    <strong>${c.author} (Авторизований учень):</strong>
                    <span style="font-size:0.8em; color:white; margin-left:10px;">${c.date}</span>
                    <p style="margin-top:4px;margin-bottom:0;">${c.text}</p>
                </div>
            `).join('');
        } catch {
            listContainer.innerHTML = '<p style="color:red;">Не вдалося завантажити відгуки.</p>';
        }
    });
}

window.submitTeacherComment = async function (event, btnElement) {
    event.preventDefault();

    const section = btnElement.closest('.teacher_comments');
    const teacherId = section.getAttribute('data-teacher');
    const textarea = section.querySelector('textarea');
    const text = textarea.value.trim();
    const currentUser = localStorage.getItem('currentUser');


    let msgBox = section.querySelector('.comment_msg_box');
    if (!msgBox) {
        msgBox = document.createElement('div');
        msgBox.className = 'comment_msg_box';
        msgBox.style.cssText = 'font-size:14px; margin-top:5px; margin-bottom:10px; font-weight:bold;';
        textarea.parentNode.insertBefore(msgBox, textarea.nextSibling);
    }

    msgBox.textContent = '';
    textarea.style.borderColor = '';

    if (!currentUser) {
        showMessage(msgBox, 'Тільки авторизовані користувачі можуть залишати коментарі!', '#efadc5');
        return;
    }
    if (!text) {
        showMessage(msgBox, 'Будь ласка, напишіть текст відгуку перед відправкою.', '#efadc5');
        textarea.style.borderColor = '#830734';
        return;
    }

    try {
        const response = await fetch('http://localhost:5000/api/comments', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ teacherUsername: teacherId, author: currentUser, text }),
        });
        const data = await response.json();

        if (data.comment) {
            showMessage(msgBox, 'Коментар успішно додано!', '#06bc6d');
            textarea.value = '';
            loadAllTeachersComments();
            setTimeout(() => { msgBox.textContent = ''; }, 3000);
        } else {
            showMessage(msgBox, 'Помилка: ' + (data.error || 'Невідома помилка'), '#efadc5');
        }
    } catch {
        showMessage(msgBox, "Сервер не відповідає. Перевірте, чи запущено index.js.", '#efadc5');
    }
};

document.addEventListener('input', function (event) {
    if (event.target.tagName.toLowerCase() !== 'textarea') return;
    event.target.style.borderColor = '';
    const msgBox = event.target.parentNode.querySelector('.comment_msg_box');
    if (msgBox) msgBox.textContent = '';
});


//СПИСОК ВЧИТЕЛІВ
function buildTeacherCard(t, index) {
    const fileIndex = index + 1;
    const photo = t.photo
        ? `http://localhost:5000/assets/teacher_photos/${t.photo}`
        : 'https://placehold.co/150x200?text=Фото';
    const bioText = (t.bio && t.bio !== 'Розкажіть про себе...') ? t.bio : 'Вчитель ще не додав опис.';
    const subjectText = (t.subject && t.subject !== 'Не вказано') ? t.subject : '';

    return `
        <div class="teacher" id="teacher_${t.username}">
            <div class="teacher_profile">
                <img src="${photo}" alt="${t.fullName}" width="150" height="200"
                    onerror="this.src='https://placehold.co/150x200?text=Фото'">
                <h3>${t.fullName}</h3>
            </div>
            <div class="teacher_info">
                ${subjectText ? `<p><strong>Предмет:</strong> ${subjectText}</p>` : ''}
                <p>${bioText}</p>
            </div>
            <div class="teacher_comments" data-teacher="${t.username}">
                <h4>Відгуки учнів:</h4>
                <div class="comments_list"></div>
                <form class="comment_form">
                    <textarea rows="3" placeholder="Напишіть Ваш відгук тут..."></textarea>
                    <div class="form_actions">
                        <button type="button" onclick="window.submitTeacherComment(event, this)">Відправити</button>
                    </div>
                </form>
            </div>
        </div>
    `;
}

async function loadAllTeachers() {
    const listEl = document.getElementById('teachers_list');
    if (!listEl) return;

    try {
        const response = await fetch('http://localhost:5000/api/teachers/recommended');
        if (!response.ok) throw new Error('Server error');
        const teachers = await response.json();

        if (!teachers || teachers.length === 0) {
            listEl.innerHTML = '<p>Поки що жоден вчитель не додав свою анкету.</p>';
            return;
        }

        listEl.innerHTML = teachers.map(buildTeacherCard).join('');
        loadAllTeachersComments();
    } catch (err) {
        listEl.innerHTML = '<p>Не вдалося завантажити список вчителів. Перевірте, чи запущено сервер.</p>';
        console.error(err);
    }
}

//РЕКОМЕНДАЦІЇ ВЧИТЕЛІВ (головна сторінка)


function buildTopTeacherCard(t, index) {
    const photo = t.photo
        ? `http://localhost:5000/assets/teacher_photos/${t.photo}`
        : 'https://placehold.co/150x200?text=Фото';
    const bioText = (t.bio && t.bio !== 'Розкажіть про себе...') ? t.bio : 'Вчитель ще не додав опис.';
    const subjectText = (t.subject && t.subject !== 'Не вказано')
        ? `<p><strong>Предмет:</strong> ${t.subject}</p>`
        : '';

    return `
        <div class="teacher" id="top_teacher_${index}">
            <div class="teacher_profile">
                <img src="${photo}" alt="${t.fullName}" width="150" height="200"
                    onerror="this.src='https://placehold.co/150x200?text=Фото'">
                <h3>${t.fullName}</h3>
                <span class="teacher_student_count">${t.totalStudents} учнів</span>
            </div>
            <div class="teacher_info">
                ${subjectText}
                <p>${bioText}</p>
            </div>
            <div class="teacher_comments" data-teacher="${t.username}">
                <h4>Відгуки учнів:</h4>
                <div class="comments_list"></div>
                <form class="comment_form">
                    <textarea rows="3" placeholder="Напишіть Ваш відгук тут..."></textarea>
                    <div class="form_actions">
                        <button type="button" onclick="window.submitTeacherComment(event, this)">Відправити</button>
                    </div>
                </form>
            </div>
        </div>
    `;
}

async function loadTopTeachers() {
    const container = document.getElementById('top_teachers_container');
    if (!container) return;

    try {
        const response = await fetch('http://localhost:5000/api/teachers/top');
        const teachers = await response.json();

        if (teachers.length === 0) {
            container.innerHTML = '<p style="text-align:center;color:gray;">Поки що немає вчителів.</p>';
            return;
        }

        container.innerHTML = teachers.map(buildTopTeacherCard).join('');
        loadAllTeachersComments();
    } catch {
        container.innerHTML = '<p style="color:red;">Не вдалося завантажити вчителів.</p>';
    }
}

// =====================================================================
// === ПОПУЛЯРНІ КУРСИ ===
// =====================================================================

async function loadPopularCourses() {
    const tbody = document.getElementById('popular_courses_body');
    if (!tbody) return;

    try {
        const response = await fetch('http://localhost:5000/api/courses/top');
        const courses = await response.json();

        if (courses.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:gray;">Курсів поки немає.</td></tr>';
            return;
        }

        tbody.innerHTML = courses.map((c, i) => `
            <tr>
                <td>${i + 1}</td>
                <td><strong>${c.title}</strong></td>
                <td>${c.grade} клас</td>
                <td>${c.teacherUsername}</td>
                <td>  ${c.enrolledCount || 0}</td>
            </tr>
        `).join('');
    } catch {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:red;">Не вдалося завантажити.</td></tr>';
    }
}


//КАБІНЕТ ВЧИТЕЛЯ

function buildCourseCard(c) {
    const files = c.files && c.files.length > 0
        ? `<div class="course_files_list">
               ${c.files.map(f => `<a href="http://localhost:5000/assets/course_files/${f}" target="_blank">📎 ${f}</a>`).join('')}
           </div>`
        : '';

    return `
        <div class="course_card">
            <div class="course_card_header">
                <span class="course_grade_badge">${c.grade} клас</span>
                <button class="delete_course_btn" onclick="deleteCourse(${c.id})">🗑</button>
            </div>
            <h3>${c.title}</h3>
            <p>${c.description}</p>
            ${c.youtube ? `<a href="${c.youtube}" target="_blank" class="course_yt_link">Переглянути відео</a>` : ''}
            ${files}
            <small>Опубліковано: ${c.createdAt}</small>
        </div>
    `;
}

async function loadTeacherCourses(username) {
    const container = document.getElementById('teacher_courses_container');
    if (!container) return;

    try {
        const response = await fetch(`http://localhost:5000/api/courses/teacher/${username}`);
        const courses = await response.json();

        if (courses.length === 0) {
            container.innerHTML = '<p class="loading_text">У вас ще немає опублікованих курсів.</p>';
            return;
        }

        container.innerHTML = courses.map(buildCourseCard).join('');
    } catch {
        container.innerHTML = '<p style="color:red;">Не вдалося завантажити курси.</p>';
    }
}

async function deleteCourse(courseId) {
    if (!confirm('Видалити цей курс?')) return;
    try {
        const response = await fetch(`http://localhost:5000/api/courses/${courseId}`, { method: 'DELETE' });
        const data = await response.json();
        if (data.message) loadTeacherCourses(localStorage.getItem('currentUser'));
    } catch {
        alert('Помилка видалення курсу.');
    }
}

function initCourseForm(username) {
    const courseForm = document.getElementById('create_course_form');
    if (!courseForm) return;

    loadTeacherCourses(username);

    courseForm.addEventListener('submit', async function (e) {
        e.preventDefault();

        const msgBox = document.getElementById('course_form_msg');
        const submitBtn = courseForm.querySelector('.submit_course_btn');

        const titleVal = document.getElementById('course_title')?.value.trim();
        const gradeVal = document.getElementById('course_grade')?.value;
        const descVal = document.getElementById('course_description')?.value.trim();
        const youtubeVal = document.getElementById('course_youtube')?.value.trim();
        const filesInput = document.getElementById('course_files');

        const formData = new FormData();
        formData.append('title', titleVal);
        formData.append('grade', gradeVal);
        formData.append('description', descVal);
        formData.append('youtube', youtubeVal || '');
        formData.append('teacherUsername', username);

        if (filesInput && filesInput.files.length > 0) {
            for (let i = 0; i < filesInput.files.length; i++) {
                formData.append('files', filesInput.files[i]);
            }
        }

        submitBtn.disabled = true;
        submitBtn.textContent = 'Публікація...';

        try {
            const response = await fetch('http://localhost:5000/api/courses', {
                method: 'POST',
                body: formData,
            });
            const data = await response.json();

            if (data.error) {
                showMessage(msgBox, data.error, '#e1256a');
            } else {
                showMessage(msgBox, 'Курс успішно опубліковано!', '#06bc6d');
                courseForm.reset();
                loadTeacherCourses(username);
                setTimeout(() => { msgBox.textContent = ''; }, 3000);
            }
        } catch {
            showMessage(msgBox, 'Сервер не відповідає.', '#e1256a');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Опублікувати курс';
        }
    });
}


//КАБІНЕТ УЧНЯ

function buildStudentCourseCard(c, username) {
    const isEnrolled = c.enrolledStudents && c.enrolledStudents.includes(username);
    const files = c.files && c.files.length > 0
        ? `<div class="course_files_list">
               ${c.files.map(f => `<a href="http://localhost:5000/assets/course_files/${f}" target="_blank">${f}</a>`).join('')}
           </div>`
        : '';

    return `
        <div class="course_card" id="course_card_${c.id}">
            <div class="course_card_header">
                <span class="course_grade_badge">${c.grade} клас</span>
                <span class="course_teacher_badge"> Вчитель: ${c.teacherUsername}</span>
            </div>
            <h3>${c.title}</h3>
            <p>${c.description}</p>
            ${c.youtube ? `<a href="${c.youtube}" target="_blank" class="course_yt_link">Переглянути відео</a>` : ''}
            ${files}
            <div class="course_card_footer">
                <span class="enrolled_count">${c.enrolledCount || 0} учнів</span>
                <button class="enroll_btn ${isEnrolled ? 'enrolled' : ''}" onclick="toggleEnroll(${c.id}, this)">
                    ${isEnrolled ? 'Ви записані!' : 'Записатися'}
                </button>
            </div>
        </div>
    `;
}

async function loadAllCoursesForStudent() {
    const container = document.getElementById('saved_courses_container');
    const enrolledList = document.getElementById('enrolled_courses_list');
    if (!container) return;

    const username = localStorage.getItem('currentUser');

    try {
        const response = await fetch('http://localhost:5000/api/courses/all');
        const courses = await response.json();

        if (courses.length === 0) {
            container.innerHTML = '<p class="loading_text">Поки що немає жодного курсу.</p>';
            if (enrolledList) enrolledList.innerHTML = '<p class="loading_text">Ви ще не записані на жоден курс.</p>';
            return;
        }

        container.innerHTML = courses.map(c => buildStudentCourseCard(c, username)).join('');

        if (enrolledList) {
            const enrolled = courses.filter(c => c.enrolledStudents && c.enrolledStudents.includes(username));

            if (enrolled.length === 0) {
                enrolledList.innerHTML = '<p style="color:gray;font-size:13px;">Ви ще не записані на жоден курс.</p>';
            } else {
                enrolledList.innerHTML = enrolled.map(c => `
                    <div class="enrolled_course_item">
                        <span class="course_grade_badge" style="font-size:11px;">${c.grade} клас</span>
                        <strong>${c.title}</strong>
                        <span style="font-size:12px;color:gray;">${c.teacherUsername}</span>
                    </div>
                `).join('');
            }
        }
    } catch {
        container.innerHTML = '<p style="color:red;">Не вдалося завантажити курси. Перевірте сервер.</p>';
    }
}

window.toggleEnroll = async function (courseId, btn) {
    const username = localStorage.getItem('currentUser');
    if (!username) { alert('Потрібно увійти в акаунт!'); return; }

    btn.disabled = true;

    try {
        const response = await fetch('http://localhost:5000/api/courses/enroll', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ courseId, username }),
        });
        const data = await response.json();

        if (data.enrolled) {
            btn.textContent = 'Ви записані';
            btn.classList.add('enrolled');
        } else {
            btn.textContent = 'Записатися';
            btn.classList.remove('enrolled');
        }

        const card = document.getElementById(`course_card_${courseId}`);
        if (card) {
            const counter = card.querySelector('.enrolled_count');
            if (counter) {
                const current = parseInt(counter.textContent.replace(/\D/g, ''));
                counter.textContent = `${data.enrolled ? current + 1 : current - 1} учнів`;
            }
        }
    } catch {
        alert("Помилка з'єднання з сервером.");
    } finally {
        btn.disabled = false;
        loadAllCoursesForStudent();
    }
};

// =====================================================================
// === ІНІЦІАЛІЗАЦІЯ ===
// =====================================================================

document.addEventListener('DOMContentLoaded', function () {
    updateUserHeader();
    loadAllTeachersComments();
    loadPopularCourses();
    loadTopTeachers();
    loadAllTeachers(); // для сторінки all_teacher.html; всередині є перевірка на елемент

    // Відновлення модалки після реєстрації вчителя
    const pendingUsername = localStorage.getItem('pendingTeacherModal');
    if (pendingUsername && document.getElementById('teacher_modal_overlay')) {
        openTeacherModal(pendingUsername);
    }

    // Кабінет вчителя
    const username = localStorage.getItem('currentUser');
    initCourseForm(username);

    // Кабінет учня
    if (document.getElementById('saved_courses_container')) {
        loadAllCoursesForStudent();
    }
});
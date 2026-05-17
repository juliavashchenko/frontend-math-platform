const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const multer = require('multer');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..')));

const USERS_FILE = './users.json';
const COMMENTS_FILE = './comments.json';
const TEACHERS_FILE = './teachers.json';
const COURSES_FILE = './courses.json';

const PHOTOS_DIR = path.join(__dirname, 'assets/teacher_photos');
const COURSE_FILES_DIR = path.join(__dirname, 'assets/course_files');

if (!fs.existsSync(PHOTOS_DIR)) fs.mkdirSync(PHOTOS_DIR, { recursive: true });
if (!fs.existsSync(COURSE_FILES_DIR)) fs.mkdirSync(COURSE_FILES_DIR, { recursive: true });


app.use('/assets/teacher_photos', express.static(PHOTOS_DIR));
app.use('/assets/course_files', express.static(COURSE_FILES_DIR));


const readData = (file) => fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : [];
const writeData = (file, data) => fs.writeFileSync(file, JSON.stringify(data, null, 2));


const teacherPhotoStorage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, PHOTOS_DIR),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, `temp_${Date.now()}${ext}`);
    },
});

const teacherPhotoFilter = (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    allowed.includes(file.mimetype)
        ? cb(null, true)
        : cb(new Error('Дозволені лише зображення'), false);
};

const uploadTeacherPhoto = multer({
    storage: teacherPhotoStorage,
    fileFilter: teacherPhotoFilter,
    limits: { fileSize: 5 * 1024 * 1024 },
});


const courseFilesStorage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, COURSE_FILES_DIR),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, `${Date.now()}_${file.originalname}`);
    },
});

const uploadCourseFiles = multer({
    storage: courseFilesStorage,
    limits: { fileSize: 20 * 1024 * 1024 },
});


app.post('/api/register', async (req, res) => {
    const { username, password, role } = req.body;
    const users = readData(USERS_FILE);

    if (users.find(u => u.username === username)) {
        return res.status(400).json({ error: 'Користувач з таким логіном вже існує!' });
    }

    const hashedPassword = await bcrypt.hash(password, await bcrypt.genSalt(10));
    users.push({ username, password: hashedPassword, role });
    writeData(USERS_FILE, users);

    if (role === 'teacher') {
        const teachers = readData(TEACHERS_FILE);
        teachers.push({
            username,
            fullName: "Новий вчитель (Змініть ім'я)",
            subject: 'Не вказано',
            isVisible: false,
            bio: 'Розкажіть про себе...',
            photo: null,
        });
        writeData(TEACHERS_FILE, teachers);
    }

    res.json({ message: 'Успішна реєстрація!' });
});




app.post('/api/login', async (req, res) => {
    const { username, password, role } = req.body;
    const users = readData(USERS_FILE);
    const user = users.find(u => u.username === username);

    if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(400).json({ error: 'Невірний логін або пароль!' });
    }

    if (user.role !== role) {
        const registeredAs = user.role === 'student' ? 'учень' : 'вчитель';
        return res.status(403).json({
            error: `Ви зареєстровані як ${registeredAs}, ви не можете увійти в інший кабінет!`,
        });
    }

    res.json({ username: user.username, role: user.role });
});


app.get('/api/teachers/profile/:username', (req, res) => {
    const teachers = readData(TEACHERS_FILE);
    const teacher = teachers.find(t => t.username === req.params.username);

    if (!teacher) return res.status(404).json({ error: 'Вчителя не знайдено.' });
    res.json(teacher);
});

app.put('/api/teachers/profile', uploadTeacherPhoto.single('photo'), (req, res) => {
    const { username, fullName, subject, bio, isVisible } = req.body;

    if (!username) return res.status(400).json({ error: 'Не передано username.' });

    const teachers = readData(TEACHERS_FILE);
    const index = teachers.findIndex(t => t.username === username);

    if (index === -1) return res.status(404).json({ error: 'Вчителя не знайдено.' });

    let photoFilename = teachers[index].photo;

    if (req.file) {
        const ext = path.extname(req.file.originalname).toLowerCase();
        const newFilename = `${username}_photo${ext}`;
        const newPath = path.join(PHOTOS_DIR, newFilename);

        if (teachers[index].photo && teachers[index].photo !== newFilename) {
            const oldPhotoPath = path.join(PHOTOS_DIR, teachers[index].photo);
            if (fs.existsSync(oldPhotoPath)) fs.unlinkSync(oldPhotoPath);
        }

        fs.renameSync(req.file.path, newPath);
        photoFilename = newFilename;
    }

    teachers[index] = {
        ...teachers[index],
        fullName: fullName ?? teachers[index].fullName,
        subject: subject ?? teachers[index].subject,
        bio: bio ?? teachers[index].bio,
        isVisible: isVisible === 'true' || isVisible === true,
        photo: photoFilename ?? null,
    };

    writeData(TEACHERS_FILE, teachers);
    res.json({ message: 'Анкету оновлено!', teacher: teachers[index] });
});


app.get('/api/teachers/recommended', (req, res) => {
    const teachers = readData(TEACHERS_FILE);
    res.json(teachers.filter(t => t.isVisible === true));
});


app.get('/api/teachers/top', (req, res) => {
    const teachers = readData(TEACHERS_FILE);
    const courses = readData(COURSES_FILE);

    const result = teachers
        .filter(t => t.isVisible)
        .map(t => {
            const teacherCourses = courses.filter(c => c.teacherUsername === t.username);
            const totalStudents = teacherCourses.reduce((sum, c) => sum + (c.enrolledCount || 0), 0);
            return { ...t, totalStudents };
        })
        .sort((a, b) => b.totalStudents - a.totalStudents)
        .slice(0, 3);

    res.json(result);
});


app.get('/api/courses/top', (req, res) => {
    const courses = readData(COURSES_FILE);
    res.json(courses.sort((a, b) => b.enrolledCount - a.enrolledCount).slice(0, 5));
});


app.get('/api/courses/all', (req, res) => {
    res.json(readData(COURSES_FILE));
});


app.get('/api/courses/teacher/:username', (req, res) => {
    const courses = readData(COURSES_FILE);
    res.json(courses.filter(c => c.teacherUsername === req.params.username));
});


app.post('/api/courses', uploadCourseFiles.array('files', 10), (req, res) => {
    const { title, grade, description, youtube, teacherUsername } = req.body;

    if (!title || !grade || !description || !teacherUsername) {
        return res.status(400).json({ error: "Заповніть всі обов'язкові поля." });
    }

    const courses = readData(COURSES_FILE);
    const files = req.files ? req.files.map(f => f.filename) : [];
    const newCourse = {
        id: Date.now(),
        teacherUsername,
        title,
        grade: parseInt(grade),
        description,
        youtube: youtube || null,
        files,
        enrolledCount: 0,
        createdAt: new Date().toLocaleString(),
    };

    courses.push(newCourse);
    writeData(COURSES_FILE, courses);
    res.json({ message: 'Курс створено!', course: newCourse });
});


app.delete('/api/courses/:id', (req, res) => {
    const courses = readData(COURSES_FILE);
    const index = courses.findIndex(c => c.id === parseInt(req.params.id));

    if (index === -1) return res.status(404).json({ error: 'Курс не знайдено.' });

    courses.splice(index, 1);
    writeData(COURSES_FILE, courses);
    res.json({ message: 'Курс видалено!' });
});


app.post('/api/courses/enroll', (req, res) => {
    const { courseId, username } = req.body;
    const courses = readData(COURSES_FILE);
    const index = courses.findIndex(c => c.id === parseInt(courseId));

    if (index === -1) return res.status(404).json({ error: 'Курс не знайдено.' });

    if (!courses[index].enrolledStudents) courses[index].enrolledStudents = [];

    const alreadyEnrolled = courses[index].enrolledStudents.includes(username);

    if (alreadyEnrolled) {
        courses[index].enrolledStudents = courses[index].enrolledStudents.filter(u => u !== username);
        courses[index].enrolledCount = Math.max(0, (courses[index].enrolledCount || 0) - 1);
        writeData(COURSES_FILE, courses);
        return res.json({ message: 'Відписано від курсу.', enrolled: false });
    }

    courses[index].enrolledStudents.push(username);
    courses[index].enrolledCount = (courses[index].enrolledCount || 0) + 1;
    writeData(COURSES_FILE, courses);
    res.json({ message: 'Записано на курс!', enrolled: true });
});

app.get('/api/comments/:teacherUsername', (req, res) => {
    const all = readData(COMMENTS_FILE);
    res.json(all.filter(c => c.teacherUsername === req.params.teacherUsername));
});


app.post('/api/comments', (req, res) => {
    const { teacherUsername, author, text } = req.body;

    if (!text || text.trim() === '') {
        return res.status(400).json({ error: 'Коментар не може бути порожнім' });
    }

    const all = readData(COMMENTS_FILE);
    const newComment = {
        id: Date.now(),
        teacherUsername,
        author,
        text,
        date: new Date().toLocaleString(),
    };

    all.push(newComment);
    writeData(COMMENTS_FILE, all);
    res.json({ message: 'Коментар додано!', comment: newComment });
});


app.listen(5000, () => console.log('Сервер запущено на http://localhost:5000'));
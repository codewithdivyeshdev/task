const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();
const port = 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

const usersFile = path.join(__dirname, 'users.json');

if (!fs.existsSync(usersFile)) {
    fs.writeFileSync(usersFile, '[]', 'utf-8');
}

function isStrongPassword(password) {
    if (typeof password !== 'string') return false;

    const minLength = password.length >= 8;
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

    return minLength && hasUpperCase && hasLowerCase && hasNumber && hasSpecialChar;
}

function getUsers() {
    const data = fs.readFileSync(usersFile, 'utf-8');
    return JSON.parse(data);
}

function saveUsers(users) {
    fs.writeFileSync(usersFile, JSON.stringify(users, null, 2), 'utf-8');
}

function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return typeof email === 'string' && emailRegex.test(email.trim());
}

// 1. LOGIN ROUTE
app.post('/api/login', (req, res) => {
    const { email, password } = req.body || {};

    // Fix: Check email & password exist before calling .trim()
    if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
    }

    // Fix: Declare cleanEmail BEFORE using it in findIndex()
    const cleanEmail = email.trim().toLowerCase();
    const users = getUsers();
    const userIndex = users.findIndex(
        (user) => user.email === cleanEmail
    );

    if (userIndex === -1) {
        return res.status(401).json({ error: 'Invalid user. Please register first.' });
    }

    if (users[userIndex].password !== password) {
        return res.status(401).json({ error: 'Wrong password!' });
    }

    // Fix: Return JSON instead of res.redirect('/dashboard') for Postman
    return res.status(200).json({
        message: 'Login successful',
        user: {
            id: users[userIndex].id,
            name: users[userIndex].name,
            email: users[userIndex].email
        }
    });
});

// 2. REGISTER ROUTE
app.post('/api/register', (req, res) => {
    const { name, email, password } = req.body || {};

    // Fix: Check name exists so name.trim() does not crash
    if (!name || typeof name !== 'string' || !name.trim()) {
        return res.status(400).json({ error: 'Name is required' });
    }

    if (!isValidEmail(email)) {
        return res.status(400).json({ error: 'Invalid email format!' });
    }

    if (!isStrongPassword(password)) {
        return res.status(400).json({
            error: 'Weak Password! Must be 8+ characters with uppercase, lowercase, number, and special character.'
        });
    }

    const cleanEmail = email.trim().toLowerCase();
    const users = getUsers();

    const exists = users.find((user) => user.email === cleanEmail);
    if (exists) {
        return res.status(400).json({ error: 'User already exists!' });
    }

    users.push({
        id: users.length + 1,
        name: name.trim(),
        email: cleanEmail,
        password
    });

    saveUsers(users);
    return res.status(201).json({ message: 'User registered successfully!' });
});

// 3. FORGET PASSWORD ROUTE
app.post('/api/forgetpassword', (req, res) => {
    const { email, password } = req.body || {};

    // Fix: Guard against missing email or password before .trim()
    if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const users = getUsers();
    const userExists = users.find((user) => user.email === cleanEmail && user.password === password);

    if (!userExists) {
        return res.status(404).json({ error: 'User is not registered or credentials do not match!' });
    }

    return res.status(200).json({
        message: 'User verified. Proceed to reset password.',
        email: cleanEmail
    });
});

// 4. RESET PASSWORD ROUTE
app.post('/api/reset', (req, res) => {
    const { email, newPassword } = req.body || {};

    // Fix: Guard against missing email before .trim()
    if (!email || !newPassword) {
        return res.status(400).json({ error: 'Email and newPassword are required' });
    }

    const cleanEmail = email.trim().toLowerCase();

    if (!isStrongPassword(newPassword)) {
        return res.status(400).json({
            error: 'Weak Password! Must be 8+ characters with uppercase, lowercase, number, and special character.'
        });
    }

    const users = getUsers();
    const userIndex = users.findIndex((user) => user.email === cleanEmail);

    if (userIndex === -1) {
        return res.status(404).json({ error: 'User not found!' });
    }

    if (users[userIndex].password === newPassword) {
        return res.status(400).json({
            error: 'New password cannot be the same as your old password!'
        });
    }

    users[userIndex].password = newPassword;
    saveUsers(users);

    return res.status(200).json({ message: 'Password updated successfully!' });
});

app.listen(port, () => console.log(`API running at http://localhost:${port}`));

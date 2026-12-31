const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();
const port = 3000;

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

app.get('/login', (req, res) => {
    res.send(`
        <h2>Login</h2>
        <form action="/login" method="POST">
            <input type="email" name="email" placeholder="Email" required /><br><br>
            <input type="password" name="password" placeholder="Password" required /><br><br>
            <button type="submit">Login</button>
            <a href="/forgetpassword">reset Password</a>
        </form>
        <p>Don't have an account? <a href="/register">Register here</a></p>
    `);
});

app.post('/login', (req, res) => {
    const { email, password } = req.body;
    const cleanEmail = email.trim().toLowerCase();
    const users = getUsers();
    const userIndex = users.findIndex(
        (user) => user.email === cleanEmail
    );

    if (userIndex === -1) {
        return res.status(401).send(`
            <h3>Invalid user</h3>
            <a href="/register">register</a>
        `);
    }

    if (users[userIndex].password !== password) {
        return res.status(401).send(`
            <h3>Wrong password!</h3>
            <a href="/forgetpassword">Forget Password</a>
        `);
    }
    return res.redirect(`/dashboard?name=${encodeURIComponent(users[userIndex].name)}`);
});

app.get('/register', (req, res) => {
    res.send(`
        <h2>Create Account</h2>
        <form action="/register" method="POST">
            <input type="text" name="name" placeholder="Full Name" required /><br><br>
            <input type="email" name="email" placeholder="Email" required /><br><br>
            <input type="password" name="password" placeholder="Password" required /><br><br>
            <button type="submit">Register</button>
        </form>
        <p>Already have an account? <a href="/login">Login here</a></p>
    `);
});

app.post('/register', (req, res) => {
    const { name, email, password } = req.body;

    if (!isValidEmail(email)) {
        return res.status(400).send('Invalid email format! <a href="/register">Try again</a>');
    }
    if (!isStrongPassword(password)) {
        return res.status(400).send(`
            <h3>Weak Password!</h3>
            <p>Must be 8+ characters with uppercase, lowercase, number, and special character.</p>
            <a href="/register">Try again</a>
        `);
    }

    const cleanEmail = email.trim().toLowerCase();
    const users = getUsers();

    const exists = users.find((user) => user.email === cleanEmail);
    if (exists) {
        return res.status(400).send('User already exists! <a href="/login">Login</a>');
    }

    users.push({
        id: users.length + 1,
        name: name.trim(),
        email: cleanEmail,
        password,

    });

    saveUsers(users);
    return res.redirect('/login');
});
app.get('/forgetpassword', (req, res) => {
    res.send(`
        <h2>create new password</h2>
        <form action="/forgetpassword" method="POST">
            
            <input type="email" name="email" placeholder="enter email " required /><br><br>
            <input type="password" name="password" placeholder="password" required /><br><br>
            <button type="submit">enter</button>
        </form>
        <a href="/login">back to login</a>
        `)
});

app.post('/forgetpassword', (req, res) => {
    const { email, password } = req.body;
    const cleanEmail = req.body.email.trim().toLowerCase();
    const users = getUsers();
    const userExists = users.find((user) => user.email === cleanEmail && user.password === password);

    if (!userExists) {
        return res.status(404).send(`
            <h3>User is not registered!</h3>
            <a href="/register">Register here</a> | <a href="/forgetpassword">Try again</a>
        `);
    }

    return res.redirect(`/reset?email=${encodeURIComponent(cleanEmail)}`);
});
app.get('/reset', (req, res) => {
    const email = req.query.email;

    if (!email) {
        return res.redirect('/forgetpassword');
    }
    res.send(`
        <h2>create new password</h2>
        <form action="/reset" method="POST">
          
            <input type="hidden" name="email" value="${email}" />
            <input type="password" name="newPassword" placeholder="Enter new password" required /><br><br>
            
            <button type="submit">change password</button>
        </form>
      `);
});

app.post('/reset', (req, res) => {
    console.log("RESET FORM RECEIVED:", req.body);
    const { email, newPassword } = req.body;
    const cleanEmail = email.trim().toLowerCase();

    if (!isStrongPassword(newPassword)) {
        return res.status(400).send(`
            <h3>Weak Password!</h3>
            <p>Must be 8+ characters with uppercase, lowercase, number, and special character.</p>
            <a href="/reset?email=${encodeURIComponent(cleanEmail)}">Try again</a>
        `);
    }

    const users = getUsers();
    const userIndex = users.findIndex((user) => user.email === cleanEmail);

    if (userIndex === -1) {
        return res.status(404).send('User not found! <a href="/register">Register</a>');
    }

    if (users[userIndex].password === newPassword) {
        return res.status(400).send(`
            <h3>New password cannot be the same as your old password!</h3>
            <a href="/reset?email=${encodeURIComponent(cleanEmail)}">Try again</a>
        `);
    }
    users[userIndex].password = newPassword;
    saveUsers(users);

    return res.send(`
        <h3>Password updated successfully!</h3>
        <a href="/login">Login with new password</a>
    `);
});

app.get('/dashboard', (req, res) => {
    const name = req.query.name || 'Guest';
    res.send(`
        <h1>Welcome, ${name}!</h1>
        
        <a href="/login">Logout</a>
    `);
});

app.listen(port, () => console.log(`Login app running at http://localhost:${port}/login`));

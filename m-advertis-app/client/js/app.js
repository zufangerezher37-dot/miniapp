// Initialize Telegram Web App
let tg = window.Telegram.WebApp;
tg.expand();

// Page navigation
function showPage(pageId) {
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    document.getElementById(pageId).classList.add('active');
}

document.getElementById('signup-link').addEventListener('click', (e) => {
    e.preventDefault();
    showPage('signup-page');
});

document.getElementById('login-link').addEventListener('click', (e) => {
    e.preventDefault();
    showPage('login-page');
});

// Form handling
document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData);

    try {
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });

        const result = await response.json();
        if (response.ok) {
            // Store token and redirect to dashboard
            localStorage.setItem('token', result.token);
            window.location.href = 'dashboard.html';
        } else {
            alert(result.message);
        }
    } catch (error) {
        console.error('Login error:', error);
        alert('Login failed');
    }
});

// Similarly, handle signup form
document.getElementById('signup-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData);

    // Check if passwords match
    if (data.password !== data.confirmPassword) {
        alert('Passwords do not match');
        return;
    }

    try {
        const response = await fetch('/api/auth/signup', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });

        const result = await response.json();
        if (response.ok) {
            alert('Sign up successful. Please wait for admin verification.');
            showPage('login-page');
        } else {
            alert(result.message);
        }
    } catch (error) {
        console.error('Signup error:', error);
        alert('Signup failed');
    }
});
const API_KEY = '60bb76de';
const BASE_URL = 'http://www.omdbapi.com/';

document.addEventListener('DOMContentLoaded', () => {
    // Determine current page
    const path = window.location.pathname;
    const isLoginPage = path.includes('login.html');
    const isSignupPage = path.includes('signup.html');
    const isIndexPage = path.includes('index.html') || path.endsWith('/') || path.endsWith('Net%20log/');

    // --- Authentication Logic ---

    if (isSignupPage) {
        const signupForm = document.getElementById('signupForm');
        if (signupForm) {
            signupForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const full_name = document.getElementById('name').value;
                const email = document.getElementById('email').value;
                const password = document.getElementById('password').value;

                if (full_name && email && password) {
                    try {
                        const response = await fetch('/register', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ full_name, email, password })
                        });

                        const data = await response.json();

                        if (response.ok) {
                            alert('Signup successful! Please login.');
                            window.location.href = 'login.html';
                        } else {
                            alert(data.error || 'Signup failed');
                        }
                    } catch (error) {
                        console.error('Error:', error);
                        alert('An error occurred during signup.');
                    }
                }
            });
        }
    }

    if (isLoginPage) {
        const loginForm = document.getElementById('loginForm');
        if (loginForm) {
            loginForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const email = document.getElementById('email').value;
                const password = document.getElementById('password').value;

                if (email && password) {
                    try {
                        const response = await fetch('/login', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ email, password })
                        });

                        const data = await response.json();

                        if (response.ok) {
                            localStorage.setItem('user', JSON.stringify(data.user));
                            window.location.href = 'index.html';
                        } else {
                            alert(data.error || 'Invalid credentials');
                        }
                    } catch (error) {
                        console.error('Error:', error);
                        alert('An error occurred during login.');
                    }
                }
            });
        }
    }

    // --- Logout Logic ---
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.removeItem('user');
            window.location.href = 'login.html';
        });
    }

    // --- Movie Data Fetching (Index Page Only) ---
    if (isIndexPage) {
        // Double check auth here just in case (though inline script did it too)
        if (!localStorage.getItem('user')) {
            window.location.href = 'login.html';
            return;
        }

        fetchAndRenderMovies('Avengers', 'trending-row');
        fetchAndRenderMovies('Star Wars', 'top-rated-row');
        fetchAndRenderMovies('Fast', 'action-row', 'movie'); // Search for Fast & Furious type movies
    }

    // --- Users Page Logic ---
    const isUsersPage = path.includes('users.html');
    if (isUsersPage) {
        if (!localStorage.getItem('user')) {
            window.location.href = 'login.html';
            return;
        }
        fetchUsers();
    }

});

async function fetchUsers() {
    const tableBody = document.querySelector('#usersTable tbody');
    try {
        const response = await fetch('/users');
        const users = await response.json();

        if (response.ok) {
            tableBody.innerHTML = '';
            users.forEach(user => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${user.id}</td>
                    <td>${user.full_name}</td>
                    <td>${user.email}</td>
                `;
                tableBody.appendChild(row);
            });
        } else {
            tableBody.innerHTML = `<tr><td colspan="3" style="text-align: center; color: red;">Failed to load users: ${users.error}</td></tr>`;
        }
    } catch (error) {
        console.error('Error fetching users:', error);
        tableBody.innerHTML = `<tr><td colspan="3" style="text-align: center; color: red;">Error processing request.</td></tr>`;
    }
}

async function fetchAndRenderMovies(searchTerm, containerId, type = 'movie') {
    const container = document.getElementById(containerId);
    if (!container) return;

    try {
        const response = await fetch(`${BASE_URL}?apikey=${API_KEY}&s=${searchTerm}&type=${type}`);
        const data = await response.json();

        if (data.Response === "True") {
            container.innerHTML = ''; // Clear loading spinner

            // Limit to 8 items to save API calls and space
            const searchResults = data.Search.slice(0, 8);

            // Fetch detailed info for each movie in parallel
            const detailPromises = searchResults.map(movie =>
                fetch(`${BASE_URL}?apikey=${API_KEY}&i=${movie.imdbID}`)
                    .then(res => res.json())
            );

            const moviesWithDetails = await Promise.all(detailPromises);

            moviesWithDetails.forEach(movie => {
                const card = document.createElement('div');
                card.className = 'movie-card';

                const poster = movie.Poster !== "N/A" ? movie.Poster : 'https://via.placeholder.com/300x450?text=No+Poster';
                const plot = movie.Plot !== "N/A" ? movie.Plot : 'No plot available.';

                card.innerHTML = `
                    <img src="${poster}" alt="${movie.Title}" class="movie-poster">
                    <div class="movie-info">
                        <div class="movie-title">${movie.Title}</div>
                        <div class="movie-year">${movie.Year} • ${movie.Rated}</div>
                        <p class="movie-plot" style="font-size: 0.7rem; color: #ccc; margin-top: 5px; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;">${plot}</p>
                    </div>
                `;

                container.appendChild(card);
            });
        } else {
            container.innerHTML = '<p style="padding: 1rem;">No movies found.</p>';
        }
    } catch (error) {
        console.error('Error fetching movies:', error);
        container.innerHTML = '<p style="padding: 1rem; color: red;">Failed to load movies.</p>';
    }
}

// Show password message function (available to all modules)
function showPasswordMessage(message, type) {
    // Check if we're on a page with the password change modal
    const modal = document.getElementById('passwordChangeModal');
    if (modal) {
        // Show modal popup
        const modalBody = document.getElementById('passwordChangeModalBody');
        if (modalBody) {
            modalBody.innerHTML = `<div class="alert alert-${type}">${message}</div>`;
            const bootstrapModal = new bootstrap.Modal(modal);
            bootstrapModal.show();
        }
    } else {
        // Fallback to alert if modal doesn't exist
        alert(message);
    }
}

// Safe getter for staff list that always returns an array
function getSafeStaffList() {
    try {
        const parsed = JSON.parse(localStorage.getItem('staffList') || '[]');
        return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
        return [];
    }
}

// Create default admin account if not exists
function createDefaultAdmin() {
    const staffList = getSafeStaffList();
    const adminExists = staffList.find(
        s => s.role === 'admin' && s.email === 'admin@clinic.com'
    );
    
    if (!adminExists || adminExists.password !== 'Admin@123') {
        const defaultAdmin = {
            name: 'Administrator',
            dob: '1990-01-01',
            gender: 'Other',
            phone: '1234567890',
            address: 'Clinic Admin',
            email: 'admin@clinic.com',
            role: 'admin',
            specialization: '',
            fee: '',
            days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
            startTime: '09:00',
            endTime: '17:00',
            password: 'Admin@123',
            createdAt: new Date().toISOString()
        };
        staffList.push(defaultAdmin);
        localStorage.setItem('staffList', JSON.stringify(staffList));
    }
}

// Unified authentication for all staff members
function initLoginModule() {
    // Create default admin on first load
    createDefaultAdmin();

    const form = document.getElementById('unifiedLoginForm');
    if (form) {
        // Avoid duplicate bindings
        if (!form.__loginBound) {
            form.__loginBound = true;
			// Auto-hide error on user input
			var emailInput = document.getElementById('email');
			var passwordInput = document.getElementById('password');
			var loginError = document.getElementById('loginError');
			function hideLoginError() {
				if (loginError) loginError.classList.add('d-none');
			}
			if (emailInput) emailInput.addEventListener('input', hideLoginError);
			if (passwordInput) passwordInput.addEventListener('input', hideLoginError);

			// Simple rate limit using localStorage (5 attempts, 60s lockout)
			function getLoginState() {
				try {
					var s = JSON.parse(localStorage.getItem('loginState') || '{}');
					return s && typeof s === 'object' ? s : {};
				} catch (e) { return {}; }
			}
			function setLoginState(state) {
				localStorage.setItem('loginState', JSON.stringify(state));
			}
            form.addEventListener('submit', function(e) {
                e.preventDefault();
				var rawEmail = document.getElementById('email').value || '';
				var rawPassword = document.getElementById('password').value || '';
				var email = rawEmail.trim().toLowerCase();
				var password = rawPassword.trim();

				// Check lockout
				var state = getLoginState();
				var now = Date.now();
				if (state.lockUntil && now < state.lockUntil) {
					if (loginError) {
						loginError.textContent = 'Too many attempts. Please try again in a minute.';
						loginError.classList.remove('d-none');
					}
					return;
				}

                // Get staff list and check credentials
                const staffList = getSafeStaffList();
                const staff = staffList.find(s => s.email === email && s.password === password);

                if (staff) {
                    // Store user session
                    localStorage.setItem('currentUser', JSON.stringify(staff));

                    if (staff.password === "Welcome@123") {
                        staff.mustChangePassword = true;
                        localStorage.setItem('currentUser', JSON.stringify(staff));
                    } else {
                        staff.mustChangePassword = false;
                        localStorage.setItem('currentUser', JSON.stringify(staff));
                    }
                    localStorage.setItem('userLoggedIn', 'true');

                    // Redirect based on role
                    switch (staff.role) {
                        case 'admin':
                            window.location.href = 'admin.html';
                            break;
                        case 'receptionist':
                            window.location.href = 'receptionist.html';
                            break;
                        case 'doctor':
                            window.location.href = 'doctor.html';
                            break;
                        case 'pharmacist':
                            window.location.href = 'pharmacist.html';
                            break;
                        case 'lab technician':
                            window.location.href = 'labtech.html';
                            break;
                        default:
                            alert('Role not supported yet. Please contact administrator.');
                            break;
                    }
                } else {
					// Increment attempts
					var attempts = (state.attempts || 0) + 1;
					state.attempts = attempts;
					state.lastAttempt = now;
					if (attempts >= 5) {
						state.lockUntil = now + 60 * 1000; // 60s
						state.attempts = 0;
					}
					setLoginState(state);
					if (loginError) {
						loginError.textContent = 'Invalid credentials. Please try again.';
						loginError.classList.remove('d-none');
					}
                }
            });
        }
    }

    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (currentUser && currentUser.mustChangePassword) {
        // Switch to Change Password tab only if Bootstrap and target tab exist
        const profileTabEl = document.querySelector('#profile-tab');
        if (typeof window !== 'undefined' && window.bootstrap && window.bootstrap.Tab && profileTabEl) {
            const tab = new bootstrap.Tab(profileTabEl);
            tab.show();
        }
        showPasswordMessage('You must change your password before using the system.', 'warning');
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLoginModule);
} else {
    // DOM already parsed
    initLoginModule();
}

// Check if user is logged in on protected pages
function checkUserAuth() {
    console.log('Checking user authentication...');
    const userLoggedIn = localStorage.getItem('userLoggedIn');
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    
    console.log('userLoggedIn:', userLoggedIn);
    console.log('currentUser:', currentUser);
    
    if (!userLoggedIn || !currentUser) {
        alert('Authentication failed, redirecting to login');
        window.location.href = 'login.html';
        return false;
    }
    
    console.log('Authentication successful');
    return currentUser;
}

// Check if user has required role
function checkUserRole(requiredRole) {
    console.log('Checking role:', requiredRole);
    const currentUser = checkUserAuth();
    if (!currentUser) {
        console.log('No current user found');
        return false;
    }
    
    console.log('Current user role:', currentUser.role);
    if (currentUser.role !== requiredRole) {
        console.log('Role mismatch. Required:', requiredRole, 'Current:', currentUser.role);
        alert('Access denied. You do not have permission to access this module.');
        window.location.href = 'login.html';
        return false;
    }
    
    console.log('Role check passed');
    return currentUser;
}

// Logout function
function logout() {
    localStorage.removeItem('userLoggedIn');
    localStorage.removeItem('currentUser');
    window.location.href = 'login.html';
} 
// Safe auth shims if core auth helpers are not loaded
if (typeof checkUserAuth !== 'function') {
    function checkUserAuth() {
        try {
            var userLoggedIn = localStorage.getItem('userLoggedIn');
            var currentUser = JSON.parse(localStorage.getItem('currentUser'));
            if (!userLoggedIn || !currentUser) {
                window.location.href = 'login.html';
                return false;
            }
            return currentUser;
        } catch (e) {
            window.location.href = 'login.html';
            return false;
        }
    }
}
if (typeof checkUserRole !== 'function') {
    function checkUserRole(requiredRole) {
        var user = checkUserAuth();
        if (!user || user.role !== requiredRole) {
            alert('Access denied. You do not have permission to access this module.');
            window.location.href = 'login.html';
            return false;
        }
        return user;
    }
}

// Check admin role first - before any other code executes
const currentUser = checkUserRole('admin');
if (!currentUser) {
    // If authentication fails, the page will redirect to login
    // No need to continue loading the rest of the script
    throw new Error('Authentication failed');
}

// Utility: Get staff list from localStorage
function getStaffList() {
    return JSON.parse(localStorage.getItem('staffList') || '[]');
}

// Utility: Save staff list to localStorage
function saveStaffList(list) {
    localStorage.setItem('staffList', JSON.stringify(list));
}

// Utility: Generate default password
function generateDefaultPassword() {
    return 'Welcome@123';
}

// Track edit mode index (null when adding)
let editIndex = null;

// Populate staff table
function populateStaffTable() {
    const tbody = document.querySelector('#staffTable tbody');
    tbody.innerHTML = '';
    const staffList = getStaffList();
    staffList.forEach((staff, idx) => {
        const tr = document.createElement('tr');
        const passwordBtn = staff.role === 'admin'
            ? `<button class="btn btn-sm btn-warning me-1" onclick="changePassword(${idx})">Change Password</button>`
            : `<button class="btn btn-sm btn-warning me-1" onclick="resetPassword(${idx})">Reset Password</button>`;
        tr.innerHTML = `
            <td>${staff.name}</td>
            <td>${staff.role}</td>
            <td>${staff.email}</td>
            <td>${staff.phone}</td>
            <td>
                <button class="btn btn-sm btn-info me-1" onclick="viewStaff(${idx})">View</button>
                <button class="btn btn-sm btn-primary me-1" onclick="editStaff(${idx})">Edit</button>
                ${passwordBtn}
                <button class="btn btn-sm btn-danger" onclick="deleteStaff(${idx})">Delete</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

// Show/hide doctor fields
function handleRoleChange() {
    const role = document.getElementById('role').value;
    const doctorFields = document.getElementById('doctorFields');
    if (role === 'doctor') {
        doctorFields.classList.remove('d-none');
        document.getElementById('specialization').required = true;
        document.getElementById('fee').required = true;
    } else {
        doctorFields.classList.add('d-none');
        document.getElementById('specialization').required = false;
        document.getElementById('fee').required = false;
    }
}

document.addEventListener('DOMContentLoaded', function() {
    console.log('Admin module loaded');
    
    // Add dummy staff if staffList is empty
    let staffList = getStaffList();
    // Seed demo staff when only default admin exists
    if (Array.isArray(staffList) && staffList.length === 1) {
        staffList = staffList.concat([
            {
                name: 'Dr. John Doe',
                dob: '1980-05-15',
                gender: 'Male',
                phone: '9000000001',
                address: '123 Main St',
                email: 'doctor1@clinic.com',
                role: 'doctor',
                specialization: 'Cardiology',
                fee: '500',
                days: ['Monday', 'Wednesday', 'Friday'],
                startTime: '09:00',
                endTime: '17:00',
                password: generateDefaultPassword()
            },
            {
                name: 'Pharma Jane',
                dob: '1985-08-20',
                gender: 'Female',
                phone: '9000000002',
                address: '456 Elm St',
                email: 'pharma1@clinic.com',
                role: 'pharmacist',
                specialization: '',
                fee: '',
                days: ['Monday', 'Tuesday', 'Thursday'],
                startTime: '10:00',
                endTime: '18:00',
                password: generateDefaultPassword()
            },
            {
                name: 'Lab Sam',
                dob: '1990-03-10',
                gender: 'Other',
                phone: '9000000003',
                address: '789 Oak St',
                email: 'lab1@clinic.com',
                role: 'lab technician',
                specialization: '',
                fee: '',
                days: ['Tuesday', 'Thursday'],
                startTime: '08:00',
                endTime: '16:00',
                password: generateDefaultPassword()
            },
            {
                name: 'Reception Max',
                dob: '1992-12-01',
                gender: 'Male',
                phone: '9000000004',
                address: '321 Pine St',
                email: 'recept1@clinic.com',
                role: 'receptionist',
                specialization: '',
                fee: '',
                days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
                startTime: '08:30',
                endTime: '17:30',
                password: generateDefaultPassword()
            }
        ]);
        saveStaffList(staffList);
    }
    
    console.log('Admin role verified, initializing...');
    populateStaffTable();
    document.getElementById('role').addEventListener('change', handleRoleChange);
    
    // Clear error styling when user types in email field
    document.getElementById('email').addEventListener('input', function() {
        this.classList.remove('is-invalid');
        const errorDiv = this.parentNode.querySelector('.invalid-feedback');
        if (errorDiv) {
            errorDiv.remove();
        }
    });
    document.getElementById('phone').addEventListener('input', function() {
        this.classList.remove('is-invalid');
    });
    document.getElementById('dob').addEventListener('input', function() {
        this.classList.remove('is-invalid');
    });
    document.getElementById('staffForm').addEventListener('submit', function(e) {
        e.preventDefault();
        const staffList = getStaffList();
        const name = (document.getElementById('name').value || '').trim();
        const dob = (document.getElementById('dob').value || '').trim();
        const gender = (document.getElementById('gender').value || '').trim();
        const phone = (document.getElementById('phone').value || '').trim();
        const address = (document.getElementById('address').value || '').trim();
        const email = (document.getElementById('email').value || '').trim().toLowerCase();
        const role = (document.getElementById('role').value || '').trim();
        const specialization = (document.getElementById('specialization').value || '').trim();
        const fee = (document.getElementById('fee').value || '').toString().trim();
        const days = [];
        ['mon','tue','wed','thu','fri','sat','sun'].forEach(day => {
            if (document.getElementById(day).checked) days.push(document.getElementById(day).value);
        });
        const startTime = document.getElementById('startTime').value;
        const endTime = document.getElementById('endTime').value;

        // Basic name validation (2-80 chars, letters/spaces/.-)
        var nameOk = /^[A-Za-z .-]{2,80}$/.test(name);
        if (!nameOk) {
            alert('Please enter a valid name (letters, spaces, . and - only).');
            document.getElementById('name').focus();
            return;
        }

        // Validate at least one day is selected
        if (days.length === 0) {
            alert('Please select at least one working day.');
            return;
        }

        // Validate start and end time
        if (!startTime || !endTime) {
            alert('Please enter both start and end time.');
            return;
        }

        // Phone number validation (country simple rule)
        const phoneField = document.getElementById('phone');
        if (!isValidPhoneNumber(phone)) {
            phoneField.classList.add('is-invalid');
            phoneField.focus();
            return;
        } else {
            phoneField.classList.remove('is-invalid');
        }

        // Age validation (21-75) and not in future
        const dobField = document.getElementById('dob');
        const today = new Date();
        const birthDate = new Date(dob);
        if (birthDate > today) {
            dobField.classList.add('is-invalid');
            var dobError = document.getElementById('dobError');
            if (dobError) dobError.textContent = 'Birthday cannot exist in future.';
            dobField.focus();
            return;
        }
        let age = today.getFullYear() - birthDate.getFullYear();
        const m = today.getMonth() - birthDate.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
            age--;
        }
        if (age < 21) {
            dobField.classList.add('is-invalid');
            var dobError = document.getElementById('dobError');
            if (dobError) dobError.textContent = 'Staff is younger than 20 years.';
            dobField.focus();
            return;
        }
        if (age > 75) {
            dobField.classList.add('is-invalid');
            var dobError = document.getElementById('dobError');
            if (dobError) dobError.textContent = 'Staff is older than 75 years.';
            dobField.focus();
            return;
        }
        dobField.classList.remove('is-invalid');

        // Duplicate checks (exclude current index when editing)
        const duplicateEmail = staffList.find((s, i) => (s.email || '').toLowerCase() === email && i !== (editIndex == null ? -1 : editIndex));
        if (duplicateEmail) {
            const emailField = document.getElementById('email');
            emailField.classList.add('is-invalid');
            let errorDiv = emailField.parentNode.querySelector('.invalid-feedback');
            if (!errorDiv) {
                errorDiv = document.createElement('div');
                errorDiv.className = 'invalid-feedback';
                emailField.parentNode.appendChild(errorDiv);
            }
            errorDiv.textContent = 'Staff already exists with this email address!';
            emailField.focus();
            return;
        }

        const duplicatePhone = staffList.find((s, i) => (s.phone || '').trim() === phone && i !== (editIndex == null ? -1 : editIndex));
        if (duplicatePhone) {
            phoneField.classList.add('is-invalid');
            let phoneErrorDiv = document.getElementById('phoneError');
            if (phoneErrorDiv) {
                phoneErrorDiv.textContent = 'Staff already exists with this phone number!';
            }
            phoneField.focus();
            return;
        } else {
            let phoneErrorDiv = document.getElementById('phoneError');
            if (phoneErrorDiv) {
                phoneErrorDiv.textContent = 'Phone number must be exactly 10 digits and contain only numbers (no spaces or symbols).';
            }
        }

        // Remove any existing email error styling
        const emailField = document.getElementById('email');
        emailField.classList.remove('is-invalid');
        const errorDiv = emailField.parentNode.querySelector('.invalid-feedback');
        if (errorDiv) {
            errorDiv.remove();
        }

        // Role validation
        var allowedRoles = ['admin','doctor','pharmacist','lab technician','receptionist'];
        if (!allowedRoles.includes(role)) {
            alert('Please select a valid role.');
            document.getElementById('role').focus();
            return;
        }

        // Doctor-specific validations
        var feeNumber = fee ? Number(fee) : 0;
        if (role === 'doctor') {
            if (specialization.length < 2 || specialization.length > 60) {
                alert('Please enter a valid specialization (2–60 characters).');
                document.getElementById('specialization').focus();
                return;
            }
            if (!(feeNumber > 0)) {
                alert('Please enter a valid positive consultation fee.');
                document.getElementById('fee').focus();
                return;
            }
        }

        // Time range validation
        if (startTime && endTime) {
            if (endTime <= startTime) {
                alert('End time must be greater than start time.');
                document.getElementById('endTime').focus();
                return;
            }
        }

        const newStaffData = {
            name, dob, gender, phone, address, email, role,
            specialization: role === 'doctor' ? specialization : '',
            fee: role === 'doctor' ? String(feeNumber) : '',
            days, startTime, endTime
        };

        if (editIndex != null) {
            // Preserve existing password when editing
            const existing = staffList[editIndex] || {};
            newStaffData.password = existing.password || generateDefaultPassword();
            staffList[editIndex] = newStaffData;
            saveStaffList(staffList);
            populateStaffTable();
            alert('Staff updated successfully.');
            // Reset form and edit mode
            editIndex = null;
            document.querySelector('#staffForm button[type="submit"]').textContent = 'Add Staff';
            document.getElementById('staffForm').reset();
            handleRoleChange();
        } else {
            // New staff: create with default password and show credentials
            newStaffData.password = generateDefaultPassword();
            staffList.push(newStaffData);
            saveStaffList(staffList);
            populateStaffTable();
            document.getElementById('credEmail').textContent = email;
            document.getElementById('credPassword').textContent = newStaffData.password;
            var modal = new bootstrap.Modal(document.getElementById('credentialsModal'));
            modal.show();
            document.getElementById('staffForm').reset();
            handleRoleChange();
        }
    });

    // Admin password change logic
    const passwordForm = document.getElementById('passwordChangeForm');
    if (passwordForm) {
        passwordForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const currentPassword = document.getElementById('currentPassword').value;
            const newPassword = document.getElementById('newPassword').value;
            const confirmPassword = document.getElementById('confirmPassword').value;
            const messageDiv = document.getElementById('passwordMessage');
            messageDiv.classList.add('d-none');

            // Get current admin from localStorage
            let staffList = getStaffList();
            let admin = staffList.find(s => s.role === 'admin');
            if (!admin) {
                messageDiv.textContent = 'Admin account not found.';
                messageDiv.className = 'alert alert-danger mt-3';
                messageDiv.classList.remove('d-none');
                return;
            }
            if (currentPassword !== admin.password) {
                messageDiv.textContent = 'Current password is incorrect.';
                messageDiv.className = 'alert alert-danger mt-3';
                messageDiv.classList.remove('d-none');
                return;
            }
            if (newPassword.length < 6) {
                messageDiv.textContent = 'New password must be at least 6 characters.';
                messageDiv.className = 'alert alert-warning mt-3';
                messageDiv.classList.remove('d-none');
                return;
            }
            if (newPassword !== confirmPassword) {
                messageDiv.textContent = 'New password and confirmation do not match.';
                messageDiv.className = 'alert alert-warning mt-3';
                messageDiv.classList.remove('d-none');
                return;
            }
            // Update password
            admin.password = newPassword;
            // Also update in localStorage
            staffList = staffList.map(s => s.role === 'admin' ? admin : s);
            saveStaffList(staffList);
            // Update currentUser if logged in as admin
            let currentUser = JSON.parse(localStorage.getItem('currentUser'));
            if (currentUser && currentUser.role === 'admin') {
                currentUser.password = newPassword;
                localStorage.setItem('currentUser', JSON.stringify(currentUser));
            }
            messageDiv.textContent = 'Password changed successfully!';
            messageDiv.className = 'alert alert-success mt-3';
            messageDiv.classList.remove('d-none');
            passwordForm.reset();
        });
    }
});

// Edit staff
function editStaff(idx) {
    // Switch to Add Staff tab
    var addStaffTab = document.getElementById('add-staff-tab');
    if (addStaffTab && window.bootstrap && window.bootstrap.Tab) {
        var tab = new bootstrap.Tab(addStaffTab);
        tab.show();
    }
    const staffList = getStaffList();
    const staff = staffList[idx];
    if (!staff) return;
    editIndex = idx;
    document.getElementById('name').value = staff.name;
    document.getElementById('dob').value = staff.dob;
    document.getElementById('gender').value = staff.gender;
    document.getElementById('phone').value = staff.phone;
    document.getElementById('address').value = staff.address;
    document.getElementById('email').value = staff.email;
    document.getElementById('role').value = staff.role;
    handleRoleChange();
    document.getElementById('specialization').value = staff.specialization || '';
    document.getElementById('fee').value = staff.fee || '';
    ['mon','tue','wed','thu','fri','sat','sun'].forEach(day => {
        document.getElementById(day).checked = Array.isArray(staff.days) && staff.days.includes(document.getElementById(day).value);
    });
    document.getElementById('startTime').value = staff.startTime;
    document.getElementById('endTime').value = staff.endTime;
    var submitBtn = document.querySelector('#staffForm button[type="submit"]');
    if (submitBtn) submitBtn.textContent = 'Save Changes';
}

// Delete staff
function deleteStaff(idx) {
    if (!confirm('Are you sure you want to delete this staff member?')) return;
    const staffList = getStaffList();
    staffList.splice(idx, 1);
    saveStaffList(staffList);
    populateStaffTable();
}

// Change password (admin edits a staff member's password)
function changePassword(idx) {
    const staffList = getStaffList();
    const staff = staffList[idx];
    if (!staff || staff.role !== 'admin') {
        alert('Only admin accounts can change their password here. Use Reset Password for other staff.');
        return;
    }
    var modalEl = document.getElementById('changePasswordModal');
    if (!modalEl) return;
    // Fill modal context
    document.getElementById('cp_name').textContent = staff.name;
    document.getElementById('cp_email').textContent = staff.email;
    document.getElementById('cp_new').value = '';
    document.getElementById('cp_confirm').value = '';
    document.getElementById('cp_error').classList.add('d-none');
    modalEl.dataset.index = String(idx);
    if (window.bootstrap && window.bootstrap.Modal) {
        var modal = new bootstrap.Modal(modalEl);
        modal.show();
    }
}

function submitChangePassword() {
    var modalEl = document.getElementById('changePasswordModal');
    if (!modalEl) return;
    var idx = Number(modalEl.dataset.index);
    var newPass = (document.getElementById('cp_new').value || '').trim();
    var confirmPass = (document.getElementById('cp_confirm').value || '').trim();
    var errorDiv = document.getElementById('cp_error');
    errorDiv.classList.add('d-none');
    if (newPass.length < 8) {
        errorDiv.textContent = 'New password must be at least 8 characters.';
        errorDiv.classList.remove('d-none');
        return;
    }
    if (newPass !== confirmPass) {
        errorDiv.textContent = 'New password and confirmation do not match.';
        errorDiv.classList.remove('d-none');
        return;
    }
    const staffList = getStaffList();
    if (!staffList[idx]) return;
    staffList[idx].password = newPass;
    saveStaffList(staffList);
    // Close modal
    if (window.bootstrap && window.bootstrap.Modal) {
        var modal = bootstrap.Modal.getInstance(modalEl) || new bootstrap.Modal(modalEl);
        modal.hide();
    }
    alert('Password updated successfully.');
}

// Reset password to default for non-admin staff
function resetPassword(idx) {
    const staffList = getStaffList();
    const staff = staffList[idx];
    if (!staff) return;
    if (staff.role === 'admin') {
        alert('Admin password cannot be reset to default here. Use Change Password.');
        return;
    }
    if (!confirm(`Reset password for ${staff.name}?`)) return;
    staff.password = generateDefaultPassword();
    staffList[idx] = staff;
    saveStaffList(staffList);
    populateStaffTable();
    alert('Password has been reset to the default password.');
}

// Validates that a phone number has exactly 10 digits
function isValidPhoneNumber(phone) {
    return /^\d{10}$/.test(phone);
}

// View staff details in modal
function viewStaff(idx) {
    const staffList = getStaffList();
    const staff = staffList[idx];
    if (!staff) return;
    document.getElementById('v_name').textContent = staff.name || '';
    document.getElementById('v_role').textContent = staff.role || '';
    document.getElementById('v_gender').textContent = staff.gender || '';
    document.getElementById('v_email').textContent = staff.email || '';
    document.getElementById('v_phone').textContent = staff.phone || '';
    document.getElementById('v_address').textContent = staff.address || '';
    document.getElementById('v_dob').textContent = staff.dob || '';
    document.getElementById('v_start').textContent = staff.startTime || '';
    document.getElementById('v_end').textContent = staff.endTime || '';
    document.getElementById('v_days').textContent = Array.isArray(staff.days) ? staff.days.join(', ') : '';
    const docFields = document.getElementById('v_doctor_fields');
    if (staff.role === 'doctor') {
        if (docFields) docFields.classList.remove('d-none');
        document.getElementById('v_spec').textContent = staff.specialization || '';
        document.getElementById('v_fee').textContent = staff.fee || '';
    } else {
        if (docFields) docFields.classList.add('d-none');
        document.getElementById('v_spec').textContent = '';
        document.getElementById('v_fee').textContent = '';
    }
    var modalEl = document.getElementById('viewStaffModal');
    if (modalEl && window.bootstrap && window.bootstrap.Modal) {
        var modal = new bootstrap.Modal(modalEl);
        modal.show();
    }
}
// Example usage:
// console.log(isValidPhoneNumber('9876543210')); // true
// console.log(isValidPhoneNumber('5123456789')); // false 
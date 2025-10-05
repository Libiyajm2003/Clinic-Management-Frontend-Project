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

// Check receptionist role first - before any other code executes
const currentUser = checkUserRole('receptionist');
if (!currentUser) {
    // If authentication fails, the page will redirect to login
    // No need to continue loading the rest of the script
    throw new Error('Authentication failed');
}

// Utility functions
function getPatients() {
    return JSON.parse(localStorage.getItem('patients') || '[]');
}

function savePatients(patients) {
    localStorage.setItem('patients', JSON.stringify(patients));
}

// Recent patients functionality
function getRecentPatients() {
    return JSON.parse(localStorage.getItem('recentPatients') || '[]');
}

function saveRecentPatients(recentPatients) {
    localStorage.setItem('recentPatients', JSON.stringify(recentPatients));
}

function addToRecentPatients(patient) {
    let recentPatients = getRecentPatients();
    
    // Remove if already exists
    recentPatients = recentPatients.filter(p => p.id !== patient.id);
    
    // Add to beginning
    recentPatients.unshift({
        id: patient.id,
        name: patient.name,
        phone: patient.phone,
        lastAccessed: new Date().toISOString()
    });
    
    // Keep only last 10
    recentPatients = recentPatients.slice(0, 10);
    
    saveRecentPatients(recentPatients);
}

function getAppointments() {
    return JSON.parse(localStorage.getItem('appointments') || '[]');
}

function saveAppointments(appointments) {
    localStorage.setItem('appointments', JSON.stringify(appointments));
}

function getStaffList() {
    return JSON.parse(localStorage.getItem('staffList') || '[]');
}

function saveStaffList(list) {
    localStorage.setItem('staffList', JSON.stringify(list));
}

// Generate unique patient ID
function generatePatientId() {
    const patients = getPatients();
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `MMR${timestamp}${random}`;
}

// Generate appointment ID
function generateAppointmentId() {
    const appointments = getAppointments();
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `APT${timestamp}${random}`;
}

// Generate token number based on specialization
function generateToken(doctorSpecialization) {
    const appointments = getAppointments();
    const today = new Date().toISOString().split('T')[0];
    const todayAppointments = appointments.filter(apt => 
        apt.date === today && apt.specialization === doctorSpecialization
    );
    return todayAppointments.length + 1;
}

// Load doctors for appointment form
function loadDoctors() {
    const staffList = getStaffList();
    const doctors = staffList.filter(staff => staff.role === 'doctor');
    const doctorSelect = document.getElementById('appointmentDoctor');
    const reportDoctorSelect = document.getElementById('reportDoctor');
    
    if (doctorSelect) {
        doctorSelect.innerHTML = '<option value="">Select Doctor</option>';
        doctors.forEach(doctor => {
            doctorSelect.innerHTML += `<option value="${doctor.name}">${doctor.name} (${doctor.specialization})</option>`;
        });
    }
    
    if (reportDoctorSelect) {
        reportDoctorSelect.innerHTML = '<option value="">All Doctors</option>';
        doctors.forEach(doctor => {
            reportDoctorSelect.innerHTML += `<option value="${doctor.name}">${doctor.name}</option>`;
        });
    }
}

// Patient form handling
document.addEventListener('DOMContentLoaded', function() {
    // Add dummy patients if none exist
    let patients = getPatients();
    if (patients.length === 0) {
        patients = [
            {
                id: generatePatientId(),
                name: 'Alice Smith',
                dob: '1995-04-10',
                gender: 'Female',
                phone: '8000000001',
                address: '12 River Rd',
                email: 'alice.smith@example.com',
                isActive: true,
                createdAt: new Date().toISOString()
            },
            {
                id: generatePatientId(),
                name: 'Bob Johnson',
                dob: '1988-11-22',
                gender: 'Male',
                phone: '8000000002',
                address: '34 Lake Ave',
                email: 'bob.johnson@example.com',
                isActive: true,
                createdAt: new Date().toISOString()
            },
            {
                id: generatePatientId(),
                name: 'Charlie Lee',
                dob: '2000-07-15',
                gender: 'Other',
                phone: '8000000003',
                address: '56 Hill St',
                email: 'charlie.lee@example.com',
                isActive: true,
                createdAt: new Date().toISOString()
            }
        ];
        savePatients(patients);
    }
    if (document.getElementById('patientForm')) {
        document.getElementById('patientForm').addEventListener('submit', function(e) {
            e.preventDefault();
            
            // Validate date of birth
            const dob = document.getElementById('patientDob').value;
            if (!validateDateOfBirth(dob)) {
                return;
            }
            
            const patients = getPatients();
            const patient = {
                id: generatePatientId(),
                name: document.getElementById('patientName').value,
                dob: dob,
                gender: document.getElementById('patientGender').value,
                phone: document.getElementById('patientPhone').value,
                address: document.getElementById('patientAddress').value,
                email: document.getElementById('patientEmail').value || '',
                isActive: true,
                createdAt: new Date().toISOString()
            };
            
            patients.push(patient);
            savePatients(patients);
            
            alert(`Patient added successfully!\nPatient MMR ID: ${patient.id}`);
            document.getElementById('patientForm').reset();
        });
    }
    
    // Load doctors when page loads
    loadDoctors();
    
    // Set today's date for appointment and report forms
    const today = new Date().toISOString().split('T')[0];
    if (document.getElementById('appointmentDate')) {
        document.getElementById('appointmentDate').value = today;
        document.getElementById('appointmentDate').setAttribute('min', today); // Prevent previous dates
    }
    if (document.getElementById('reportDate')) {
        document.getElementById('reportDate').value = today;
    }
    
    // Password change form handling
    if (document.getElementById('passwordChangeForm')) {
        document.getElementById('passwordChangeForm').addEventListener('submit', function(e) {
            e.preventDefault();
            handlePasswordChange();
        });
    }

    // Force password change if mustChangePassword is true
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (currentUser && currentUser.mustChangePassword) {
        var profileTab = document.querySelector('#profile-tab');
        if (profileTab && window.bootstrap && window.bootstrap.Tab) {
            var tab = new bootstrap.Tab(profileTab);
            tab.show();
        }
        showPasswordMessage('You must change your password before using the system.', 'warning');
    }

    // Remove any lingering modal-backdrop
    document.querySelectorAll('.modal-backdrop').forEach(el => el.remove());
    
    // Initialize quick search functionality
    initializeQuickSearch();
});

// Patient search functionality
function searchPatients() {
    const searchById = document.getElementById('searchById').value.trim().toLowerCase();
    const searchByName = document.getElementById('searchByName').value.trim().toLowerCase();
    const searchByPhone = document.getElementById('searchByPhone').value.trim();

    const patients = getPatients();
    let results = patients.filter(patient => {
        return (!searchById || patient.id.toLowerCase().includes(searchById)) &&
               (!searchByName || patient.name.toLowerCase().includes(searchByName)) &&
               (!searchByPhone || patient.phone.includes(searchByPhone));
    });

    displaySearchResults(results);
}

function clearSearch() {
    document.getElementById('searchById').value = '';
    document.getElementById('searchByName').value = '';
    document.getElementById('searchByPhone').value = '';
    document.getElementById('searchResults').innerHTML = '';
}

function displaySearchResults(patients) {
    const resultsDiv = document.getElementById('searchResults');
    
    if (patients.length === 0) {
        resultsDiv.innerHTML = '<div class="alert alert-info">No patients found.</div>';
        return;
    }
    
    let html = '<div class="table-responsive"><table class="table table-striped">';
    html += '<thead><tr><th>Patient MMR ID</th><th>Name</th><th>DOB</th><th>Gender</th><th>Phone</th><th>Email</th><th>Address</th><th>Status</th><th>Actions</th></tr></thead><tbody>';
    
    patients.forEach(patient => {
        const status = patient.isActive !== false ? 'Active' : 'Inactive';
        const statusClass = patient.isActive !== false ? 'success' : 'secondary';
        
        html += `<tr>
            <td>${patient.id}</td>
            <td>${patient.name}</td>
            <td>${patient.dob}</td>
            <td>${patient.gender}</td>
            <td>${patient.phone}</td>
            <td>${patient.email || '-'}</td>
            <td>${patient.address || '-'}</td>
            <td><span class="badge bg-${statusClass}">${status}</span></td>
            <td>
                <button class="btn btn-sm btn-outline-primary" onclick="viewPatientDetails('${patient.id}')">
                    <i class="bi bi-eye"></i> View
                </button>
                <button class="btn btn-sm btn-outline-danger ms-1" onclick="deletePatient('${patient.id}')">
                    <i class="bi bi-trash"></i> Delete
                </button>
                <button class="btn btn-sm btn-outline-${patient.isActive !== false ? 'warning' : 'success'} ms-1" onclick="togglePatientStatus('${patient.id}')">
                    <i class="bi bi-${patient.isActive !== false ? 'pause' : 'play'}"></i> ${patient.isActive !== false ? 'Deactivate' : 'Activate'}
                </button>
            </td>
        </tr>`;
    });
    
    html += '</tbody></table></div>';
    resultsDiv.innerHTML = html;
}

// Appointment form handling
if (document.getElementById('appointmentForm')) {
    document.getElementById('appointmentForm').addEventListener('submit', function(e) {
        e.preventDefault();
        
        const patientId = document.getElementById('appointmentPatientId').value;
        const patients = getPatients();
        const patient = patients.find(p => p.id === patientId);
        
        if (!patient) {
            alert('Patient not found! Please enter a valid Patient MMR ID.');
            return;
        }
        
        const staffList = getStaffList();
        const doctor = staffList.find(s => s.name === document.getElementById('appointmentDoctor').value);
        
        if (!doctor) {
            alert('Please select a valid doctor.');
            return;
        }
        
        const appointmentDate = document.getElementById('appointmentDate').value;
        const appointmentTime = document.getElementById('appointmentTime').value;
        
        // Validate appointment time
        if (!appointmentTime) {
            alert('Please select an appointment time.');
            return;
        }
        
        // Check for duplicate appointments (same patient, same date - any doctor)
        const appointments = getAppointments();
        const existingAppointment = appointments.find(apt => 
            apt.patientId === patientId && 
            apt.date === appointmentDate
        );
        
        if (existingAppointment) {
            alert(`This patient already has an appointment on ${appointmentDate} at ${formatTimeWithAMPM(existingAppointment.time)} with ${existingAppointment.doctor}. Patients cannot have multiple appointments on the same day. Please choose a different date.`);
            return;
        }
        
        const appointment = {
            id: generateAppointmentId(),
            patientId: patientId,
            patientName: patient.name,
            doctor: doctor.name,
            specialization: doctor.specialization || 'General',
            date: appointmentDate,
            time: appointmentTime,
            type: document.getElementById('appointmentType').value,
            notes: document.getElementById('appointmentNotes').value,
            token: generateToken(doctor.specialization || 'General'),
            consultationFee: doctor.fee || 500,
            createdAt: new Date().toISOString()
        };
        
        appointments.push(appointment);
        saveAppointments(appointments);
        
        // Show appointment details modal
        showAppointmentDetails(appointment);
        
        // Clear any existing appointment displays
        clearAppointmentDisplays();
        
        document.getElementById('appointmentForm').reset();
        document.getElementById('appointmentDate').value = new Date().toISOString().split('T')[0];
    });
}

// Auto-fill patient name when patient ID is entered
if (document.getElementById('appointmentPatientId')) {
    document.getElementById('appointmentPatientId').addEventListener('blur', function() {
        const patientId = this.value.trim();
        if (patientId) {
            const patients = getPatients();
            const patient = patients.find(p => p.id === patientId);
            if (patient) {
                document.getElementById('appointmentPatientName').value = patient.name;
            } else {
                document.getElementById('appointmentPatientName').value = '';
                alert('Patient not found!');
            }
        }
    });
    
    // Check for existing appointments when date is selected
    if (document.getElementById('appointmentDate')) {
        document.getElementById('appointmentDate').addEventListener('change', function() {
            const patientId = document.getElementById('appointmentPatientId').value.trim();
            const selectedDate = this.value;
            
            if (patientId && selectedDate) {
                const appointments = getAppointments();
                const existingAppointment = appointments.find(apt => 
                    apt.patientId === patientId && 
                    apt.date === selectedDate
                );
                
                if (existingAppointment) {
                    alert(`⚠️ Warning: This patient already has an appointment on ${selectedDate} at ${formatTimeWithAMPM(existingAppointment.time)} with ${existingAppointment.doctor}. Patients cannot have multiple appointments on the same day.`);
                }
            }
        });
    }
}

function showAppointmentDetails(appointment) {
    document.getElementById('modalAppointmentId').textContent = appointment.id;
    document.getElementById('modalPatientId').textContent = appointment.patientId;
    document.getElementById('modalPatientName').textContent = appointment.patientName;
    document.getElementById('modalDoctor').textContent = appointment.doctor;
    document.getElementById('modalSpecialization').textContent = appointment.specialization || 'General';
    document.getElementById('modalDate').textContent = appointment.date;
    document.getElementById('modalTime').textContent = formatTimeWithAMPM(appointment.time);
    document.getElementById('modalType').textContent = appointment.type;
    document.getElementById('modalToken').textContent = appointment.token;
    document.getElementById('modalFee').textContent = appointment.consultationFee;
    document.getElementById('modalTotal').textContent = appointment.consultationFee;
    
    var modalEl = document.getElementById('appointmentModal');
    if (modalEl && window.bootstrap && window.bootstrap.Modal) {
        var modal = new bootstrap.Modal(modalEl);
        modal.show();
    } else {
        alert('Appointment created successfully for ' + appointment.patientName + ' with ' + appointment.doctor + ' on ' + appointment.date + ' at ' + formatTimeWithAMPM(appointment.time) + '. Token: ' + appointment.token);
    }
}

function printAppointment() {
    window.print();
}

// Password change functionality
function handlePasswordChange() {
    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    
    // Get current logged-in user
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (!currentUser) {
        showPasswordMessage('Session expired. Please login again.', 'danger');
        return;
    }
    
    // Get staff list and find the user
    const staffList = JSON.parse(localStorage.getItem('staffList') || '[]');
    const userIndex = staffList.findIndex(staff => 
        staff.role === currentUser.role && 
        staff.email === currentUser.email
    );
    
    if (userIndex === -1) {
        showPasswordMessage('User profile not found. Please contact admin.', 'danger');
        return;
    }
    
    // Check if current password matches
    if (currentPassword !== staffList[userIndex].password) {
        showPasswordMessage('Current password is incorrect.', 'danger');
        return;
    }
    
    // Check if new passwords match
    if (newPassword !== confirmPassword) {
        showPasswordMessage('New passwords do not match.', 'danger');
        return;
    }
    
    // Check password strength (minimum 8 characters)
    if (newPassword.length < 8 ||
        !/[A-Za-z]/.test(newPassword) ||
        !/[0-9]/.test(newPassword) ||
        !/[^A-Za-z0-9]/.test(newPassword)) {
        showPasswordMessage('New password must be at least 8 characters long and contain at least one letter, one number, and one symbol.', 'danger');
        return;
    }
    
    // Update password in staff list
    staffList[userIndex].password = newPassword;
    staffList[userIndex].mustChangePassword = false;
    localStorage.setItem('staffList', JSON.stringify(staffList));

    // Update current session
    currentUser.password = newPassword;
    currentUser.mustChangePassword = false;
    localStorage.setItem('currentUser', JSON.stringify(currentUser));
    
    showPasswordMessage('Password changed successfully!', 'success');
    document.getElementById('passwordChangeForm').reset();

    // Optionally reload after a short delay
    setTimeout(() => {
        location.reload();
    }, 1500);
}

function showPasswordMessage(message, type) {
    const messageDiv = document.getElementById('passwordMessage');
    messageDiv.textContent = message;
    messageDiv.className = `alert alert-${type} mt-3`;
    messageDiv.classList.remove('d-none');
}

// Report generation
function generateReport() {
    const date = document.getElementById('reportDate').value;
    const doctorFilter = document.getElementById('reportDoctor').value;
    
    const appointments = getAppointments();
    let filteredAppointments = appointments.filter(apt => apt.date === date);
    
    if (doctorFilter) {
        filteredAppointments = filteredAppointments.filter(apt => apt.doctor === doctorFilter);
    }
    
    displayReport(filteredAppointments, date, doctorFilter);
}

function displayReport(appointments, date, doctorFilter) {
    const summaryDiv = document.getElementById('reportSummary');
    const detailsDiv = document.getElementById('reportDetails');
    
    // Calculate totals
    const totalConsultations = appointments.length;
    const totalRevenue = appointments.reduce((sum, apt) => sum + apt.consultationFee, 0);
    
    // Summary
    summaryDiv.innerHTML = `
        <div class="row">
            <div class="col-md-4">
                <div class="card bg-primary text-white">
                    <div class="card-body">
                        <h5 class="card-title">Total Consultations</h5>
                        <h3>${totalConsultations}</h3>
                    </div>
                </div>
            </div>
            <div class="col-md-4">
                <div class="card bg-success text-white">
                    <div class="card-body">
                        <h5 class="card-title">Total Revenue</h5>
                        <h3>₹${totalRevenue}</h3>
                    </div>
                </div>
            </div>
            <div class="col-md-4">
                <div class="card bg-info text-white">
                    <div class="card-body">
                        <h5 class="card-title">Date</h5>
                        <h3>${date}</h3>
                    </div>
                </div>
            </div>
        </div>
        ${doctorFilter ? `<p class="mt-3"><strong>Filtered by:</strong> ${doctorFilter}</p>` : ''}
    `;
    
    // Details table
    if (appointments.length === 0) {
        detailsDiv.innerHTML = '<div class="alert alert-info">No consultations found for the selected criteria.</div>';
        return;
    }
    
    let html = '<div class="table-responsive"><table class="table table-striped">';
    html += '<thead><tr><th>Token</th><th>Patient MMR ID</th><th>Patient Name</th><th>Doctor</th><th>Specialization</th><th>Time</th><th>Type</th><th>Fee</th></tr></thead><tbody>';
    
    appointments.forEach(apt => {
        html += `<tr>
            <td>${apt.token}</td>
            <td>${apt.patientId}</td>
            <td>${apt.patientName}</td>
            <td>${apt.doctor}</td>
            <td>${apt.specialization || 'General'}</td>
            <td>${formatTimeWithAMPM(apt.time)}</td>
            <td>${apt.type}</td>
            <td>₹${apt.consultationFee}</td>
        </tr>`;
    });
    
    html += '</tbody></table></div>';
    detailsDiv.innerHTML = html;
}

// Quick Search Functionality
function initializeQuickSearch() {
    const quickSearchInput = document.getElementById('quickSearchInput');
    const quickSearchBtn = document.getElementById('quickSearchBtn');
    const quickSearchDropdown = document.getElementById('quickSearchDropdown');
    
    if (!quickSearchInput || !quickSearchBtn || !quickSearchDropdown) return;
    
    // Show dropdown on focus
    quickSearchInput.addEventListener('focus', function() {
        showQuickSearchDropdown();
    });
    
    // Hide dropdown when clicking outside
    document.addEventListener('click', function(e) {
        if (!quickSearchInput.contains(e.target) && !quickSearchDropdown.contains(e.target)) {
            hideQuickSearchDropdown();
        }
    });
    
    // Handle search input
    quickSearchInput.addEventListener('input', function() {
        const query = this.value.trim();
        if (query.length > 0) {
            performQuickSearch(query);
        } else {
            showQuickSearchDropdown();
        }
    });
    
    // Handle search button click
    quickSearchBtn.addEventListener('click', function() {
        const query = quickSearchInput.value.trim();
        if (query.length > 0) {
            performQuickSearch(query);
        } else {
            showQuickSearchDropdown();
        }
    });
    
    // Handle Enter key
    quickSearchInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            const query = this.value.trim();
            if (query.length > 0) {
                performQuickSearch(query);
                // Switch to search tab and populate search fields
                switchToSearchTab(query);
            }
        }
    });
    
    // Load recent patients on initialization
    loadRecentPatients();
}

function showQuickSearchDropdown() {
    const dropdown = document.getElementById('quickSearchDropdown');
    dropdown.style.display = 'block';
    loadRecentPatients();
}

function hideQuickSearchDropdown() {
    const dropdown = document.getElementById('quickSearchDropdown');
    dropdown.style.display = 'none';
}

function loadRecentPatients() {
    const recentPatients = getRecentPatients();
    const recentPatientsList = document.getElementById('recentPatientsList');
    
    if (recentPatients.length === 0) {
        recentPatientsList.innerHTML = '<div class="text-muted small">No recent patients</div>';
        return;
    }
    
    let html = '';
    recentPatients.forEach(patient => {
        const timeAgo = getTimeAgo(patient.lastAccessed);
        html += `
            <div class="d-flex justify-content-between align-items-center py-2 px-3 rounded quick-search-item" 
                 style="cursor: pointer;" onclick="selectRecentPatient('${patient.id}')">
                <div>
                    <div class="fw-medium">${patient.name}</div>
                    <small class="text-muted">${patient.id} • ${patient.phone}</small>
                </div>
                <small class="text-muted">${timeAgo}</small>
            </div>
        `;
    });
    
    recentPatientsList.innerHTML = html;
}

function performQuickSearch(query) {
    const patients = getPatients();
    const results = patients.filter(patient => {
        return patient.id.toLowerCase().includes(query.toLowerCase()) ||
               patient.name.toLowerCase().includes(query.toLowerCase()) ||
               patient.phone.includes(query);
    });
    
    displayQuickSearchResults(results);
}

function displayQuickSearchResults(results) {
    const quickSearchResults = document.getElementById('quickSearchResults');
    const quickSearchResultsList = document.getElementById('quickSearchResultsList');
    
    if (results.length === 0) {
        quickSearchResults.style.display = 'block';
        quickSearchResultsList.innerHTML = '<div class="text-muted small">No patients found</div>';
        return;
    }
    
    let html = '';
    results.slice(0, 5).forEach(patient => { // Show only first 5 results
        html += `
            <div class="d-flex justify-content-between align-items-center py-2 px-3 rounded quick-search-item" 
                 style="cursor: pointer;" onclick="selectPatientFromQuickSearch('${patient.id}')">
                <div>
                    <div class="fw-medium">${patient.name}</div>
                    <small class="text-muted">${patient.id} • ${patient.phone}</small>
                </div>
                <small class="text-muted">${patient.gender}</small>
            </div>
        `;
    });
    
    if (results.length > 5) {
        html += `<div class="text-center py-1"><small class="text-muted">+${results.length - 5} more results</small></div>`;
    }
    
    quickSearchResults.style.display = 'block';
    quickSearchResultsList.innerHTML = html;
}

function selectRecentPatient(patientId) {
    const patients = getPatients();
    const patient = patients.find(p => p.id === patientId);
    if (patient) {
        addToRecentPatients(patient);
        showPatientDetails(patient);
        hideQuickSearchDropdown();
    }
}

function selectPatientFromQuickSearch(patientId) {
    const patients = getPatients();
    const patient = patients.find(p => p.id === patientId);
    if (patient) {
        addToRecentPatients(patient);
        showPatientDetails(patient);
        hideQuickSearchDropdown();
    }
}

function switchToSearchTab(query) {
    // Switch to search tab
    const searchTab = document.getElementById('search-tab');
    if (searchTab && window.bootstrap && window.bootstrap.Tab) {
        const tab = new bootstrap.Tab(searchTab);
        tab.show();
    }
    
    // Populate search fields based on query
    setTimeout(() => {
        if (query.match(/^MMR\d+$/)) {
            // Looks like a patient ID
            document.getElementById('searchById').value = query;
        } else if (query.match(/^\d+$/)) {
            // Looks like a phone number
            document.getElementById('searchByPhone').value = query;
        } else {
            // Assume it's a name
            document.getElementById('searchByName').value = query;
        }
        
        // Trigger search
        searchPatients();
    }, 100);
}

function showPatientDetails(patient) {
    // Switch to search tab and show patient details
    switchToSearchTab(patient.id);
}

// Patient Lists Functions
function showAllPatients() {
    const patients = getPatients();
    switchToSearchTab('');
    setTimeout(() => {
        displaySearchResults(patients);
    }, 100);
    hideQuickSearchDropdown();
}

function showTodayAppointments() {
    const today = new Date().toISOString().split('T')[0];
    const appointments = getAppointments();
    const todayAppointments = appointments.filter(apt => apt.date === today);
    
    if (todayAppointments.length === 0) {
        alert('No appointments scheduled for today.');
        return;
    }
    
    // Switch to search tab
    const searchTab = document.getElementById('search-tab');
    if (searchTab && window.bootstrap && window.bootstrap.Tab) {
        const tab = new bootstrap.Tab(searchTab);
        tab.show();
    }
    
    // Display today's appointments in search results
    displayAppointmentsInSearchResults(todayAppointments, 'Today\'s Appointments');
    
    hideQuickSearchDropdown();
}

function displayTodayAppointments(appointments) {
    // Create or update the appointments display section
    let appointmentsDisplay = document.getElementById('todayAppointmentsDisplay');
    
    if (!appointmentsDisplay) {
        // Create the display section if it doesn't exist
        const appointmentsCard = document.querySelector('#appointments .card');
        appointmentsDisplay = document.createElement('div');
        appointmentsDisplay.id = 'todayAppointmentsDisplay';
        appointmentsDisplay.className = 'mt-4';
        appointmentsCard.appendChild(appointmentsDisplay);
    }
    
    // Sort appointments by time
    appointments.sort((a, b) => a.time.localeCompare(b.time));
    
    let html = `
        <div class="card">
            <div class="card-header">
                <h6 class="mb-0">
                    <i class="bi bi-calendar-day me-1"></i>Today's Appointments (${appointments.length})
                </h6>
            </div>
            <div class="card-body">
    `;
    
    if (appointments.length === 0) {
        html += '<div class="alert alert-info">No appointments scheduled for today.</div>';
    } else {
        html += '<div class="table-responsive"><table class="table table-striped table-sm">';
        html += '<thead><tr><th>Time</th><th>Patient</th><th>Doctor</th><th>Type</th><th>Token</th><th>Notes</th><th>Actions</th></tr></thead><tbody>';
        
        appointments.forEach(apt => {
            html += `<tr>
                <td>${formatTimeWithAMPM(apt.time)}</td>
                <td>${apt.patientName}<br><small class="text-muted">${apt.patientId}</small></td>
                <td>${apt.doctor}<br><small class="text-muted">${apt.specialization || 'General'}</small></td>
                <td><span class="badge bg-${apt.type === 'OP' ? 'primary' : 'success'}">${apt.type}</span></td>
                <td><span class="badge bg-info">${apt.token}</span></td>
                <td>${apt.notes || '-'}</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary" onclick="viewAppointmentDetails('${apt.id}')">
                        <i class="bi bi-eye"></i>
                    </button>
                </td>
            </tr>`;
        });
        
        html += '</tbody></table></div>';
    }
    
    html += `
            </div>
        </div>
    `;
    
    appointmentsDisplay.innerHTML = html;
}

function viewAppointmentDetails(appointmentId) {
    const appointments = getAppointments();
    const appointment = appointments.find(apt => apt.id === appointmentId);
    
    if (appointment) {
        showAppointmentDetails(appointment);
    }
}

function clearAppointmentDisplays() {
    // Clear today's appointments display
    const todayDisplay = document.getElementById('todayAppointmentsDisplay');
    if (todayDisplay) {
        todayDisplay.remove();
    }
    
    // Clear week's appointments display
    const weekDisplay = document.getElementById('weekAppointmentsDisplay');
    if (weekDisplay) {
        weekDisplay.remove();
    }
}


function displayAppointmentsInSearchResults(appointments, title) {
    const resultsDiv = document.getElementById('searchResults');
    
    // Sort appointments by date and time
    appointments.sort((a, b) => {
        if (a.date === b.date) {
            return a.time.localeCompare(b.time);
        }
        return a.date.localeCompare(b.date);
    });
    
    let html = `
        <div class="card">
            <div class="card-header">
                <h6 class="mb-0">
                    <i class="bi bi-calendar-${title.includes('Today') ? 'day' : 'week'} me-1"></i>${title} (${appointments.length})
                </h6>
            </div>
            <div class="card-body">
    `;
    
    if (appointments.length === 0) {
        html += '<div class="alert alert-info">No appointments found.</div>';
    } else {
        html += '<div class="table-responsive"><table class="table table-striped table-sm">';
        html += '<thead><tr><th>Date</th><th>Time</th><th>Patient</th><th>Doctor</th><th>Type</th><th>Token</th><th>Notes</th><th>Actions</th></tr></thead><tbody>';
        
        appointments.forEach(apt => {
            const aptDate = new Date(apt.date);
            const dayName = aptDate.toLocaleDateString('en-US', { weekday: 'short' });
            const dateStr = aptDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            
            html += `<tr>
                <td>${dayName}<br><small class="text-muted">${dateStr}</small></td>
                <td>${formatTimeWithAMPM(apt.time)}</td>
                <td>${apt.patientName}<br><small class="text-muted">${apt.patientId}</small></td>
                <td>${apt.doctor}<br><small class="text-muted">${apt.specialization || 'General'}</small></td>
                <td><span class="badge bg-${apt.type === 'OP' ? 'primary' : 'success'}">${apt.type}</span></td>
                <td><span class="badge bg-info">${apt.token}</span></td>
                <td>${apt.notes || '-'}</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary" onclick="viewAppointmentDetails('${apt.id}')">
                        <i class="bi bi-eye"></i>
                    </button>
                </td>
            </tr>`;
        });
        
        html += '</tbody></table></div>';
    }
    
    html += `
            </div>
        </div>
    `;
    
    resultsDiv.innerHTML = html;
}

function showRecentAppointments() {
    const appointments = getAppointments();
    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay()); // Start from Sunday
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6); // End on Saturday
    
    const weekAppointments = appointments.filter(apt => {
        const aptDate = new Date(apt.date);
        return aptDate >= startOfWeek && aptDate <= endOfWeek;
    });
    
    if (weekAppointments.length === 0) {
        alert('No appointments found for this week.');
        return;
    }
    
    // Switch to search tab
    const searchTab = document.getElementById('search-tab');
    if (searchTab && window.bootstrap && window.bootstrap.Tab) {
        const tab = new bootstrap.Tab(searchTab);
        tab.show();
    }
    
    // Display this week's appointments in search results
    displayAppointmentsInSearchResults(weekAppointments, 'This Week\'s Appointments');
    
    hideQuickSearchDropdown();
}

function displayWeekAppointments(appointments, startOfWeek, endOfWeek) {
    // Create or update the appointments display section
    let appointmentsDisplay = document.getElementById('weekAppointmentsDisplay');
    
    if (!appointmentsDisplay) {
        // Create the display section if it doesn't exist
        const appointmentsCard = document.querySelector('#appointments .card');
        appointmentsDisplay = document.createElement('div');
        appointmentsDisplay.id = 'weekAppointmentsDisplay';
        appointmentsDisplay.className = 'mt-4';
        appointmentsCard.appendChild(appointmentsDisplay);
    }
    
    // Sort appointments by date and time
    appointments.sort((a, b) => {
        if (a.date === b.date) {
            return a.time.localeCompare(b.time);
        }
        return a.date.localeCompare(b.date);
    });
    
    const startDateStr = startOfWeek.toISOString().split('T')[0];
    const endDateStr = endOfWeek.toISOString().split('T')[0];
    
    let html = `
        <div class="card">
            <div class="card-header">
                <h6 class="mb-0">
                    <i class="bi bi-calendar-week me-1"></i>This Week's Appointments (${appointments.length})
                    <small class="text-muted ms-2">${startDateStr} to ${endDateStr}</small>
                </h6>
            </div>
            <div class="card-body">
    `;
    
    if (appointments.length === 0) {
        html += '<div class="alert alert-info">No appointments scheduled for this week.</div>';
    } else {
        html += '<div class="table-responsive"><table class="table table-striped table-sm">';
        html += '<thead><tr><th>Date</th><th>Time</th><th>Patient</th><th>Doctor</th><th>Type</th><th>Token</th><th>Notes</th><th>Actions</th></tr></thead><tbody>';
        
        appointments.forEach(apt => {
            const aptDate = new Date(apt.date);
            const dayName = aptDate.toLocaleDateString('en-US', { weekday: 'short' });
            const dateStr = aptDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            
            html += `<tr>
                <td>${dayName}<br><small class="text-muted">${dateStr}</small></td>
                <td>${formatTimeWithAMPM(apt.time)}</td>
                <td>${apt.patientName}<br><small class="text-muted">${apt.patientId}</small></td>
                <td>${apt.doctor}<br><small class="text-muted">${apt.specialization || 'General'}</small></td>
                <td><span class="badge bg-${apt.type === 'OP' ? 'primary' : 'success'}">${apt.type}</span></td>
                <td><span class="badge bg-info">${apt.token}</span></td>
                <td>${apt.notes || '-'}</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary" onclick="viewAppointmentDetails('${apt.id}')">
                        <i class="bi bi-eye"></i>
                    </button>
                </td>
            </tr>`;
        });
        
        html += '</tbody></table></div>';
    }
    
    html += `
            </div>
        </div>
    `;
    
    appointmentsDisplay.innerHTML = html;
}

// Toggle patient status (activate/deactivate)
function togglePatientStatus(patientId) {
    const patients = getPatients();
    const patientIndex = patients.findIndex(p => p.id === patientId);
    
    if (patientIndex !== -1) {
        const patient = patients[patientIndex];
        const newStatus = patient.isActive !== false ? false : true;
        const action = newStatus ? 'activated' : 'deactivated';
        
        if (confirm(`Are you sure you want to ${action} patient ${patient.name} (${patientId})?`)) {
            patients[patientIndex].isActive = newStatus;
            savePatients(patients);
            
            alert(`Patient ${patient.name} has been ${action} successfully.`);
            
            // Refresh search results
            searchPatients();
        }
    }
}

// Utility function for time ago
function getTimeAgo(dateString) {
    const now = new Date();
    const date = new Date(dateString);
    const diffInMinutes = Math.floor((now - date) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `${diffInDays}d ago`;
    
    return date.toLocaleDateString();
}

// Format time with AM/PM
function formatTimeWithAMPM(timeString) {
    if (!timeString) return '';
    
    // Handle both HH:MM and HH:MM:SS formats
    const timeParts = timeString.split(':');
    const hours = parseInt(timeParts[0]);
    const minutes = timeParts[1];
    
    if (isNaN(hours)) return timeString;
    
    let period = 'AM';
    let displayHours = hours;
    
    if (hours === 0) {
        displayHours = 12;
    } else if (hours === 12) {
        period = 'PM';
    } else if (hours > 12) {
        displayHours = hours - 12;
        period = 'PM';
    }
    
    return `${displayHours}:${minutes} ${period}`;
}

// Date of birth validation
function validateDateOfBirth(dob) {
    if (!dob) {
        alert('Please enter a date of birth.');
        return false;
    }
    
    const birthDate = new Date(dob);
    const today = new Date();
    const age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    // Calculate actual age considering month and day
    const actualAge = monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate()) 
        ? age - 1 : age;
    
    // Check if date is in the future
    if (birthDate > today) {
        alert('Date of birth cannot be in the future.');
        return false;
    }
    
    // Check if age is too old (more than 120 years)
    if (actualAge > 120) {
        alert('Please enter a valid date of birth. Age cannot exceed 120 years.');
        return false;
    }
    
    // Check if age is too young (less than 0 years)
    if (actualAge < 0) {
        alert('Please enter a valid date of birth.');
        return false;
    }
    
    return true;
}

// Helper functions for search results actions
function viewPatientDetails(patientId) {
    const patients = getPatients();
    const patient = patients.find(p => p.id === patientId);
    if (patient) {
        addToRecentPatients(patient);
        // Display patient details with address
        alert(`Patient Details:\n\nMMR ID: ${patient.id}\nName: ${patient.name}\nDOB: ${patient.dob}\nGender: ${patient.gender}\nPhone: ${patient.phone}\nEmail: ${patient.email || 'N/A'}\nAddress: ${patient.address}\nStatus: ${patient.isActive !== false ? 'Active' : 'Inactive'}`);
    }
}

// Delete patient functionality
function deletePatient(patientId) {
    if (confirm('Are you sure you want to delete this patient? This action cannot be undone.')) {
        const patients = getPatients();
        const patientIndex = patients.findIndex(p => p.id === patientId);
        
        if (patientIndex !== -1) {
            const patient = patients[patientIndex];
            
            // Check if patient has any appointments
            const appointments = getAppointments();
            const patientAppointments = appointments.filter(apt => apt.patientId === patientId);
            
            if (patientAppointments.length > 0) {
                if (confirm(`This patient has ${patientAppointments.length} appointment(s). Do you want to delete the patient and all their appointments?`)) {
                    // Remove patient appointments
                    const updatedAppointments = appointments.filter(apt => apt.patientId !== patientId);
                    saveAppointments(updatedAppointments);
                    
                    // Remove patient
                    patients.splice(patientIndex, 1);
                    savePatients(patients);
                    
                    // Remove from recent patients
                    const recentPatients = getRecentPatients();
                    const updatedRecentPatients = recentPatients.filter(p => p.id !== patientId);
                    saveRecentPatients(updatedRecentPatients);
                    
                    alert(`Patient ${patient.name} (${patientId}) has been deleted successfully.`);
                    
                    // Refresh search results
                    searchPatients();
                }
            } else {
                // Remove patient
                patients.splice(patientIndex, 1);
                savePatients(patients);
                
                // Remove from recent patients
                const recentPatients = getRecentPatients();
                const updatedRecentPatients = recentPatients.filter(p => p.id !== patientId);
                saveRecentPatients(updatedRecentPatients);
                
                alert(`Patient ${patient.name} (${patientId}) has been deleted successfully.`);
                
                // Refresh search results
                searchPatients();
            }
        }
    }
} 
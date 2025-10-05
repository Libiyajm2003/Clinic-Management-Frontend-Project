// Check pharmacist role first - before any other code executes
const currentUser = checkUserRole("pharmacist");
if (!currentUser) {
  // If authentication fails, the page will redirect to login
  // No need to continue loading the rest of the script
  throw new Error("Authentication failed");
}

// Utility functions
function getMedicines() {
  return JSON.parse(localStorage.getItem("medicines") || "[]");
}

function saveMedicines(medicines) {
  localStorage.setItem("medicines", JSON.stringify(medicines));
}

function getConsultations() {
  return JSON.parse(localStorage.getItem("consultations") || "[]");
}

function getPatients() {
  return JSON.parse(localStorage.getItem("patients") || "[]");
}

// Initialize demo medicines if none exist
function initializeDemoMedicines() {
  if (getMedicines().length === 0) {
    const demoMedicines = [
      {
        id: "1",
        name: "Paracetamol",
        quantity: 100,
        expiryDate: "2025-12-31",
        createdAt: new Date().toISOString(),
      },
      {
        id: "2",
        name: "Amoxicillin",
        quantity: 50,
        expiryDate: "2024-11-15",
        createdAt: new Date().toISOString(),
      },
      {
        id: "3",
        name: "Ibuprofen",
        quantity: 75,
        expiryDate: "2026-01-20",
        createdAt: new Date().toISOString(),
      },
      {
        id: "4",
        name: "Cetirizine",
        quantity: 40,
        expiryDate: "2025-05-10",
        createdAt: new Date().toISOString(),
      },
      {
        id: "5",
        name: "Metformin",
        quantity: 60,
        expiryDate: "2025-08-30",
        createdAt: new Date().toISOString(),
      },
    ];
    saveMedicines(demoMedicines);
  }
}

// Initialize pharmacist dashboard
document.addEventListener("DOMContentLoaded", function () {
  console.log("Pharmacist module loaded");

  // Display pharmacist name
  const pharmacistName = document.getElementById("pharmacistName");
  if (pharmacistName && currentUser) {
    pharmacistName.textContent = currentUser.name;
  }

  // Initialize demo medicines if needed
  initializeDemoMedicines();

  // Load medicine list
  loadMedicineList();

  // Handle medicine form submission
  if (document.getElementById("medicineForm")) {
    document
      .getElementById("medicineForm")
      .addEventListener("submit", function (e) {
        e.preventDefault();
        addMedicine();
      });
  }

  // Medicine form inline validation handlers
  const medNameInput = document.getElementById("medicineName");
  const medQtyInput = document.getElementById("medicineQuantity");
  const medExpInput = document.getElementById("medicineExpiry");

  if (medNameInput) {
    medNameInput.addEventListener("blur", function () {
      const name = this.value.trim();
      if (!isValidMedicineName(name)) {
        setFieldError(
          "medicineName",
          "medicineNameError",
          "Enter a valid name (letters or letters+numbers with spaces)."
        );
      } else {
        clearFieldError("medicineName", "medicineNameError");
      }
    });
  }

  if (medQtyInput) {
    medQtyInput.addEventListener("input", function () {
      this.value = this.value.replace(/[^0-9]/g, "");
    });
    medQtyInput.addEventListener("blur", function () {
      const qty = this.value.trim();
      if (!isPositiveInteger(qty)) {
        setFieldError(
          "medicineQuantity",
          "medicineQuantityError",
          "Quantity must be digits only and > 0."
        );
      } else {
        clearFieldError("medicineQuantity", "medicineQuantityError");
      }
    });
  }

  if (medExpInput) {
    medExpInput.addEventListener("blur", function () {
      const val = this.value;
      const today = new Date().toISOString().split("T")[0];
      if (!val || val < today) {
        setFieldError(
          "medicineExpiry",
          "medicineExpiryError",
          "Expiry date cannot be in the past."
        );
      } else {
        clearFieldError("medicineExpiry", "medicineExpiryError");
      }
    });
  }

  // Handle password change form submission
  if (document.getElementById("passwordChangeForm")) {
    document
      .getElementById("passwordChangeForm")
      .addEventListener("submit", function (e) {
        e.preventDefault();
        changePassword();
      });
  }

  // Auto-fill patient name when patient ID is entered in search
  if (document.getElementById("searchPatientId")) {
    document
      .getElementById("searchPatientId")
      .addEventListener("blur", function () {
        const patientId = this.value.trim();
        if (patientId) {
          const patients = getPatients();
          const patient = patients.find((p) => p.id === patientId);
          if (patient) {
            document.getElementById("searchPatientName").value = patient.name;
          } else {
            document.getElementById("searchPatientName").value = "";
            alert("Patient not found!");
          }
        }
      });
  }

  // Auto-fill patient name when patient ID is entered in billing
  if (document.getElementById("billPatientId")) {
    document
      .getElementById("billPatientId")
      .addEventListener("blur", function () {
        const patientId = this.value.trim();
        // Validate patient ID format (MMR######## or P#########)
        if (patientId && !isValidBillingPatientId(patientId)) {
          setFieldError(
            "billPatientId",
            "billPatientIdError",
            "Patient ID must be MMR######## or P######### (e.g., MMR123456, P064128172)."
          );
          this.focus();
          return;
        } else {
          clearFieldError("billPatientId", "billPatientIdError");
        }
        if (patientId) {
          const patients = getPatients();
          const patient = patients.find((p) => p.id === patientId);
          if (patient) {
            document.getElementById("billPatientName").value = patient.name;
            clearFieldError("billPatientName", "billPatientNameError");
          } else {
            document.getElementById("billPatientName").value = "";
            setFieldError(
              "billPatientId",
              "billPatientIdError",
              "Patient not found. Enter a valid Patient ID."
            );
          }
        }
      });
  }

  // Validate patient name letters-only
  if (document.getElementById("billPatientName")) {
    document
      .getElementById("billPatientName")
      .addEventListener("blur", function () {
        const name = this.value.trim();
        if (name && !isLettersOnly(name)) {
          setFieldError(
            "billPatientName",
            "billPatientNameError",
            "Patient name must contain only letters and spaces."
          );
          this.focus();
        } else {
          clearFieldError("billPatientName", "billPatientNameError");
        }
      });
  }

  // Enforce integer quantity only
  if (document.getElementById("billQuantity")) {
    document
      .getElementById("billQuantity")
      .addEventListener("input", function () {
        // Strip non-digits
        this.value = this.value.replace(/[^0-9]/g, "");
      });
    document
      .getElementById("billQuantity")
      .addEventListener("blur", function () {
        const qty = this.value.trim();
        if (!isPositiveInteger(qty)) {
          setFieldError(
            "billQuantity",
            "billQuantityError",
            "Quantity must be a positive integer."
          );
          this.focus();
        } else {
          clearFieldError("billQuantity", "billQuantityError");
        }
      });
  }

  // Enforce numeric (integer or floating point) for unit price
  if (document.getElementById("billUnitPrice")) {
    document
      .getElementById("billUnitPrice")
      .addEventListener("input", function () {
        // Allow digits and a single dot; permit transient states like '.', '12.' while typing
        let val = this.value;
        // Remove invalid chars
        val = val.replace(/[^0-9.]/g, "");
        // Keep only the first dot
        const firstDot = val.indexOf(".");
        if (firstDot !== -1) {
          const before = val.slice(0, firstDot + 1);
          const after = val.slice(firstDot + 1).replace(/\./g, "");
          val = before + after;
        }
        this.value = val;
        // Clear inline error while typing if pattern is potentially valid
        if (/^\d*(?:\.\d*)?$/.test(val)) {
          clearFieldError("billUnitPrice", "billUnitPriceError");
        }
      });
    document
      .getElementById("billUnitPrice")
      .addEventListener("blur", function () {
        const price = this.value.trim();
        if (!isValidPrice(price)) {
          setFieldError(
            "billUnitPrice",
            "billUnitPriceError",
            "Unit price must be a positive number."
          );
          this.focus();
        } else {
          clearFieldError("billUnitPrice", "billUnitPriceError");
        }
      });
  }

  // Load medicines dropdown for billing
  loadMedicinesForBilling();

  // Load bill history
  loadBillHistory();
});

// Load and display medicine list
function loadMedicineList() {
  const medicines = getMedicines();
  const medicineListDiv = document.getElementById("medicineList");

  if (medicines.length === 0) {
    medicineListDiv.innerHTML =
      '<div class="alert alert-info">No medicines found. Add some medicines to get started.</div>';
    return;
  }

  let html =
    '<div class="table-responsive"><table class="table table-striped">';
  html +=
    "<thead><tr><th>Medicine Name</th><th>Quantity</th><th>Expiry Date</th><th>Status</th><th>Actions</th></tr></thead><tbody>";

  medicines.forEach((medicine, index) => {
    const today = new Date();
    const expiryDate = new Date(medicine.expiryDate);
    const isExpired = expiryDate < today;
    const isExpiringSoon =
      expiryDate.getTime() - today.getTime() < 30 * 24 * 60 * 60 * 1000; // 30 days

    let statusClass = "success";
    let statusText = "Available";

    if (isExpired) {
      statusClass = "danger";
      statusText = "Expired";
    } else if (isExpiringSoon) {
      statusClass = "warning";
      statusText = "Expiring Soon";
    }

    html += `<tr>
            <td>${medicine.name}</td>
            <td>${medicine.quantity}</td>
            <td>${medicine.expiryDate}</td>
            <td><span class="badge bg-${statusClass}">${statusText}</span></td>
            <td>
                <button class="btn btn-sm btn-primary me-1" onclick="editMedicine(${index})">Edit</button>
                <button class="btn btn-sm btn-danger" onclick="deleteMedicine(${index})">Delete</button>
            </td>
        </tr>`;
  });

  html += "</tbody></table></div>";
  medicineListDiv.innerHTML = html;
}

// Add new medicine
function addMedicine() {
  const medicineName = document.getElementById("medicineName").value.trim();
  const medicineQuantity = document.getElementById("medicineQuantity").value;
  const medicineExpiry = document.getElementById("medicineExpiry").value;

  // Validation
  if (!medicineName || !medicineQuantity || !medicineExpiry) {
    if (!medicineName)
      setFieldError(
        "medicineName",
        "medicineNameError",
        "Medicine name is required."
      );
    if (!medicineQuantity)
      setFieldError(
        "medicineQuantity",
        "medicineQuantityError",
        "Quantity is required."
      );
    if (!medicineExpiry)
      setFieldError(
        "medicineExpiry",
        "medicineExpiryError",
        "Expiry date is required."
      );
    return;
  }

  // Medicine name validation - minimum 5 letters
  if (!isValidMedicineName(medicineName)) {
    setFieldError(
      "medicineName",
      "medicineNameError",
      "Enter a valid name (letters or letters+numbers with spaces)."
    );
    document.getElementById("medicineName").focus();
    return;
  }

  // Expiry date validation - should be future or current date
  const today = new Date();
  const expiryDate = new Date(medicineExpiry);
  const todayString = today.toISOString().split("T")[0]; // Get YYYY-MM-DD format

  if (medicineExpiry < todayString) {
    setFieldError(
      "medicineExpiry",
      "medicineExpiryError",
      "Expiry date cannot be in the past."
    );
    document.getElementById("medicineExpiry").focus();
    return;
  }

  // Quantity validation - should be positive number
  const quantity = parseInt(medicineQuantity);
  if (isNaN(quantity) || quantity <= 0) {
    setFieldError(
      "medicineQuantity",
      "medicineQuantityError",
      "Quantity must be digits only and > 0."
    );
    document.getElementById("medicineQuantity").focus();
    return;
  }

  const medicines = getMedicines();
  const medicine = {
    id: Date.now().toString(),
    name: medicineName,
    quantity: quantity,
    expiryDate: medicineExpiry,
    createdAt: new Date().toISOString(),
  };

  medicines.push(medicine);
  saveMedicines(medicines);

  alert("Medicine added successfully!");
  document.getElementById("medicineForm").reset();
  loadMedicineList();
}

// Edit medicine
function editMedicine(index) {
  const medicines = getMedicines();
  const medicine = medicines[index];

  document.getElementById("editMedicineName").value = medicine.name;
  document.getElementById("editMedicineQuantity").value = medicine.quantity;
  document.getElementById("editMedicineExpiry").value = medicine.expiryDate;

  // Store the index for update
  document
    .getElementById("medicineModal")
    .setAttribute("data-edit-index", index);

  const modal = new bootstrap.Modal(document.getElementById("medicineModal"));
  modal.show();
}

// Update medicine
function updateMedicine() {
  const medicines = getMedicines();
  const editIndex = document
    .getElementById("medicineModal")
    .getAttribute("data-edit-index");

  if (editIndex !== null) {
    const index = parseInt(editIndex);
    const medicineName = document
      .getElementById("editMedicineName")
      .value.trim();
    const medicineQuantity = document.getElementById(
      "editMedicineQuantity"
    ).value;
    const medicineExpiry = document.getElementById("editMedicineExpiry").value;

    // Validation
    if (!medicineName || !medicineQuantity || !medicineExpiry) {
      if (!medicineName)
        setFieldError(
          "editMedicineName",
          "medicineNameError",
          "Medicine name is required."
        );
      if (!medicineQuantity)
        setFieldError(
          "editMedicineQuantity",
          "medicineQuantityError",
          "Quantity is required."
        );
      if (!medicineExpiry)
        setFieldError(
          "editMedicineExpiry",
          "medicineExpiryError",
          "Expiry date is required."
        );
      return;
    }

    // Medicine name validation - minimum 5 letters
    if (!isValidMedicineName(medicineName)) {
      setFieldError(
        "editMedicineName",
        "medicineNameError",
        "Enter a valid name (letters or letters+numbers with spaces)."
      );
      document.getElementById("editMedicineName").focus();
      return;
    }

    // Expiry date validation - should be future or current date
    const today = new Date();
    const todayString = today.toISOString().split("T")[0]; // Get YYYY-MM-DD format

    if (medicineExpiry < todayString) {
      setFieldError(
        "editMedicineExpiry",
        "medicineExpiryError",
        "Expiry date cannot be in the past."
      );
      document.getElementById("editMedicineExpiry").focus();
      return;
    }

    // Quantity validation - should be positive number
    const quantity = parseInt(medicineQuantity);
    if (isNaN(quantity) || quantity <= 0) {
      setFieldError(
        "editMedicineQuantity",
        "medicineQuantityError",
        "Quantity must be digits only and > 0."
      );
      document.getElementById("editMedicineQuantity").focus();
      return;
    }

    medicines[index].name = medicineName;
    medicines[index].quantity = quantity;
    medicines[index].expiryDate = medicineExpiry;

    saveMedicines(medicines);
    loadMedicineList();

    const modal = bootstrap.Modal.getInstance(
      document.getElementById("medicineModal")
    );
    modal.hide();

    alert("Medicine updated successfully!");
  }
}

// Delete medicine
function deleteMedicine(index) {
  if (!confirm("Are you sure you want to delete this medicine?")) return;

  const medicines = getMedicines();
  medicines.splice(index, 1);
  saveMedicines(medicines);
  loadMedicineList();

  alert("Medicine deleted successfully!");
}

// Search prescriptions
function searchPrescriptions() {
  const patientId = document.getElementById("searchPatientId").value.trim();
  const patientName = document.getElementById("searchPatientName").value.trim();
  const errorEl = document.getElementById("searchError");
  if (errorEl) {
    errorEl.classList.add("d-none");
    errorEl.textContent = "";
  }

  const consultations = getConsultations();
  const patients = getPatients();
  let results = consultations;

  // Require at least one field
  if (!patientId && !patientName) {
    if (errorEl) {
      errorEl.textContent = "Enter Patient ID and/or Patient Name to search.";
      errorEl.classList.remove("d-none");
    }
    displayPrescriptionResults([]);
    return;
  }

  // Helper to normalize and match various patient id field names and shapes
  const normalizeId = (v) =>
    v === undefined || v === null ? "" : String(v).trim().toUpperCase();

  if (patientId) {
    const pid = normalizeId(patientId);
    console.log("searchPrescriptions: searching by patientId ->", pid);
    results = results.filter((cons) => {
      // support multiple property names and nested shapes
      const candidates = [
        cons.patientId,
        cons.patientID,
        cons.patient_id,
        cons.id,
        cons.patient &&
          (cons.patient.id || cons.patient.patientId || cons.patient.patientID),
      ];
      return candidates.some((c) => {
        const val = normalizeId(c);
        return val === pid || (val && val.startsWith(pid));
      });
    });
  }
  if (patientName) {
    // Normalize names: lowercase, collapse spaces, trim and remove diacritics
    const normalizeName = (s) =>
      (s || "")
        .toString()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, " ")
        .trim();

    const nameLower = normalizeName(patientName);
    // Map patient name -> ids to catch consultations that only store patientId
    const matchedIds = patients
      .filter((p) => normalizeName(p.name).includes(nameLower))
      .map((p) => (p.id || "").toString().toUpperCase());

    results = results.filter((cons) => {
      // support various places where patient name might be stored
      const cName = normalizeName(
        cons.patientName ||
          cons.name ||
          (cons.patient && cons.patient.name) ||
          ""
      );
      const cId = (
        cons.patientId ||
        cons.patientID ||
        (cons.patient && (cons.patient.id || cons.patient.patientId)) ||
        ""
      )
        .toString()
        .toUpperCase();

      return cName.includes(nameLower) || matchedIds.includes(cId);
    });
  }

  console.log(
    "searchPrescriptions: consultations total=",
    consultations.length,
    "filtered=",
    results.length
  );

  displayPrescriptionResults(results);
}

// Clear prescription search
function clearPrescriptionSearch() {
  document.getElementById("searchPatientId").value = "";
  document.getElementById("searchPatientName").value = "";
  document.getElementById("prescriptionResults").innerHTML = "";
  const errorEl = document.getElementById("searchError");
  if (errorEl) {
    errorEl.classList.add("d-none");
    errorEl.textContent = "";
  }
}

// Display prescription search results
function displayPrescriptionResults(consultations) {
  const resultsDiv = document.getElementById("prescriptionResults");

  if (consultations.length === 0) {
    resultsDiv.innerHTML =
      '<div class="alert alert-info">No prescriptions found.</div>';
    return;
  }

  let html = "";
  consultations.forEach((consultation) => {
    html += `<div class="card mb-3">
            <div class="card-header">
                <h6 class="mb-0">Patient: ${consultation.patientName} (ID: ${
      consultation.patientId
    })</h6>
                <small class="text-muted">Consultation Date: ${
                  consultation.date
                } | Doctor: ${consultation.doctorName}</small>
            </div>
            <div class="card-body">
                <div class="row">
                    <div class="col-md-6">
                        <strong>Diagnosis:</strong><br>
                        <p>${consultation.diagnosis}</p>
                    </div>
                    <div class="col-md-6">
                        <strong>Prescription:</strong><br>
                        <p>${consultation.prescription}</p>
                    </div>
                </div>
                <div class="row mt-3">
                    <div class="col-md-6">
                        <strong>Medicines:</strong><br>
                        <p>${consultation.medicines}</p>
                    </div>
                    <div class="col-md-6">
                        <strong>Lab Tests:</strong><br>
                        <p>${consultation.labTests || "None"}</p>
                    </div>
                </div>
                ${
                  consultation.notes
                    ? `<div class="mt-3"><strong>Notes:</strong><br><p>${consultation.notes}</p></div>`
                    : ""
                }
            </div>
        </div>`;
  });

  resultsDiv.innerHTML = html;
}

// Change password functionality
function changePassword() {
  const currentPassword = document.getElementById("currentPassword").value;
  const newPassword = document.getElementById("newPassword").value;
  const confirmPassword = document.getElementById("confirmPassword").value;

  // Validation
  if (!currentPassword || !newPassword || !confirmPassword) {
    showPasswordModal("Please fill in all password fields.", "danger");
    return;
  }

  if (newPassword !== confirmPassword) {
    showPasswordModal(
      "New password and confirm password do not match.",
      "danger"
    );
    return;
  }

  if (
    newPassword.length < 8 ||
    !/[A-Za-z]/.test(newPassword) ||
    !/[0-9]/.test(newPassword) ||
    !/[^A-Za-z0-9]/.test(newPassword)
  ) {
    showPasswordModal(
      "New password must be at least 8 characters long and contain at least one letter, one number, and one symbol.",
      "danger"
    );
    return;
  }

  // Get staff data
  const staffList = JSON.parse(localStorage.getItem("staffList") || "[]");
  const userIndex = staffList.findIndex(
    (staff) => staff.email === currentUser.email
  );

  if (userIndex === -1) {
    showPasswordModal("Staff member not found.", "danger");
    return;
  }

  // Check current password
  if (currentPassword !== staffList[userIndex].password) {
    showPasswordModal("Current password is incorrect.", "danger");
    return;
  }

  // Update password
  staffList[userIndex].password = newPassword;
  staffList[userIndex].mustChangePassword = false;
  localStorage.setItem("staffList", JSON.stringify(staffList));

  // Update current user session
  const sessionUser = JSON.parse(localStorage.getItem("currentUser") || "{}");
  sessionUser.password = newPassword;
  sessionUser.mustChangePassword = false;
  localStorage.setItem("currentUser", JSON.stringify(sessionUser));

  // Show success message
  showPasswordModal("Password changed successfully!", "success");

  // Reset form
  document.getElementById("passwordChangeForm").reset();
}

// Show password change modal
function showPasswordModal(message, type) {
  const modalBody = document.getElementById("passwordChangeModalBody");
  modalBody.innerHTML = `<div class="alert alert-${type} mb-0">${message}</div>`;

  const modal = new bootstrap.Modal(
    document.getElementById("passwordChangeModal")
  );
  modal.show();
}

// ==================== BILLING FUNCTIONALITY ====================

// Global variables for billing
let currentBillItems = [];
let currentBillId = null;

// Inline error helpers
function setFieldError(inputId, errorId, message) {
  const input = document.getElementById(inputId);
  const error = document.getElementById(errorId);
  if (!input || !error) return;
  input.classList.add("is-invalid");
  error.textContent = message || "";
  error.classList.toggle("d-none", !message);
}

function clearFieldError(inputId, errorId) {
  const input = document.getElementById(inputId);
  const error = document.getElementById(errorId);
  if (!input || !error) return;
  input.classList.remove("is-invalid");
  error.textContent = "";
  error.classList.add("d-none");
}

// ---------- Validators ----------
function isValidBillingPatientId(id) {
  // Accept legacy P######### and current MMR######## formats
  return /^P\d{9}$/.test(id) || /^MMR\d+$/.test(id);
}

function isLettersOnly(name) {
  // Allow letters and spaces (at least one letter)
  return /^[A-Za-z ]+$/.test(name);
}

function isPositiveInteger(value) {
  return /^\d+$/.test(String(value)) && parseInt(value, 10) > 0;
}

function isValidPrice(value) {
  // Integer or floating point number greater than 0
  return /^(?:\d+)(?:\.\d+)?$/.test(value) && parseFloat(value) > 0;
}

// Medicine name rule: allow letters, numbers, spaces; not digits-only
function isValidMedicineName(name) {
  if (!name) return false;
  const allowed = /^[A-Za-z0-9 ]+$/;
  const digitsOnly = /^\d+$/;
  return allowed.test(name) && !digitsOnly.test(name);
}

// Get bills from localStorage
function getBills() {
  return JSON.parse(localStorage.getItem("bills") || "[]");
}

// Save bills to localStorage
function saveBills(bills) {
  localStorage.setItem("bills", JSON.stringify(bills));
}

// Load medicines dropdown for billing
function loadMedicinesForBilling() {
  const medicines = getMedicines();
  const medicineSelect = document.getElementById("billMedicine");

  if (medicineSelect) {
    medicineSelect.innerHTML = '<option value="">Select Medicine</option>';
    medicines.forEach((medicine) => {
      const option = document.createElement("option");
      option.value = medicine.name;
      option.textContent = `${medicine.name} (Qty: ${medicine.quantity})`;
      medicineSelect.appendChild(option);
    });
  }
}

// Add medicine to bill
function addMedicineToBill() {
  const patientId = document.getElementById("billPatientId").value.trim();
  const patientName = document.getElementById("billPatientName").value.trim();
  const medicineName = document.getElementById("billMedicine").value;
  const quantityRaw = document.getElementById("billQuantity").value.trim();
  const unitPriceRaw = document.getElementById("billUnitPrice").value.trim();
  const quantity = parseInt(quantityRaw, 10);
  const unitPrice = parseFloat(unitPriceRaw);

  // Validation
  if (!patientId || !patientName) {
    setFieldError(
      "billPatientId",
      "billPatientIdError",
      "Please enter a valid Patient ID first."
    );
    return;
  }

  if (!isValidBillingPatientId(patientId)) {
    setFieldError(
      "billPatientId",
      "billPatientIdError",
      "Patient ID must be MMR######## or P######### (e.g., MMR123456, P064128172)."
    );
    return;
  } else {
    clearFieldError("billPatientId", "billPatientIdError");
  }

  if (!isLettersOnly(patientName)) {
    setFieldError(
      "billPatientName",
      "billPatientNameError",
      "Patient name must contain only letters and spaces."
    );
    return;
  } else {
    clearFieldError("billPatientName", "billPatientNameError");
  }

  if (!medicineName) {
    alert("Please select a medicine.");
    return;
  }

  if (!isPositiveInteger(quantityRaw) || quantity <= 0) {
    setFieldError(
      "billQuantity",
      "billQuantityError",
      "Please enter a valid quantity (positive integer)."
    );
    return;
  }

  if (!isValidPrice(unitPriceRaw) || unitPrice <= 0) {
    setFieldError(
      "billUnitPrice",
      "billUnitPriceError",
      "Please enter a valid unit price (number)."
    );
    return;
  }

  // Check if medicine is already in bill
  const existingItem = currentBillItems.find(
    (item) => item.medicineName === medicineName
  );
  if (existingItem) {
    existingItem.quantity += quantity;
    existingItem.total = existingItem.quantity * existingItem.unitPrice;
  } else {
    const billItem = {
      medicineName: medicineName,
      quantity: quantity,
      unitPrice: unitPrice,
      total: quantity * unitPrice,
    };
    currentBillItems.push(billItem);
  }

  updateBillDisplay();

  // Clear form fields
  document.getElementById("billQuantity").value = "1";
  document.getElementById("billUnitPrice").value = "";
}

// Update bill display
function updateBillDisplay() {
  const billItemsBody = document.getElementById("billItemsBody");
  const billSubtotal = document.getElementById("billSubtotal");
  const billTax = document.getElementById("billTax");
  const billTotal = document.getElementById("billTotal");
  const generateBillBtn = document.getElementById("generateBillBtn");
  const printBillBtn = document.getElementById("printBillBtn");

  if (!billItemsBody) return;

  // Clear existing rows
  billItemsBody.innerHTML = "";

  if (currentBillItems.length === 0) {
    billItemsBody.innerHTML =
      '<tr><td colspan="4" class="text-center text-muted">No items in bill</td></tr>';
    billSubtotal.textContent = "₹0.00";
    billTax.textContent = "₹0.00";
    billTotal.textContent = "₹0.00";
    generateBillBtn.disabled = true;
    printBillBtn.disabled = true;
    return;
  }

  // Add bill items
  currentBillItems.forEach((item, index) => {
    const row = document.createElement("tr");
    row.innerHTML = `
            <td>${item.medicineName}</td>
            <td>${item.quantity}</td>
            <td>₹${item.unitPrice.toFixed(2)}</td>
            <td>₹${item.total.toFixed(2)}</td>
        `;
    billItemsBody.appendChild(row);
  });

  // Calculate totals
  const subtotal = currentBillItems.reduce((sum, item) => sum + item.total, 0);
  const tax = subtotal * 0.05; // 5% tax
  const total = subtotal + tax;

  billSubtotal.textContent = `₹${subtotal.toFixed(2)}`;
  billTax.textContent = `₹${tax.toFixed(2)}`;
  billTotal.textContent = `₹${total.toFixed(2)}`;

  generateBillBtn.disabled = false;
  printBillBtn.disabled = false;
}

// Clear bill
function clearBill() {
  if (confirm("Are you sure you want to clear the current bill?")) {
    currentBillItems = [];
    currentBillId = null;
    updateBillDisplay();
    document.getElementById("billPatientId").value = "";
    document.getElementById("billPatientName").value = "";
    document.getElementById("billMedicine").value = "";
    document.getElementById("billQuantity").value = "1";
    document.getElementById("billUnitPrice").value = "";
  }
}

// Generate bill
function generateBill() {
  const patientId = document.getElementById("billPatientId").value.trim();
  const patientName = document.getElementById("billPatientName").value.trim();

  if (!patientId || !patientName) {
    setFieldError(
      "billPatientId",
      "billPatientIdError",
      "Please enter a valid Patient ID first."
    );
    return;
  }

  if (!isValidBillingPatientId(patientId)) {
    alert("Patient ID must be MMR######## or P######### (e.g., MMR123456, P064128172).");
    return;
  }

  if (!isLettersOnly(patientName)) {
    alert("Patient name must contain only letters and spaces.");
    return;
  }

  if (currentBillItems.length === 0) {
    setFieldError(
      "billMedicine",
      "billQuantityError",
      "Please add at least one medicine to the bill."
    );
    return;
  }

  // Generate bill ID
  const billId = "BILL" + Date.now().toString().slice(-6);
  currentBillId = billId;

  // Calculate totals
  const subtotal = currentBillItems.reduce((sum, item) => sum + item.total, 0);
  const tax = subtotal * 0.05;
  const total = subtotal + tax;

  // Create bill object
  const bill = {
    id: billId,
    patientId: patientId,
    patientName: patientName,
    items: [...currentBillItems],
    subtotal: subtotal,
    tax: tax,
    total: total,
    date: new Date().toISOString(),
    pharmacistName: currentUser.name,
  };

  // Save bill
  const bills = getBills();
  bills.push(bill);
  saveBills(bills);

  // Show bill modal
  showBillModal(bill);

  // Reload bill history
  loadBillHistory();

  alert("Bill generated successfully!");
}

// Show bill modal
function showBillModal(bill) {
  const modalBody = document.getElementById("billModalBody");

  let html = `
        <div class="text-center mb-4">
            <h4>Clinic CMS</h4>
            <h5>Medicine Bill</h5>
            <p class="text-muted">Bill ID: ${bill.id}</p>
        </div>
        
        <div class="row mb-3">
            <div class="col-md-6">
                <strong>Patient ID:</strong> ${bill.patientId}<br>
                <strong>Patient Name:</strong> ${bill.patientName}
            </div>
            <div class="col-md-6 text-end">
                <strong>Date:</strong> ${new Date(
                  bill.date
                ).toLocaleDateString()}<br>
                <strong>Pharmacist:</strong> ${bill.pharmacistName}
            </div>
        </div>
        
        <div class="table-responsive">
            <table class="table table-bordered">
                <thead>
                    <tr>
                        <th>Medicine</th>
                        <th>Quantity</th>
                        <th>Unit Price</th>
                        <th>Total</th>
                    </tr>
                </thead>
                <tbody>
    `;

  bill.items.forEach((item) => {
    html += `
            <tr>
                <td>${item.medicineName}</td>
                <td>${item.quantity}</td>
                <td>₹${item.unitPrice.toFixed(2)}</td>
                <td>₹${item.total.toFixed(2)}</td>
            </tr>
        `;
  });

  html += `
                </tbody>
            </table>
        </div>
        
        <div class="row">
            <div class="col-md-8"></div>
            <div class="col-md-4">
                <div class="card">
                    <div class="card-body">
                        <div class="d-flex justify-content-between">
                            <span>Subtotal:</span>
                            <span>₹${bill.subtotal.toFixed(2)}</span>
                        </div>
                        <div class="d-flex justify-content-between">
                            <span>Tax (5%):</span>
                            <span>₹${bill.tax.toFixed(2)}</span>
                        </div>
                        <hr>
                        <div class="d-flex justify-content-between fw-bold">
                            <span>Total:</span>
                            <span>₹${bill.total.toFixed(2)}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

  modalBody.innerHTML = html;

  const modal = new bootstrap.Modal(document.getElementById("billModal"));
  modal.show();
}

// Print bill
function printBill() {
  const billContent = document.getElementById("billModalBody").innerHTML;
  const printWindow = window.open("", "_blank");
  printWindow.document.write(`
        <html>
            <head>
                <title>Bill Print</title>
                <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
                <style>
                    @media print {
                        body { margin: 0; }
                        .no-print { display: none; }
                    }
                </style>
            </head>
            <body>
                ${billContent}
                <div class="text-center mt-4 no-print">
                    <button onclick="window.print()" class="btn btn-primary">Print</button>
                    <button onclick="window.close()" class="btn btn-secondary ms-2">Close</button>
                </div>
            </body>
        </html>
    `);
  printWindow.document.close();
}

// Load bill history
function loadBillHistory() {
  const bills = getBills();
  const billHistoryDiv = document.getElementById("billHistory");

  if (!billHistoryDiv) return;

  if (bills.length === 0) {
    billHistoryDiv.innerHTML =
      '<div class="alert alert-info">No bills found.</div>';
    return;
  }

  // Sort bills by date (newest first)
  bills.sort((a, b) => new Date(b.date) - new Date(a.date));

  let html =
    '<div class="table-responsive"><table class="table table-striped">';
  html +=
    "<thead><tr><th>Bill ID</th><th>Patient</th><th>Date</th><th>Total</th><th>Action</th></tr></thead><tbody>";

  bills.slice(0, 10).forEach((bill) => {
    // Show only last 10 bills
    html += `
            <tr>
                <td>${bill.id}</td>
                <td>${bill.patientName} (${bill.patientId})</td>
                <td>${new Date(bill.date).toLocaleDateString()}</td>
                <td>₹${bill.total.toFixed(2)}</td>
                <td>
                    <button class="btn btn-sm btn-info" onclick="viewBill('${
                      bill.id
                    }')">View</button>
                </td>
            </tr>
        `;
  });

  html += "</tbody></table></div>";
  billHistoryDiv.innerHTML = html;
}

// View bill
function viewBill(billId) {
  const bills = getBills();
  const bill = bills.find((b) => b.id === billId);

  if (bill) {
    showBillModal(bill);
  }
}

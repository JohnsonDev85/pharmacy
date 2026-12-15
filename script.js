import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  collection,
  doc,
  addDoc,
  deleteDoc,
  updateDoc,
  onSnapshot,
  writeBatch,
  increment
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCwPWkOqyE10QbuEtM9oakPDfG5o_o775w",
  authDomain: "pharmacy-system-1b6a3.firebaseapp.com",
  projectId: "pharmacy-system-1b6a3",
  storageBucket: "pharmacy-system-1b6a3.firebasestorage.app",
  messagingSenderId: "456524141036",
  appId: "1:456524141036:web:221659d697c540ed0ab0c9"
};

const app = initializeApp(firebaseConfig);

// Offline support: data is saved on the device and synced when internet returns
const db = initializeFirestore(app, {
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager()
  })
});

// TEMPORARY shop id. Later it will come from the logged-in user.
const SHOP_ID = "test-shop";

const batchesRef = collection(db, "shops", SHOP_ID, "batches");
const salesRef = collection(db, "shops", SHOP_ID, "sales");

// Starter medicine list (NOT the official TMDA list)
const medicines = [
  // Pain and fever
  "Paracetamol 500mg tablets",
  "Paracetamol 120mg/5ml syrup",
  "Ibuprofen 200mg tablets",
  "Ibuprofen 400mg tablets",
  "Diclofenac 50mg tablets",
  "Diclofenac 75mg/3ml injection",
  "Diclofenac 1% gel",
  "Aspirin 75mg tablets",
  "Aspirin 300mg tablets",

  // Antibiotics
  "Amoxicillin 250mg capsules",
  "Amoxicillin 500mg capsules",
  "Amoxicillin 125mg/5ml suspension",
  "Amoxicillin/Clavulanic acid 625mg tablets",
  "Ampicillin 500mg capsules",
  "Cloxacillin 500mg capsules",
  "Phenoxymethylpenicillin 250mg tablets",
  "Azithromycin 250mg tablets",
  "Azithromycin 500mg tablets",
  "Ciprofloxacin 500mg tablets",
  "Levofloxacin 500mg tablets",
  "Erythromycin 250mg tablets",
  "Doxycycline 100mg capsules",
  "Metronidazole 200mg tablets",
  "Metronidazole 400mg tablets",
  "Cotrimoxazole 480mg tablets",
  "Cotrimoxazole 240mg/5ml suspension",
  "Cefuroxime 500mg tablets",
  "Cefixime 200mg tablets",
  "Ceftriaxone 1g injection",
  "Gentamicin 80mg injection",
  "Nitrofurantoin 100mg tablets",

  // Malaria
  "Artemether/Lumefantrine 20/120mg tablets",
  "Artesunate 60mg injection",
  "Sulfadoxine/Pyrimethamine 500/25mg tablets",
  "Quinine 300mg tablets",
  "Quinine 600mg/2ml injection",

  // Antifungal and worms
  "Fluconazole 150mg capsules",
  "Ketoconazole 200mg tablets",
  "Griseofulvin 500mg tablets",
  "Clotrimazole 1% cream",
  "Clotrimazole 500mg pessary",
  "Nystatin oral suspension",
  "Albendazole 400mg tablets",
  "Mebendazole 100mg tablets",
  "Praziquantel 600mg tablets",

  // Allergy and breathing
  "Cetirizine 10mg tablets",
  "Loratadine 10mg tablets",
  "Chlorphenamine 4mg tablets",
  "Promethazine 25mg tablets",
  "Salbutamol 4mg tablets",
  "Salbutamol 100mcg inhaler",
  "Bromhexine 8mg tablets",
  "Prednisolone 5mg tablets",
  "Dexamethasone 4mg/ml injection",

  // Stomach
  "ORS sachets",
  "Zinc 20mg dispersible tablets",
  "Omeprazole 20mg capsules",
  "Aluminium/Magnesium hydroxide antacid tablets",
  "Hyoscine butylbromide 10mg tablets",
  "Loperamide 2mg capsules",
  "Metoclopramide 10mg tablets",
  "Domperidone 10mg tablets",
  "Bisacodyl 5mg tablets",
  "Lactulose syrup",

  // Vitamins and minerals
  "Folic acid 5mg tablets",
  "Ferrous sulphate 200mg tablets",
  "Vitamin C 500mg tablets",
  "Vitamin B complex tablets",
  "Multivitamin tablets",
  "Calcium tablets",
  "Vitamin A 200,000 IU capsules",

  // Blood pressure, diabetes and others
  "Amlodipine 5mg tablets",
  "Amlodipine 10mg tablets",
  "Atenolol 50mg tablets",
  "Enalapril 5mg tablets",
  "Captopril 25mg tablets",
  "Losartan 50mg tablets",
  "Hydrochlorothiazide 25mg tablets",
  "Furosemide 40mg tablets",
  "Nifedipine 20mg tablets",
  "Atorvastatin 20mg tablets",
  "Metformin 500mg tablets",
  "Glibenclamide 5mg tablets",
  "Gliclazide 80mg tablets",
  "Carbamazepine 200mg tablets",

  // Family planning
  "Levonorgestrel 0.75mg tablets",
  "Combined oral contraceptive tablets",
  "Medroxyprogesterone 150mg/ml injection",

  // Skin, eyes and wounds
  "Hydrocortisone 1% cream",
  "Betamethasone 0.1% cream",
  "Silver sulfadiazine 1% cream",
  "Calamine lotion",
  "Benzyl benzoate lotion",
  "Gentian violet",
  "Povidone iodine solution",
  "Chloramphenicol 0.5% eye drops",
  "Tetracycline 1% eye ointment",

  // Fluids and injections
  "Sodium chloride 0.9% infusion",
  "Glucose 5% infusion",
  "Ringer's lactate infusion",
  "Lidocaine 2% injection"
];

// Stock batches. They are loaded from Firestore (see the listener below)
let batches = [];

// Warn when a batch expires within this many days
const EXPIRY_WARNING_DAYS = 90;

const medicineInput = document.getElementById("medicine");
const qtyInput = document.getElementById("qty");
const expiryInput = document.getElementById("expiry");
const buyPriceInput = document.getElementById("buyPrice");
const sellPriceInput = document.getElementById("sellPrice");
const addBtn = document.getElementById("addBtn");
const msg = document.getElementById("msg");
const stockBody = document.getElementById("stockBody");
const medicineList = document.getElementById("medicineList");

function showMessage(text, type) {
  msg.textContent = text;
  msg.className = "msg " + type;
}

function fillMedicineList() {
  medicineList.innerHTML = "";
  medicines.forEach(function (name) {
    const option = document.createElement("option");
    option.value = name;
    medicineList.appendChild(option);
  });
}

function daysUntil(dateString) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateString);
  target.setHours(0, 0, 0, 0);
  return Math.round((target - today) / 86400000);
}

function getStatus(dateString) {
  const days = daysUntil(dateString);
  if (days < 0) {
    return { text: "Expired", css: "expired" };
  }
  if (days <= EXPIRY_WARNING_DAYS) {
    const label = days === 1 ? "1 day left" : days + " days left";
    return { text: label, css: "soon" };
  }
  return { text: "Safe", css: "safe" };
}

function renderStock() {
  stockBody.innerHTML = "";

  // Batches that expire first are shown at the top
  const sorted = batches.slice().sort(function (a, b) {
    return new Date(a.expiry) - new Date(b.expiry);
  });

  if (sorted.length === 0) {
    stockBody.innerHTML = '<tr><td colspan="6">No stock yet.</td></tr>';
    return;
  }

  sorted.forEach(function (b) {
    const status = getStatus(b.expiry);
    const row = document.createElement("tr");
    row.innerHTML =
      "<td>" + b.medicine + "</td>" +
      "<td>" + b.qty + "</td>" +
      "<td>" + b.sellPrice.toLocaleString() + "</td>" +
      "<td>" + b.expiry + "</td>" +
      '<td><span class="badge ' + status.css + '">' + status.text + "</span></td>" +
      '<td><div class="action-cell">' +
      '<button class="edit-btn" data-id="' + b.id + '">Edit</button>' +
      '<button class="delete-btn" data-id="' + b.id + '">Delete</button>' +
      "</div></td>";
    stockBody.appendChild(row);
  });
}

function addStock() {
  const typedName = medicineInput.value.trim();
  const qty = parseInt(qtyInput.value, 10);
  const buyPrice = parseFloat(buyPriceInput.value);
  const sellPrice = parseFloat(sellPriceInput.value);
  const expiry = expiryInput.value;

  // Find the medicine in the list
  const found = medicines.find(function (m) {
    return m.toLowerCase() === typedName.toLowerCase();
  });

  if (!found) {
    showMessage("This medicine is not in the list. Please choose from the suggestions.", "error");
    return;
  }
  if (!qty || qty < 1) {
    showMessage("Please enter a valid quantity.", "error");
    return;
  }
  if (!expiry) {
    showMessage("Please enter the expiry date.", "error");
    return;
  }
  if (isNaN(buyPrice) || isNaN(sellPrice)) {
    showMessage("Please enter the buying and selling price.", "error");
    return;
  }
  if (daysUntil(expiry) < 0) {
    showMessage("This medicine has already expired. It cannot be added.", "error");
    return;
  }

  // Save to Firestore (we do not wait, so it also works offline)
  addDoc(batchesRef, {
    medicine: found,
    qty: qty,
    buyPrice: buyPrice,
    sellPrice: sellPrice,
    expiry: expiry,
    createdAt: new Date().toISOString()
  }).catch(function (error) {
    showMessage("Could not save: " + error.message, "error");
  });

  showMessage(found + " added to stock.", "ok");

  medicineInput.value = "";
  qtyInput.value = "";
  expiryInput.value = "";
  buyPriceInput.value = "";
  sellPriceInput.value = "";
  medicineInput.focus();
}

function deleteBatch(id) {
  const batch = batches.find(function (b) {
    return b.id === id;
  });
  if (!batch) {
    return;
  }

  const ok = confirm(
    "Delete " + batch.medicine + " (" + batch.qty + " pcs, expiry " + batch.expiry + ")?"
  );
  if (!ok) {
    return;
  }

  deleteDoc(doc(batchesRef, id)).catch(function (error) {
    showMessage("Could not delete: " + error.message, "error");
  });

  showMessage(batch.medicine + " deleted from stock.", "ok");
}

stockBody.addEventListener("click", function (e) {
  if (e.target.classList.contains("delete-btn")) {
    deleteBatch(e.target.dataset.id);
  }
});

// ---------- SELL MEDICINE ----------
const saleMedicineInput = document.getElementById("saleMedicine");
const saleQtyInput = document.getElementById("saleQty");
const saleList = document.getElementById("saleList");
const saleInfo = document.getElementById("saleInfo");
const sellBtn = document.getElementById("sellBtn");
const saleMsg = document.getElementById("saleMsg");

function showSaleMessage(text, type) {
  saleMsg.textContent = text;
  saleMsg.className = "msg " + type;
}

// Batches of one medicine that can be sold (not expired, quantity above 0)
// The batch that expires first comes first
function getSellableBatches(name) {
  return batches
    .filter(function (b) {
      return (
        b.medicine.toLowerCase() === name.toLowerCase() &&
        b.qty > 0 &&
        daysUntil(b.expiry) >= 0
      );
    })
    .sort(function (a, b) {
      return new Date(a.expiry) - new Date(b.expiry);
    });
}

// Fill the search list with medicines that are in stock and not expired
function fillSaleList() {
  saleList.innerHTML = "";
  const names = [];

  batches.forEach(function (b) {
    if (b.qty > 0 && daysUntil(b.expiry) >= 0 && names.indexOf(b.medicine) === -1) {
      names.push(b.medicine);
    }
  });

  names.forEach(function (name) {
    const option = document.createElement("option");
    option.value = name;
    saleList.appendChild(option);
  });
}

// Show the batches of the selected medicine with their expiry dates
function showSaleInfo() {
  const name = saleMedicineInput.value.trim();
  saleInfo.innerHTML = "";

  if (!name) {
    return;
  }

  const list = getSellableBatches(name);
  if (list.length === 0) {
    return;
  }

  let total = 0;
  let html = "<strong>Available batches (earliest expiry is sold first):</strong><ul>";

  list.forEach(function (b) {
    total += b.qty;
    const status = getStatus(b.expiry);
    html +=
      "<li>" + b.qty + " pcs at TSh " + b.sellPrice.toLocaleString() +
      " - expiry " + b.expiry +
      ' <span class="badge ' + status.css + '">' + status.text + "</span></li>";
  });

  html += "</ul><strong>Total available: " + total + "</strong>";
  saleInfo.innerHTML = html;
}

saleMedicineInput.addEventListener("focus", fillSaleList);
saleMedicineInput.addEventListener("input", showSaleInfo);

function sellMedicine() {
  const name = saleMedicineInput.value.trim();
  const qty = parseInt(saleQtyInput.value, 10);

  // Batches that can be sold, earliest expiry first
  const list = getSellableBatches(name);

  if (list.length === 0) {
    showSaleMessage("This medicine is not available for sale. Please choose from the suggestions.", "error");
    return;
  }
  if (!qty || qty < 1) {
    showSaleMessage("Please enter a valid quantity.", "error");
    return;
  }

  // Check if there is enough stock
  let totalAvailable = 0;
  list.forEach(function (b) {
    totalAvailable += b.qty;
  });

  if (qty > totalAvailable) {
    showSaleMessage("Not enough stock. Only " + totalAvailable + " available.", "error");
    return;
  }

  // Take from the earliest expiry batch first
  let remaining = qty;
  let amount = 0;
  const items = [];
  const wb = writeBatch(db);

  list.forEach(function (b) {
    if (remaining === 0) {
      return;
    }
    const take = Math.min(b.qty, remaining);
    remaining = remaining - take;
    amount = amount + take * b.sellPrice;

    // increment() keeps the count correct even when two devices sell offline
    wb.update(doc(batchesRef, b.id), { qty: increment(-take) });

    items.push({
      batchId: b.id,
      qty: take,
      sellPrice: b.sellPrice,
      buyPrice: b.buyPrice,
      expiry: b.expiry
    });
  });

  // Record the sale
  wb.set(doc(salesRef), {
    medicine: name,
    qty: qty,
    amount: amount,
    items: items,
    soldAt: new Date().toISOString()
  });

  // Save to Firestore (we do not wait, so it also works offline)
  wb.commit().catch(function (error) {
    showSaleMessage("Could not save sale: " + error.message, "error");
  });

  showSaleMessage(
    "Sold " + qty + " x " + name + ". Total: TSh " + amount.toLocaleString(),
    "ok"
  );

  saleMedicineInput.value = "";
  saleQtyInput.value = "";
  saleInfo.innerHTML = "";
}

sellBtn.addEventListener("click", sellMedicine);
addBtn.addEventListener("click", addStock);

// ---------- LIVE DATA FROM FIRESTORE ----------
// This runs at the start and every time the stock changes (also offline)
onSnapshot(
  batchesRef,
  function (snapshot) {
    batches = snapshot.docs.map(function (d) {
      return Object.assign({ id: d.id }, d.data());
    });
    renderStock();
    fillSaleList();
    showSaleInfo();
  },
  function (error) {
    showMessage("Could not load stock: " + error.message, "error");
  }
);

fillMedicineList();
renderStock();

// ---------- OFFLINE: register service worker ----------
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(function (error) {
    console.log("Service worker error:", error);
  });
}

// ---------- TABS (left menu) ----------
const navButtons = document.querySelectorAll(".nav-btn");
const tabPages = document.querySelectorAll(".tab-page");
const pageTitle = document.getElementById("pageTitle");

const tabTitles = {
  dashboard: "Dashboard",
  sell: "Sell Medicine",
  stock: "Stock",
  reports: "Reports",
  settings: "Settings"
};

function showTab(name) {
  // Show only the chosen page
  tabPages.forEach(function (page) {
    page.classList.toggle("active", page.id === "tab-" + name);
  });

  // Highlight the chosen menu button
  navButtons.forEach(function (btn) {
    btn.classList.toggle("active", btn.dataset.tab === name);
  });

  pageTitle.textContent = tabTitles[name];
}

navButtons.forEach(function (btn) {
  btn.addEventListener("click", function () {
    showTab(btn.dataset.tab);
  });
});

// ---------- DASHBOARD AND ALERTS ----------
const LOW_STOCK_LIMIT = 10;

const statMedicines = document.getElementById("statMedicines");
const statSales = document.getElementById("statSales");
const statExpiring = document.getElementById("statExpiring");
const statLow = document.getElementById("statLow");
const alertsBox = document.getElementById("alerts");

let dashBatches = [];
let dashSales = [];

function updateDashboard() {
  // Total quantity of each medicine (only batches that are not expired)
  const totals = {};
  const expired = [];
  const expiring = [];

  dashBatches.forEach(function (b) {
    if (b.qty <= 0) {
      return;
    }
    const days = daysUntil(b.expiry);

    if (days < 0) {
      expired.push(b);
      return;
    }
    if (days <= EXPIRY_WARNING_DAYS) {
      expiring.push({ batch: b, days: days });
    }
    totals[b.medicine] = (totals[b.medicine] || 0) + b.qty;
  });

  // Medicines that were in stock but are now low
  const low = [];
  dashBatches.forEach(function (b) {
    if (totals[b.medicine] === undefined) {
      totals[b.medicine] = 0;
    }
  });
  Object.keys(totals).forEach(function (name) {
    if (totals[name] <= LOW_STOCK_LIMIT) {
      low.push({ name: name, qty: totals[name] });
    }
  });

  // Medicines available to sell
  const inStock = Object.keys(totals).filter(function (name) {
    return totals[name] > 0;
  }).length;

  // Today's sales
  const todayText = new Date().toDateString();
  let todayTotal = 0;
  dashSales.forEach(function (s) {
    if (new Date(s.soldAt).toDateString() === todayText) {
      todayTotal += s.amount;
    }
  });

  // Fill the four cards
  statMedicines.textContent = inStock;
  statSales.textContent = todayTotal.toLocaleString();
  statExpiring.textContent = expiring.length;
  statLow.textContent = low.length;

  // Build the alerts
  expiring.sort(function (a, b) {
    return a.days - b.days;
  });

  let html = "";

  if (expired.length > 0) {
    html += '<div class="alert-section"><h3>Expired (remove from stock)</h3>';
    expired.forEach(function (b) {
      html +=
        '<div class="alert-item expired">' + b.qty + " pcs of " + b.medicine +
        " expired on " + b.expiry + "</div>";
    });
    html += "</div>";
  }

  if (expiring.length > 0) {
    html += '<div class="alert-section"><h3>Expiring soon</h3>';
    expiring.forEach(function (item) {
      const dayText = item.days === 1 ? "1 day" : item.days + " days";
      html +=
        '<div class="alert-item soon">' + item.batch.qty + " pcs of " +
        item.batch.medicine + " expire on " + item.batch.expiry +
        " (" + dayText + " left)</div>";
    });
    html += "</div>";
  }

  if (low.length > 0) {
    html += '<div class="alert-section"><h3>Low stock</h3>';
    low.forEach(function (item) {
      html +=
        '<div class="alert-item low">' + item.name + ": only " + item.qty + " left</div>";
    });
    html += "</div>";
  }

  if (html === "") {
    html = '<div class="alert-ok">All good. No alerts right now.</div>';
  }

  alertsBox.innerHTML = html;
}

// Listen to stock and sales (these also work offline)
onSnapshot(batchesRef, function (snapshot) {
  dashBatches = snapshot.docs.map(function (d) {
    return d.data();
  });
  updateDashboard();
});

onSnapshot(salesRef, function (snapshot) {
  dashSales = snapshot.docs.map(function (d) {
    return d.data();
  });
  updateDashboard();
});

updateDashboard();

// ---------- ADD NEW MEDICINE ----------
const customMedicinesRef = collection(db, "shops", SHOP_ID, "customMedicines");

const newMedicineToggle = document.getElementById("newMedicineToggle");
const newMedicineBox = document.getElementById("newMedicineBox");
const newMedicineName = document.getElementById("newMedicineName");
const saveMedicineBtn = document.getElementById("saveMedicineBtn");
const newMedicineMsg = document.getElementById("newMedicineMsg");

function showNewMedicineMessage(text, type) {
  newMedicineMsg.textContent = text;
  newMedicineMsg.className = "msg " + type;
}

// Open or close the box
newMedicineToggle.addEventListener("click", function () {
  newMedicineBox.hidden = !newMedicineBox.hidden;
  newMedicineMsg.textContent = "";
  if (!newMedicineBox.hidden) {
    newMedicineName.focus();
  }
});

// Save the new medicine
saveMedicineBtn.addEventListener("click", function () {
  // Remove extra spaces
  const name = newMedicineName.value.trim().replace(/\s+/g, " ");

  if (name.length < 3) {
    showNewMedicineMessage("Please type the medicine name.", "error");
    return;
  }

  const exists = medicines.some(function (m) {
    return m.toLowerCase() === name.toLowerCase();
  });
  if (exists) {
    showNewMedicineMessage("This medicine is already in the list.", "error");
    return;
  }

  // Save to Firestore (we do not wait, so it also works offline)
  addDoc(customMedicinesRef, {
    name: name,
    createdAt: new Date().toISOString()
  }).catch(function (error) {
    showNewMedicineMessage("Could not save: " + error.message, "error");
  });

  showNewMedicineMessage(name + " saved.", "ok");

  // Put the new name in the Add Stock box, so you can continue
  medicineInput.value = name;
  newMedicineName.value = "";
  newMedicineBox.hidden = true;
  qtyInput.focus();
});

// Add saved medicines to the main list (runs at start and when a new one is saved)
onSnapshot(customMedicinesRef, function (snapshot) {
  snapshot.docs.forEach(function (d) {
    const name = d.data().name;
    const exists = medicines.some(function (m) {
      return m.toLowerCase() === name.toLowerCase();
    });
    if (!exists) {
      medicines.push(name);
    }
  });
  fillMedicineList();
});

// ---------- EDIT STOCK ----------
const editModal = document.getElementById("editModal");
const editTitle = document.getElementById("editTitle");
const editSellPrice = document.getElementById("editSellPrice");
const editBuyPrice = document.getElementById("editBuyPrice");
const editQty = document.getElementById("editQty");
const editExpiry = document.getElementById("editExpiry");
const saveEditBtn = document.getElementById("saveEditBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const editMsg = document.getElementById("editMsg");

let editingId = null;

function openEdit(id) {
  const batch = batches.find(function (b) {
    return b.id === id;
  });
  if (!batch) {
    return;
  }

  editingId = id;
  editTitle.textContent = batch.medicine;
  editSellPrice.value = batch.sellPrice;
  editBuyPrice.value = batch.buyPrice;
  editQty.value = batch.qty;
  editExpiry.value = batch.expiry;
  editMsg.textContent = "";
  editModal.hidden = false;
}

function closeEdit() {
  editModal.hidden = true;
  editingId = null;
}

function saveEdit() {
  const sellPrice = parseFloat(editSellPrice.value);
  const buyPrice = parseFloat(editBuyPrice.value);
  const qty = parseInt(editQty.value, 10);
  const expiry = editExpiry.value;

  if (isNaN(sellPrice) || isNaN(buyPrice) || sellPrice < 0 || buyPrice < 0) {
    editMsg.textContent = "Please enter valid prices.";
    editMsg.className = "msg error";
    return;
  }
  if (isNaN(qty) || qty < 0) {
    editMsg.textContent = "Please enter a valid quantity.";
    editMsg.className = "msg error";
    return;
  }
  if (!expiry) {
    editMsg.textContent = "Please enter the expiry date.";
    editMsg.className = "msg error";
    return;
  }

  const batch = batches.find(function (b) {
    return b.id === editingId;
  });
  const name = batch ? batch.medicine : "Stock";

  // Save to Firestore (we do not wait, so it also works offline)
  updateDoc(doc(batchesRef, editingId), {
    sellPrice: sellPrice,
    buyPrice: buyPrice,
    qty: qty,
    expiry: expiry
  }).catch(function (error) {
    showMessage("Could not update: " + error.message, "error");
  });

  closeEdit();
  showMessage(name + " updated.", "ok");
}

// Click on the Edit button in the stock table
stockBody.addEventListener("click", function (e) {
  if (e.target.classList.contains("edit-btn")) {
    openEdit(e.target.dataset.id);
  }
});

saveEditBtn.addEventListener("click", saveEdit);
cancelEditBtn.addEventListener("click", closeEdit);

// Click outside the window to close it
editModal.addEventListener("click", function (e) {
  if (e.target === editModal) {
    closeEdit();
  }
});

// ---------- REPORTS ----------
const reportPeriod = document.getElementById("reportPeriod");
const repCount = document.getElementById("repCount");
const repSales = document.getElementById("repSales");
const repCost = document.getElementById("repCost");
const repProfit = document.getElementById("repProfit");
const repNote = document.getElementById("repNote");
const repBody = document.getElementById("repBody");

let reportSales = [];

// Is this sale inside the chosen period?
function inPeriod(dateString, period) {
  if (period === "all") {
    return true;
  }

  const date = new Date(dateString);
  const now = new Date();

  if (period === "today") {
    return date.toDateString() === now.toDateString();
  }

  if (period === "week") {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - 6);
    return date >= start;
  }

  if (period === "month") {
    return (
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear()
    );
  }

  return true;
}

function updateReports() {
  let count = 0;
  let total = 0;
  let cost = 0;
  let missingCost = 0;
  const byMedicine = {};

  reportSales.forEach(function (s) {
    if (!inPeriod(s.soldAt, reportPeriod.value)) {
      return;
    }

    count = count + 1;
    total = total + s.amount;

    // Start a line for this medicine if it is new
    if (!byMedicine[s.medicine]) {
      byMedicine[s.medicine] = { qty: 0, sales: 0, cost: 0 };
    }
    byMedicine[s.medicine].qty += s.qty;
    byMedicine[s.medicine].sales += s.amount;

    (s.items || []).forEach(function (item) {
      if (typeof item.buyPrice !== "number") {
        missingCost = missingCost + 1;
        return;
      }
      const itemCost = item.qty * item.buyPrice;
      cost = cost + itemCost;
      byMedicine[s.medicine].cost += itemCost;
    });
  });

  repCount.textContent = count;
  repSales.textContent = total.toLocaleString();
  repCost.textContent = cost.toLocaleString();
  repProfit.textContent = (total - cost).toLocaleString();

  if (missingCost > 0) {
    repNote.textContent =
      "Some old sales have no buying price, so profit may look higher than it is.";
    repNote.className = "msg error";
  } else {
    repNote.textContent = "";
    repNote.className = "msg";
  }

  // Medicine table: the best sellers come first
  const names = Object.keys(byMedicine).sort(function (a, b) {
    return byMedicine[b].qty - byMedicine[a].qty;
  });

  repBody.innerHTML = "";

  if (names.length === 0) {
    repBody.innerHTML = '<tr><td colspan="4">No sales in this period.</td></tr>';
    return;
  }

  names.forEach(function (name) {
    const m = byMedicine[name];
    const row = document.createElement("tr");
    row.innerHTML =
      "<td>" + name + "</td>" +
      "<td>" + m.qty + "</td>" +
      "<td>" + m.sales.toLocaleString() + "</td>" +
      "<td>" + (m.sales - m.cost).toLocaleString() + "</td>";
    repBody.appendChild(row);
  });
}

// Listen to sales (also works offline)
onSnapshot(salesRef, function (snapshot) {
  reportSales = snapshot.docs.map(function (d) {
    return d.data();
  });
  updateReports();
});

reportPeriod.addEventListener("change", updateReports);
// ---------- LOGIN / REGISTER SCREEN (design only for now) ----------
const authScreen = document.getElementById("authScreen");
const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const showRegisterBtn = document.getElementById("showRegister");
const showLoginBtn = document.getElementById("showLogin");

// Switch between the two forms
showRegisterBtn.addEventListener("click", function () {
  loginForm.hidden = true;
  registerForm.hidden = false;
});

showLoginBtn.addEventListener("click", function () {
  registerForm.hidden = true;
  loginForm.hidden = false;
});

// TEMPORARY: to preview this screen, add #auth at the end of the page address
if (location.hash === "#auth") {
  authScreen.hidden = false;
}

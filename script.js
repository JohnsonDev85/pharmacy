import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  collection,
  doc,
  addDoc,
  deleteDoc,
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

const batchesRef = collection(db, "batches");
const salesRef = collection(db, "sales");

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
      '<td><button class="delete-btn" data-id="' + b.id + '">Delete</button></td>';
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

  deleteDoc(doc(db, "batches", id)).catch(function (error) {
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
    wb.update(doc(db, "batches", b.id), { qty: increment(-take) });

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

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
  getDoc,
  onSnapshot,
  writeBatch,
    query,
  where,
  getDocs,
  setDoc,
  increment
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
    reauthenticateWithCredential,
  EmailAuthProvider,
  updatePassword,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyCwPWkOqyE10QbuEtM9oakPDfG5o_o775w",
  authDomain: "pharmacy-system-1b6a3.firebaseapp.com",
  projectId: "pharmacy-system-1b6a3",
  storageBucket: "pharmacy-system-1b6a3.firebasestorage.app",
  messagingSenderId: "456524141036",
  appId: "1:456524141036:web:221659d697c540ed0ab0c9"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// Offline support: data is saved on the device and synced when internet returns
const db = initializeFirestore(app, {
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager()
  })
});

// These are set after login, from the shop of the logged-in user
let SHOP_ID = null;
let userRole = null;
let canAddStock = false;
let currentUsername = "";
let batchesRef = null;
let salesRef = null;
let customMedicinesRef = null;

// Functions that stop the live listeners (used when someone logs out)
let stopListeners = [];
let allExpenses = [];
let allPurchases = [];
let canPurchase = false;
let purchasesOn = false;
let poDraft = [];
let mySales = [];
let closings = [];
let repayments = [];
let creditSales = [];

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

// How many medicines are in the starter list (shop medicines are added after these)
const BASE_MEDICINE_COUNT = medicines.length;

// Stock batches. They are loaded from Firestore after login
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
            (userRole === "manager"
        ? '<td><div class="action-cell">' +
          '<button class="edit-btn" data-id="' + b.id + '">Edit</button>' +
          '<button class="delete-btn" data-id="' + b.id + '">Delete</button>' +
          "</div></td>"
        : "<td></td>");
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
        addedBy: currentUsername,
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

let cart = [];

const cartBox = document.getElementById("cartBox");
const cartItems = document.getElementById("cartItems");
const cartTotal = document.getElementById("cartTotal");
const checkoutBtn = document.getElementById("checkoutBtn");

// Work out which batches to take from (earliest expiry first)
function planSale(name, qty) {
  let remaining = qty;
  let amount = 0;
  const items = [];

  getSellableBatches(name).forEach(function (b) {
    if (remaining === 0) return;
    const take = Math.min(b.qty, remaining);
    remaining -= take;
    amount += take * b.sellPrice;
    items.push({
      batchId: b.id,
      qty: take,
      sellPrice: b.sellPrice,
      buyPrice: b.buyPrice,
      expiry: b.expiry
    });
  });

  return { items: items, amount: amount, enough: remaining === 0 };
}

function addToCart() {
  const typed = saleMedicineInput.value.trim();
  const qty = parseInt(saleQtyInput.value, 10);
  const list = getSellableBatches(typed);

  if (list.length === 0) {
    showSaleMessage("This medicine is not available for sale. Please choose from the suggestions.", "error");
    return;
  }
  if (!qty || qty < 1) {
    showSaleMessage("Please enter a valid quantity.", "error");
    return;
  }

  const name = list[0].medicine;
  const line = cart.find(function (c) { return c.medicine === name; });
  const newQty = (line ? line.qty : 0) + qty;

  if (!planSale(name, newQty).enough) {
    showSaleMessage("Not enough stock for " + name + ".", "error");
    return;
  }

  if (line) {
    line.qty = newQty;
  } else {
    cart.push({ medicine: name, qty: qty });
  }

  renderCart();
  showSaleMessage(name + " added to cart.", "ok");
  saleMedicineInput.value = "";
  saleQtyInput.value = "";
  saleInfo.innerHTML = "";
  saleMedicineInput.focus();
}

function renderCart() {
  cartItems.innerHTML = "";
  cartBox.hidden = cart.length === 0;
  let total = 0;

  cart.forEach(function (c, index) {
    const amount = planSale(c.medicine, c.qty).amount;
    total += amount;

    const row = document.createElement("div");
    row.className = "cart-row";
    row.innerHTML =
      "<span>" + c.qty + " x " + c.medicine + "</span>" +
      "<span>TSh " + amount.toLocaleString() + "</span>" +
      '<button type="button" data-index="' + index + '">Remove</button>';
    cartItems.appendChild(row);
  });

  cartTotal.textContent = "Total: TSh " + total.toLocaleString();
}

cartItems.addEventListener("click", function (e) {
  if (e.target.dataset.index !== undefined) {
    cart.splice(Number(e.target.dataset.index), 1);
    renderCart();
  }
});

const customerType = document.getElementById("customerType");
const payMethod = document.getElementById("payMethod");
const payNetwork = document.getElementById("payNetwork");
const payRef = document.getElementById("payRef");
const customerName = document.getElementById("customerName");
const customerPhone = document.getElementById("customerPhone");
const dueDate = document.getElementById("dueDate");

// Show only the boxes that are needed
function updatePayFields() {
  const method = payMethod.value;
  document.getElementById("networkBox").hidden = method !== "Lipa Namba";
  document.getElementById("refLabel").textContent =
    method === "Bank" ? "Account number" : "Transaction reference";
  document.getElementById("refBox").hidden = method !== "Lipa Namba" && method !== "Bank";
  document.getElementById("customerBox").hidden = method !== "Credit" && customerType.value === "Retail";
  document.getElementById("dueBox").hidden = method !== "Credit";
}
payMethod.addEventListener("change", updatePayFields);
customerType.addEventListener("change", updatePayFields);

// Stop typed text from being read as HTML
function safe(text) {
  return String(text || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function completeSale() {
  if (cart.length === 0) return;

  const method = payMethod.value;
  const type = customerType.value;
  const needRef = method === "Lipa Namba" || method === "Bank";
  const needCustomer = method === "Credit" || type !== "Retail";

  const info = {
    payment: method,
    network: method === "Lipa Namba" ? payNetwork.value : "",
    customerType: type,
    payRef: needRef ? payRef.value.trim() : "",
    customerName: needCustomer ? customerName.value.trim() : "",
    customerPhone: needCustomer ? customerPhone.value.trim() : "",
    dueDate: method === "Credit" ? dueDate.value : ""
  };

  if (method === "Lipa Namba" && !info.network) {
    showSaleMessage("Please choose the mobile network.", "error");
    return;
  }
  if (needRef && !info.payRef) {
    showSaleMessage(method === "Bank" ? "Please enter the account number." : "Please enter the transaction reference.", "error");
    return;
  }
  if (needCustomer && !info.customerName) {
    showSaleMessage("Please enter the customer name.", "error");
    return;
  }
  if (method === "Credit" && (!info.customerPhone || !info.dueDate)) {
    showSaleMessage("Credit needs a phone number and a date to pay.", "error");
    return;
  }

  const wb = writeBatch(db);
  const soldAt = new Date().toISOString();
  const receiptNo = "R" + Date.now().toString().slice(-8);
  const lines = [];
  let total = 0;

  for (const c of cart) {
    const plan = planSale(c.medicine, c.qty);

    if (!plan.enough) {
      showSaleMessage("Not enough stock for " + c.medicine + ". Remove it and add again.", "error");
      return;
    }

    plan.items.forEach(function (item) {
      wb.update(doc(batchesRef, item.batchId), { qty: increment(-item.qty) });
    });

    wb.set(doc(salesRef), Object.assign({
      medicine: c.medicine,
      qty: c.qty,
      amount: plan.amount,
      items: plan.items,
      soldAt: soldAt,
      soldBy: currentUsername,
      receiptNo: receiptNo
    }, info));

    total += plan.amount;
    lines.push({ medicine: c.medicine, qty: c.qty, amount: plan.amount });
  }

  // We do not wait, so it also works offline
  wb.commit().catch(function (error) {
    showSaleMessage("Could not save sale: " + error.message, "error");
  });

  cart = [];
  renderCart();
  showSaleMessage("Sale complete (" + receiptNo + "). Total: TSh " + total.toLocaleString(), "ok");
  showReceipt(receiptNo, soldAt, lines, total);

  // Reset for the next customer
  payNetwork.value = "";
  customerType.value = "Retail";
  payMethod.value = "Cash";
  payRef.value = customerName.value = customerPhone.value = dueDate.value = "";
  updatePayFields();
}
// ---------- RECEIPT ----------
const receiptModal = document.getElementById("receiptModal");
const receiptArea = document.getElementById("receiptArea");

function showReceipt(receiptNo, soldAt, lines, total) {
  const shopName = document.querySelector(".brand .label").textContent;

  let rows = "";
  lines.forEach(function (l) {
    rows +=
      "<tr><td>" + l.medicine + "</td>" +
      "<td>" + l.qty + "</td>" +
      "<td>" + l.amount.toLocaleString() + "</td></tr>";
  });

  receiptArea.innerHTML =
    "<h2>" + shopName + "</h2>" +
    "<p>Receipt: " + receiptNo + "<br>" +
    "Date: " + new Date(soldAt).toLocaleString("en-GB") + "<br>" +
        "Seller: " + currentUsername + "<br>" +
    "Payment: " + safe(payMethod.value) +
    (payMethod.value === "Lipa Namba" ? " - " + safe(payNetwork.value) : "") +
    (payMethod.value === "Credit" ? " (pay by " + safe(dueDate.value) + ")" : "") +
    (customerName.value && (payMethod.value === "Credit" || customerType.value !== "Retail")
      ? "<br>Customer: " + safe(customerName.value) : "") +
    "</p>" +
    "<table><thead><tr><th>Medicine</th><th>Qty</th><th>TSh</th></tr></thead>" +
    "<tbody>" + rows + "</tbody></table>" +
    "<p><strong>Total: TSh " + total.toLocaleString() + "</strong></p>" +
    "<p>Thank you!</p>";

  receiptModal.hidden = false;
}

document.getElementById("printReceiptBtn").addEventListener("click", function () {
  window.print();
});

document.getElementById("closeReceiptBtn").addEventListener("click", function () {
  receiptModal.hidden = true;
});
sellBtn.addEventListener("click", addToCart);
checkoutBtn.addEventListener("click", completeSale);
addBtn.addEventListener("click", addStock);

fillMedicineList();
renderStock();

// ---------- OFFLINE AND UPDATES ----------
if ("serviceWorker" in navigator) {
  const hadOldVersion = !!navigator.serviceWorker.controller;

  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" })
    .then(function (reg) {
      // Look for an update when the user comes back to the app, and every 30 minutes
      const check = function () { reg.update().catch(function () {}); };
      document.addEventListener("visibilitychange", function () {
        if (!document.hidden) check();
      });
      setInterval(check, 30 * 60 * 1000);
    })
    .catch(function (error) {
      console.log("Service worker error:", error);
    });

  // A new version has taken over: offer it to the user
  navigator.serviceWorker.addEventListener("controllerchange", function () {
    if (!hadOldVersion || document.getElementById("updateBtn")) return;
    const btn = document.createElement("button");
    btn.id = "updateBtn";
    btn.type = "button";
    btn.textContent = "🔄 New update ready. Tap to update";
    btn.style.cssText = "position:fixed;top:8px;left:8px;right:8px;width:auto;margin:0;z-index:10000;background:#f97316;";
    btn.addEventListener("click", function () { location.reload(); });
    document.body.appendChild(btn);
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
  expenses: "Expenses",
  purchases: "Purchase Orders",
  closing: "Close Day",
  debts: "Debts",
  dispensed: "Dispensed Items",
  payments: "Today's Payments",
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
    if (!s.voided && new Date(s.soldAt).toDateString() === todayText) {
      todayTotal += s.amount;
    }
  });

  renderPayments();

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

updateDashboard();

// ---------- ADD NEW MEDICINE ----------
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
// ---------- SALES HISTORY ----------
const historyBody = document.getElementById("historyBody");

function renderHistory() {
  // Put medicines sold together (same receipt) in one row
  const receipts = {};

  reportSales.forEach(function (s) {
    if (!inPeriod(s.soldAt, reportPeriod.value)) return;

    const key = (s.receiptNo || "") + s.soldAt;
    if (!receipts[key]) {
      receipts[key] = {
        soldAt: s.soldAt,
        receiptNo: s.receiptNo || "-",
        soldBy: s.soldBy || "-",
        items: [],
        total: 0,
        key: key,
        voided: s.voided === true,
        reason: s.voidReason || "",
        payment: (s.payment || "-") + (s.network ? " - " + s.network : "")
      };
    }
    receipts[key].items.push(s.qty + " x " + s.medicine);
    receipts[key].total += s.amount;
  });

  // Newest sales first
  const list = Object.values(receipts).sort(function (a, b) {
    return new Date(b.soldAt) - new Date(a.soldAt);
  });

  historyBody.innerHTML = "";

  if (list.length === 0) {
    historyBody.innerHTML = '<tr><td colspan="5">No sales in this period.</td></tr>';
    return;
  }

  list.forEach(function (r) {
    const row = document.createElement("tr");
    row.innerHTML =
      "<td>" + new Date(r.soldAt).toLocaleString("en-GB") + "</td>" +
      "<td>" + r.receiptNo + "</td>" +
      "<td>" + safe(r.soldBy) + "<br><small>" + safe(r.payment) + "</small></td>" +
      "<td>" + r.items.join("<br>") + "</td>" +
      "<td>" + r.total.toLocaleString() + "<br>" +
      (r.voided
        ? "<small>DELETED: " + safe(r.reason) + "</small>"
        : '<button type="button" class="delete-btn" data-key="' + safe(r.key) + '">Delete</button>') +
      "</td>";
    if (r.voided) row.style.opacity = "0.5";
    historyBody.appendChild(row);
  });
}
function updateReports() {
  renderDispensed();
    renderHistory();
  let count = 0;
  let total = 0;
  let cost = 0;
  let missingCost = 0;
  const byMedicine = {};
    const receipts = {};

  reportSales.forEach(function (s) {
    if (s.voided || !inPeriod(s.soldAt, reportPeriod.value)) {
      return;
    }

       const key = s.receiptNo || s.soldAt;
    if (!receipts[key]) {
      receipts[key] = true;
      count = count + 1;
    }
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
  const spent = allExpenses.reduce(function (sum, x) {
    return !x.voided && inPeriod(x.spentAt, reportPeriod.value) ? sum + x.amount : sum;
  }, 0);
  repProfit.textContent = (total - cost - spent).toLocaleString();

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

reportPeriod.addEventListener("change", updateReports);

// ---------- DELETE (VOID) A SALE ----------
// The sale stays on record with a reason, and the stock is returned
historyBody.addEventListener("click", function (e) {
  const key = e.target.dataset.key;
  if (!key || userRole !== "manager") return;

  const rows = reportSales.filter(function (s) {
    return !s.voided && (s.receiptNo || "") + s.soldAt === key;
  });
  if (rows.length === 0) return;

  const reason = (prompt("Why are you deleting this sale?") || "").trim();
  if (reason.length < 3) {
    alert("A reason is required. The sale was not deleted.");
    return;
  }

  const wb = writeBatch(db);
  let missing = 0;
  rows.forEach(function (s) {
    wb.update(doc(salesRef, s.id), {
      voided: true,
      voidReason: reason,
      voidedBy: currentUsername,
      voidedAt: new Date().toISOString()
    });
    (s.items || []).forEach(function (item) {
      const exists = batches.some(function (b) { return b.id === item.batchId; });
      if (exists) {
        wb.update(doc(batchesRef, item.batchId), { qty: increment(item.qty) });
      } else {
        missing += item.qty;
      }
    });
  });

  wb.commit().catch(function (error) {
    alert("Could not delete the sale: " + error.message);
  });
  if (missing > 0) {
    alert(missing + " pcs were not returned because their stock batch no longer exists.");
  }
});

// ---------- TODAY'S PAYMENTS (dashboard) ----------
function renderPayments() {
  let card = document.getElementById("paymentsCard");
  if (!card) {
    card = document.createElement("div");
    card.id = "paymentsCard";
    card.className = "card";
    document.getElementById("tab-payments").appendChild(card);
  }

  const today = new Date().toDateString();
  const methods = {};
  dashSales.forEach(function (s) {
    if (s.voided || new Date(s.soldAt).toDateString() !== today) return;
    const name = s.network || s.payment || "Not recorded";
    if (!methods[name]) methods[name] = { total: 0, sellers: {} };
    methods[name].total += s.amount;
    const seller = s.soldBy || "-";
    methods[name].sellers[seller] = (methods[name].sellers[seller] || 0) + s.amount;
  });

  // Debt payments are listed on their own, so they do not mix with sales
  (repayments || []).forEach(function (r) {
    if (new Date(r.at).toDateString() !== today) return;
    const name = "Debts: " + (r.network || r.method) + (r.number ? " (" + r.number + ")" : "");
    if (!methods[name]) methods[name] = { total: 0, sellers: {} };
    methods[name].total += r.amount;
    methods[name].sellers[r.by] = (methods[name].sellers[r.by] || 0) + r.amount;
  });

  let html = "<h2>Today's payments</h2>";
  Object.keys(methods).sort().forEach(function (name) {
    const m = methods[name];
    html += '<div class="alert-section"><h3>' + safe(name) + ": TSh " + m.total.toLocaleString() + "</h3>";
    Object.keys(m.sellers).forEach(function (seller) {
      html += '<div class="alert-item low">' + safe(seller) + ": TSh " + m.sellers[seller].toLocaleString() + "</div>";
    });
    html += "</div>";
  });
  if (Object.keys(methods).length === 0) html += "<p>No sales today.</p>";

  // Cash to hand over = cash sales - expenses, for each seller
  const cash = {};
  dashSales.forEach(function (s) {
    if (s.voided || s.payment !== "Cash" || new Date(s.soldAt).toDateString() !== today) return;
    const who = s.soldBy || "-";
    if (!cash[who]) cash[who] = { sales: 0, spent: 0 };
    cash[who].sales += s.amount;
  });
  (allExpenses || []).forEach(function (x) {
    if (x.voided || new Date(x.spentAt).toDateString() !== today) return;
    if (!cash[x.by]) cash[x.by] = { sales: 0, spent: 0 };
    cash[x.by].spent += x.amount;
  });
  (allPurchases || []).forEach(function (p) {
    paymentsOf(p).forEach(function (x) {
      if (x.paidFrom !== "Cash" || new Date(x.paidAt).toDateString() !== today) return;
      if (!cash[x.paidBy]) cash[x.paidBy] = { sales: 0, spent: 0 };
      cash[x.paidBy].spent += x.amount;
    });
  });
  (repayments || []).forEach(function (r) {
    if (r.method !== "Cash" || new Date(r.at).toDateString() !== today) return;
    if (!cash[r.by]) cash[r.by] = { sales: 0, spent: 0 };
    cash[r.by].sales += r.amount;
  });
  html += "<h2>Cash to hand over</h2>";
  Object.keys(cash).forEach(function (who) {
    const c = cash[who];
    html += '<div class="alert-item soon">' + safe(who) + ": " + c.sales.toLocaleString() +
      " - expenses and purchases " + c.spent.toLocaleString() +
      " = <strong>TSh " + (c.sales - c.spent).toLocaleString() + "</strong></div>";
  });
  card.innerHTML = html;
}
// ---------- DOWNLOAD REPORTS (CSV) ----------
const downloadMsg = document.getElementById("downloadMsg");

// Make one value safe to put in a CSV file
function csvCell(value) {
  let text = String(value);
  // Stop Excel from reading a name as a formula
  if (typeof value === "string" && /^[=+\-@]/.test(text) && text !== "-") {
    text = "'" + text;
  }
  return '"' + text.replace(/"/g, '""') + '"';
}

function downloadCsv(fileName, rows) {
  const csv = rows
    .map(function (row) {
      return row.map(csvCell).join(",");
    })
    .join("\r\n");

  // "\ufeff" helps Excel read the text correctly
  const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = fileName + "-" + reportPeriod.value + "-" + new Date().toLocaleDateString("en-CA") + ".csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(function () {
    URL.revokeObjectURL(link.href);
  }, 1000);
}

// Sales of the chosen period, oldest first
function salesInPeriod() {
  return reportSales
    .filter(function (s) {
      return !s.voided && inPeriod(s.soldAt, reportPeriod.value);
    })
    .sort(function (a, b) {
      return new Date(a.soldAt) - new Date(b.soldAt);
    });
}

function showDownloadMessage(text, type) {
  downloadMsg.textContent = text;
  downloadMsg.className = "msg " + type;
}

document.getElementById("downloadHistoryBtn").addEventListener("click", function () {
  const list = salesInPeriod();
  if (list.length === 0) {
    showDownloadMessage("No sales in this period.", "error");
    return;
  }

  const rows = [["Date", "Time", "Receipt", "Seller", "Medicine", "Quantity", "Amount (TSh)"]];
  list.forEach(function (s) {
    const date = new Date(s.soldAt);
    rows.push([
      date.toLocaleDateString("en-GB"),
      date.toLocaleTimeString("en-GB"),
      s.receiptNo || "-",
      s.soldBy || "-",
      s.medicine,
      s.qty,
      s.amount
    ]);
  });

  downloadCsv("sales-history", rows);
  showDownloadMessage("Sales history downloaded.", "ok");
});

document.getElementById("downloadMedicineBtn").addEventListener("click", function () {
  const list = salesInPeriod();
  if (list.length === 0) {
    showDownloadMessage("No sales in this period.", "error");
    return;
  }

  const totals = {};
  list.forEach(function (s) {
    if (!totals[s.medicine]) {
      totals[s.medicine] = { qty: 0, sales: 0, cost: 0 };
    }
    totals[s.medicine].qty += s.qty;
    totals[s.medicine].sales += s.amount;
    (s.items || []).forEach(function (item) {
      totals[s.medicine].cost += item.qty * (item.buyPrice || 0);
    });
  });

  const rows = [["Medicine", "Qty sold", "Sales (TSh)", "Profit (TSh)"]];
  Object.keys(totals).forEach(function (name) {
    const m = totals[name];
    rows.push([name, m.qty, m.sales, m.sales - m.cost]);
  });

  downloadCsv("medicine-report", rows);
  showDownloadMessage("Medicine report downloaded.", "ok");
});
// ---------- ACTIVATION LOCK ----------
const lockScreen = document.createElement("div");
lockScreen.style.cssText =
  "position:fixed;inset:0;z-index:9999;background:#0f766e;color:#fff;" +
  "display:none;flex-direction:column;align-items:center;justify-content:center;" +
  "text-align:center;padding:24px;";
lockScreen.innerHTML =
  "<h2>🔒 The System is Locked!</h2>" +
  "<p>Wasiliana na Johnson ili kufunguliwa.<br>Phone: 0774633472</p>" +
  '<button type="button" id="lockLogoutBtn">Log out</button>';
document.body.appendChild(lockScreen);

document.getElementById("lockLogoutBtn").addEventListener("click", function () {
  signOut(auth);
});

// Watch the shop: lock or unlock as soon as the developer changes "active"
function watchActivation() {
  let wasLocked = false;

  stopListeners.push(
    onSnapshot(doc(db, "shops", SHOP_ID), function (snap) {
      if (!snap.exists()) return;

      if (snap.data().active === true) {
        // Reload so that all data is read again
        if (wasLocked) location.reload();
        lockScreen.style.display = "none";
      } else {
        wasLocked = true;
        lockScreen.style.display = "flex";
      }
    })
  );
}
// ---------- SHOP DATA: START AND STOP ----------
// Start reading the data of the logged-in user's shop
function startListening() {
  watchActivation();
    // Watch my own permission
  stopListeners.push(
    onSnapshot(doc(db, "users", auth.currentUser.uid), function (snap) {
      canAddStock = snap.exists() && snap.data().canAddStock === true;
      canPurchase = userRole === "manager" || (snap.exists() && snap.data().canPurchase === true);
      if (canPurchase) watchPurchases();
      applyRole();
    })
  );
  // Stock (used by Stock, Sell and Dashboard)
  stopListeners.push(
    onSnapshot(
      batchesRef,
      function (snapshot) {
        batches = snapshot.docs.map(function (d) {
          return Object.assign({ id: d.id }, d.data());
        });
        dashBatches = batches;
        renderStock();
        fillSaleList();
        showSaleInfo();
        updateDashboard();
      },
      function (error) {
        showMessage("Could not load stock: " + error.message, "error");
      }
    )
  );

   // Sales (used by Dashboard and Reports). Only the manager reads them.
  if (userRole === "manager") {
    stopListeners.push(
      onSnapshot(
        salesRef,
        function (snapshot) {
          const list = snapshot.docs.map(function (d) {
            return Object.assign({ id: d.id }, d.data());
          });
          dashSales = list;
          reportSales = list;
          updateDashboard();
          updateReports();
        },
        function (error) {
          console.log("Could not load sales:", error.message);
        }
      )
    );
  }

  // Expenses: the manager reads all, a seller reads only their own
  const expensesRef = collection(db, "shops", SHOP_ID, "expenses");
  stopListeners.push(
    onSnapshot(
      userRole === "manager" ? expensesRef : query(expensesRef, where("uid", "==", auth.currentUser.uid)),
      function (snapshot) {
        allExpenses = snapshot.docs.map(function (d) {
          return Object.assign({ id: d.id }, d.data());
        });
        renderExpenses();
        renderPayments();
        renderClosing();
        updateReports();
      },
      function (error) {
        console.log("Could not load expenses:", error.message);
      }
    )
  );

  // Closings, and the seller's own sales
  const closingsRef = collection(db, "shops", SHOP_ID, "closings");
  stopListeners.push(onSnapshot(
    userRole === "manager" ? closingsRef : query(closingsRef, where("uid", "==", auth.currentUser.uid)),
    function (snap) {
      closings = snap.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); });
      renderClosing();
    },
    function (error) { console.log("Closings:", error.message); }
  ));
  if (userRole !== "manager") {
    stopListeners.push(onSnapshot(
      query(salesRef, where("soldBy", "==", currentUsername)),
      function (snap) {
        mySales = snap.docs.map(function (d) { return d.data(); });
        renderClosing();
      },
      function (error) { console.log("My sales:", error.message); }
    ));
  }

  // Debts: every member sees credit sales and repayments
  stopListeners.push(onSnapshot(
    query(salesRef, where("payment", "==", "Credit")),
    function (snap) {
      creditSales = snap.docs.map(function (d) { return d.data(); });
      renderDebts();
    },
    function (error) { console.log("Debts:", error.message); }
  ));
  stopListeners.push(onSnapshot(
    collection(db, "shops", SHOP_ID, "repayments"),
    function (snap) {
      repayments = snap.docs.map(function (d) { return d.data(); });
      renderDebts();
      renderPayments();
      renderClosing();
    },
    function (error) { console.log("Repayments:", error.message); }
  ));

  // Medicines added by this shop
  stopListeners.push(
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
    })
  );
}

// Stop reading and clear the screen (used when someone logs out)
function stopListening() {
      canAddStock = false; lockScreen.style.display = "none";
  stopListeners.forEach(function (stop) {
    stop();
  });
  stopListeners = [];

  batches = [];
  dashBatches = [];
  dashSales = [];
  reportSales = [];
  allExpenses = [];
  renderExpenses();
  allPurchases = [];
  canPurchase = false;
  purchasesOn = false;
  poDraft = [];
  renderDraft();
  renderPurchases();
  mySales = [];
  closings = [];
  repayments = [];
  creditSales = [];
  renderDebts();
  document.getElementById("closingBox").innerHTML = "";

  // Remove medicines that belonged to the previous shop
    cart = [];
  renderCart();
  medicines.length = BASE_MEDICINE_COUNT;

  fillMedicineList();
  renderStock();
  fillSaleList();
  updateDashboard();
  updateReports();
}
// Show only what this user's role is allowed to see
function applyRole() {
  // Show the user's name under the shop name
  let who = document.getElementById("userName");
  if (!who) {
    who = document.createElement("div");
    who.id = "userName";
    who.style.cssText = "font-size:12.5px;font-weight:400;opacity:0.75;margin:4px 0 0 2px;";
    document.querySelector(".brand").appendChild(who);
  }
  who.textContent = "👤 " + currentUsername;
  // Phones hide the shop name, so the user's name also shows on the Log out button
  document.getElementById("logoutBtn").textContent = "Log out (" + currentUsername + ")";

  const isManager = userRole === "manager";

  // Menu: the seller sees only Sell and Stock
  navButtons.forEach(function (btn) {
    const tab = btn.dataset.tab;
    const allowed = isManager || tab === "sell" || tab === "stock" || tab === "expenses" || tab === "closing" || tab === "debts" || tab === "dashboard" || tab === "dispensed" || (tab === "purchases" && canPurchase);
    btn.style.display = allowed ? "" : "none";
  });

  // Stock page: only the manager can add new stock
    // Stock page: manager, or a seller with permission
  const addStockCard = document.querySelector("#tab-stock .card");
  if (addStockCard) {
    addStockCard.style.display = isManager || canAddStock ? "" : "none";
  }
}
const PROFILE_KEY = "pharmasmart-profile";

// Open the shop of this user: set the data paths, show the name, start reading
function openShop(profile) {
  stopListening();

  SHOP_ID = profile.shopId;
  userRole = profile.role;
    currentUsername = profile.username;

  batchesRef = collection(db, "shops", SHOP_ID, "batches");
  salesRef = collection(db, "shops", SHOP_ID, "sales");
  customMedicinesRef = collection(db, "shops", SHOP_ID, "customMedicines");

  // Keep a copy on this device, so the app can also open without internet
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch (e) {}

  // Show the shop name
  const brandLabel = document.querySelector(".brand .label");
  if (brandLabel) {
    brandLabel.textContent = profile.shopName;
  }
  document.title = profile.shopName + " - PharmaSmart";

    applyRole();
  showTab("dashboard");
  startListening();
    loadSellers();
}

// Close the shop (used when someone logs out)
function closeShop() {
  stopListening();

  SHOP_ID = null;
  userRole = null;
  batchesRef = null;
  salesRef = null;
  customMedicinesRef = null;

  const brandLabel = document.querySelector(".brand .label");
  if (brandLabel) {
    brandLabel.textContent = "PharmaSmart";
  }
  document.title = "PharmaSmart";
}

// Read the user's profile (shop, role) and the shop name
async function loadProfile(user, onUser) {
  try {
    const userSnap = await getDoc(doc(db, "users", user.uid));
    if (!userSnap.exists()) {
      return null;
    }

    const data = userSnap.data();
    let shopName = "PharmaSmart";

    // Open the system now; the shop name follows
    if (onUser) {
      onUser({ uid: user.uid, username: data.username, shopId: data.shopId, role: data.role, shopName: shopName });
    }

    try {
      const shopSnap = await getDoc(doc(db, "shops", data.shopId));
      if (shopSnap.exists()) {
        shopName = shopSnap.data().name;
      }
    } catch (e) {}

    return {
      uid: user.uid,
      username: data.username,
      shopId: data.shopId,
      role: data.role,
      shopName: shopName
    };
  } catch (error) {
    // Maybe there is no internet: use the copy saved on this device
    try {
      const saved = JSON.parse(localStorage.getItem(PROFILE_KEY));
      if (saved && saved.uid === user.uid) {
        return saved;
      }
    } catch (e) {}
    throw error;
  }
}
// ---------- SETTINGS: SELLERS AND PASSWORD ----------
const sellerList = document.getElementById("sellerList");
const newSellerUser = document.getElementById("newSellerUser");
const newSellerPass = document.getElementById("newSellerPass");
const addSellerBtn = document.getElementById("addSellerBtn");
const sellerMsg = document.getElementById("sellerMsg");
const oldPass = document.getElementById("oldPass");
const newPass = document.getElementById("newPass");
const changePassBtn = document.getElementById("changePassBtn");
const passMsg = document.getElementById("passMsg");

// Show the sellers of this shop (manager only)
async function loadSellers() {
  sellerList.innerHTML = "";
  if (userRole !== "manager") return;

  const shopId = SHOP_ID;
  try {
    const snap = await getDocs(query(collection(db, "users"), where("shopId", "==", shopId)));
    if (shopId !== SHOP_ID) return;

    sellerList.innerHTML = "";
    snap.docs.forEach(function (d) {
      if (d.data().role !== "seller") return;
      const li = document.createElement("li");
      li.textContent = d.data().username;
            const box = document.createElement("input");
      box.type = "checkbox";
      box.checked = d.data().canAddStock === true;
      box.addEventListener("change", function () {
        updateDoc(doc(db, "users", d.id), { canAddStock: box.checked })
          .catch(function (error) {
            box.checked = !box.checked;
            showAuthMessage(sellerMsg, "Could not save: " + error.message, "error");
          });
      });

      const label = document.createElement("label");
      label.append(box, " Can add stock");
      li.appendChild(label);

      const box2 = document.createElement("input");
      box2.type = "checkbox";
      box2.checked = d.data().canPurchase === true;
      box2.addEventListener("change", function () {
        updateDoc(doc(db, "users", d.id), { canPurchase: box2.checked })
          .catch(function (error) {
            box2.checked = !box2.checked;
            showAuthMessage(sellerMsg, "Could not save: " + error.message, "error");
          });
      });
      const label2 = document.createElement("label");
      label2.append(box2, " Can make purchase orders");
      li.appendChild(label2);
      sellerList.appendChild(li);
    });
  } catch (error) {
    showAuthMessage(sellerMsg, "Could not load sellers: " + error.message, "error");
  }
}

addSellerBtn.addEventListener("click", async function () {
  const username = newSellerUser.value.trim().toLowerCase();
  const password = newSellerPass.value;

  if (userRole !== "manager") return;
  if (!navigator.onLine) {
    showAuthMessage(sellerMsg, "Connect to the internet to add a seller.", "error");
    return;
  }
  if (!isValidUsername(username)) {
    showAuthMessage(sellerMsg, "Username: 3 to 20 letters, numbers, - or _ (no spaces).", "error");
    return;
  }
  if (password.length < 6) {
    showAuthMessage(sellerMsg, "Password must have at least 6 characters.", "error");
    return;
  }

  addSellerBtn.disabled = true;
  showAuthMessage(sellerMsg, "Adding seller...", "ok");

  // A second connection, so the manager stays logged in
  const helperAuth = getAuth(initializeApp(firebaseConfig, "helper-" + Date.now()));
  let cred = null;

  try {
    cred = await createUserWithEmailAndPassword(helperAuth, usernameToEmail(username), password);
    await setDoc(doc(db, "users", cred.user.uid), {
      username: username,
      shopId: SHOP_ID,
      role: "seller",
      createdAt: new Date().toISOString()
    });

    newSellerUser.value = "";
    newSellerPass.value = "";
    showAuthMessage(sellerMsg, "Seller " + username + " added.", "ok");
    loadSellers();
  } catch (error) {
    // Undo the account if the profile was not saved
    if (cred) await cred.user.delete().catch(function () {});
    showAuthMessage(sellerMsg, authErrorText(error), "error");
  } finally {
    await signOut(helperAuth).catch(function () {});
    addSellerBtn.disabled = false;
  }
});

changePassBtn.addEventListener("click", async function () {
  if (!oldPass.value || newPass.value.length < 6) {
    showAuthMessage(passMsg, "Enter your current password and a new one (6+ characters).", "error");
    return;
  }

  changePassBtn.disabled = true;
  try {
    const user = auth.currentUser;
    const check = EmailAuthProvider.credential(user.email, oldPass.value);
    await reauthenticateWithCredential(user, check);
    await updatePassword(user, newPass.value);

    oldPass.value = "";
    newPass.value = "";
    showAuthMessage(passMsg, "Password changed.", "ok");
  } catch (error) {
    const wrong = error.code === "auth/invalid-credential" || error.code === "auth/wrong-password";
    showAuthMessage(passMsg, wrong ? "Current password is wrong." : authErrorText(error), "error");
  } finally {
    changePassBtn.disabled = false;
  }
});
// ---------- LOGIN / REGISTER ----------
const authScreen = document.getElementById("authScreen");
const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const showRegisterBtn = document.getElementById("showRegister");
const showLoginBtn = document.getElementById("showLogin");

const loginUsername = document.getElementById("loginUsername");
const loginPassword = document.getElementById("loginPassword");
const loginBtn = document.getElementById("loginBtn");
const loginMsg = document.getElementById("loginMsg");

const regShopName = document.getElementById("regShopName");
const regManagerUser = document.getElementById("regManagerUser");
const regManagerPass = document.getElementById("regManagerPass");
const regSellerUser = document.getElementById("regSellerUser");
const regSellerPass = document.getElementById("regSellerPass");
const registerBtn = document.getElementById("registerBtn");
const registerMsg = document.getElementById("registerMsg");

// True while a shop is being registered (so the screen does not close too early)
let registering = false;

function showAuthMessage(element, text, type) {
  element.textContent = text;
  element.className = "msg " + type;
}

// Switch between the two forms
showRegisterBtn.addEventListener("click", function () {
  loginForm.hidden = true;
  registerForm.hidden = false;
});

showLoginBtn.addEventListener("click", function () {
  registerForm.hidden = true;
  loginForm.hidden = false;
});

// Firebase needs an email, so we make a hidden one from the username
function usernameToEmail(username) {
  return username.trim().toLowerCase() + "@pharmasmart.app";
}

// Username rules: 3 to 20 characters, only letters, numbers, - and _
function isValidUsername(username) {
  return /^[a-z0-9_-]{3,20}$/.test(username.trim().toLowerCase());
}

// Make an error that already has a message for the user
function userError(text) {
  const e = new Error(text);
  e.userMessage = text;
  return e;
}

// Turn Firebase errors into simple messages
function authErrorText(error) {
  const code = error.code || "";

  if (code === "auth/email-already-in-use") {
    return "This username is already taken. Please choose another one.";
  }
  if (code === "auth/weak-password") {
    return "Password is too short. Use at least 6 characters.";
  }
  if (
    code === "auth/invalid-credential" ||
    code === "auth/user-not-found" ||
    code === "auth/wrong-password"
  ) {
    return "Wrong username or password.";
  }
  if (code === "auth/network-request-failed") {
    return "No internet. Please connect and try again.";
  }
  if (code === "auth/too-many-requests") {
    return "Too many attempts. Please wait a few minutes and try again.";
  }
  return "Something went wrong: " + error.message;
}

// ----- LOGIN -----
loginBtn.addEventListener("click", function () {
  const username = loginUsername.value;
  const password = loginPassword.value;

  if (!isValidUsername(username) || !password) {
    showAuthMessage(loginMsg, "Please enter your username and password.", "error");
    return;
  }

  loginBtn.disabled = true;
  showAuthMessage(loginMsg, "Logging in...", "ok");

  signInWithEmailAndPassword(auth, usernameToEmail(username), password)
    .then(function () {
      loginPassword.value = "";
      showAuthMessage(loginMsg, "", "");
    })
    .catch(function (error) {
      showAuthMessage(loginMsg, authErrorText(error), "error");
    })
    .finally(function () {
      loginBtn.disabled = false;
    });
});

// ----- REGISTER A NEW SHOP -----
registerBtn.addEventListener("click", async function () {
  const shopName = regShopName.value.trim().replace(/\s+/g, " ");
  const managerUser = regManagerUser.value.trim().toLowerCase();
  const managerPass = regManagerPass.value;
  const sellerUser = regSellerUser.value.trim().toLowerCase();
  const sellerPass = regSellerPass.value;

  const nameRule =
    "must have 3 to 20 characters: letters, numbers, - or _ (no spaces).";

  if (shopName.length < 2) {
    showAuthMessage(registerMsg, "Please type the shop name.", "error");
    return;
  }
  if (!isValidUsername(managerUser)) {
    showAuthMessage(registerMsg, "Manager username " + nameRule, "error");
    return;
  }
  if (managerPass.length < 6) {
    showAuthMessage(registerMsg, "Manager password must have at least 6 characters.", "error");
    return;
  }
  if (!isValidUsername(sellerUser)) {
    showAuthMessage(registerMsg, "Seller username " + nameRule, "error");
    return;
  }
  if (sellerPass.length < 6) {
    showAuthMessage(registerMsg, "Seller password must have at least 6 characters.", "error");
    return;
  }
  if (managerUser === sellerUser) {
    showAuthMessage(registerMsg, "Manager and seller usernames must be different.", "error");
    return;
  }

  registerBtn.disabled = true;
  registering = true;
  showAuthMessage(registerMsg, "Registering your shop...", "ok");

  let managerCred = null;
  let newProfile = null;

  try {
    // 1) Manager account (the manager is logged in automatically)
    try {
      managerCred = await createUserWithEmailAndPassword(
        auth,
        usernameToEmail(managerUser),
        managerPass
      );
    } catch (error) {
      if (error.code === "auth/email-already-in-use") {
        throw userError(
          'The manager username "' + managerUser + '" is already taken. Please choose another one.'
        );
      }
      throw error;
    }

    // 2) Seller account, made with a second connection so the manager stays logged in
    let sellerUid = null;
    const helperApp = initializeApp(firebaseConfig, "helper-" + Date.now());
    const helperAuth = getAuth(helperApp);

    try {
      const sellerCred = await createUserWithEmailAndPassword(
        helperAuth,
        usernameToEmail(sellerUser),
        sellerPass
      );
      sellerUid = sellerCred.user.uid;
      await signOut(helperAuth);
    } catch (error) {
      // Undo the manager account, so nothing is left half done
      await managerCred.user.delete().catch(function () {});
      managerCred = null;

      if (error.code === "auth/email-already-in-use") {
        throw userError(
          'The seller username "' + sellerUser + '" is already taken. Please choose another one.'
        );
      }
      throw error;
    }

    // 3) Save the shop and both users in Firestore
    const shopRef = doc(collection(db, "shops"));
    const now = new Date().toISOString();
    const wb = writeBatch(db);

    wb.set(shopRef, {
      name: shopName,
      ownerUid: managerCred.user.uid,
      createdAt: now
    });
    wb.set(doc(db, "users", managerCred.user.uid), {
      username: managerUser,
      shopId: shopRef.id,
      role: "manager",
      createdAt: now
    });
    wb.set(doc(db, "users", sellerUid), {
      username: sellerUser,
      shopId: shopRef.id,
      role: "seller",
      createdAt: now
    });

    await wb.commit();

    newProfile = {
      uid: managerCred.user.uid,
      username: managerUser,
      shopId: shopRef.id,
      role: "manager",
      shopName: shopName
    };
  } catch (error) {
    showAuthMessage(registerMsg, error.userMessage || authErrorText(error), "error");

    // If someone is still logged in after a failure, log them out
    if (auth.currentUser) {
      await signOut(auth).catch(function () {});
    }
  } finally {
    registering = false;
    registerBtn.disabled = false;
  }

  if (newProfile) {
    regShopName.value = "";
    regManagerUser.value = "";
    regManagerPass.value = "";
    regSellerUser.value = "";
    regSellerPass.value = "";
    showAuthMessage(registerMsg, "", "");

    openShop(newProfile);
    authScreen.hidden = true;
  }
});

// ----- LOG OUT (button in Settings) -----
const logoutBtn = document.getElementById("logoutBtn");
if (logoutBtn) {
  logoutBtn.addEventListener("click", function () {
    signOut(auth);
  });
}

// ----- SHOW OR HIDE THE LOGIN SCREEN -----
// Runs when the page opens and every time someone logs in or out
onAuthStateChanged(auth, async function (user) {
  if (registering) return;

  // Nobody is logged in: clear the data and show the login screen
  if (!user) {
    closeShop();
    authScreen.hidden = false;
    return;
  }

  // 1) Open at once with the copy saved on this device
  const key = PROFILE_KEY + "-" + user.uid;
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(key));
  } catch (e) {}

  if (saved) {
    openShop(saved);
    authScreen.hidden = true;
  } else {
    showAuthMessage(loginMsg, "Opening your shop...", "ok");
  }

  // 2) Check with the server
  try {
    const profile = await loadProfile(user, saved ? null : function (early) {
      if (!auth.currentUser || auth.currentUser.uid !== user.uid) return;
      saved = early;
      openShop(early);
      authScreen.hidden = true;
    });

    // The user may have logged out while we were waiting
    if (!auth.currentUser || auth.currentUser.uid !== user.uid) return;

    if (!profile) {
      try { localStorage.removeItem(key); } catch (e) {}
      showAuthMessage(loginMsg, "This account is not linked to a shop.", "error");
      await signOut(auth);
      return;
    }

    // Keep the saved shop name if the server did not return it
    if (saved && profile.shopName === "PharmaSmart") {
      profile.shopName = saved.shopName;
    }

    try {
      localStorage.setItem(key, JSON.stringify(profile));
    } catch (e) {}

    // Open again only if something changed
    const changed =
      !saved ||
      saved.shopId !== profile.shopId ||
      saved.role !== profile.role;

    // Only the name changed: no need to reload everything
    if (!changed && saved.shopName !== profile.shopName) {
      document.querySelector(".brand .label").textContent = profile.shopName;
      document.title = profile.shopName + " - PharmaSmart";
    }

    if (changed) {
      openShop(profile);
      authScreen.hidden = true;
    }
    showAuthMessage(loginMsg, "", "");
  } catch (error) {
    if (!saved) {
      showAuthMessage(loginMsg, "Could not open your shop: " + error.message, "error");
      await signOut(auth);
    }
  }
});

// ---------- EXPENSES ----------
function renderExpenses() {
  const box = document.getElementById("expList");
  const today = new Date().toDateString();
  const list = allExpenses.filter(function (x) {
    return new Date(x.spentAt).toDateString() === today;
  });
  box.innerHTML = list.length === 0 ? "<p>No expenses today.</p>" : "";
  list.forEach(function (x) {
    const row = document.createElement("div");
    row.className = "alert-item low";
    row.textContent = x.by + " | " + x.type + " | TSh " + x.amount.toLocaleString() + " | " + x.note +
      (x.voided ? " | DELETED: " + x.voidReason : "");
    if (userRole === "manager" && !x.voided) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "delete-btn";
      btn.textContent = "Delete";
      btn.style.marginLeft = "8px";
      btn.addEventListener("click", function () {
        const reason = (prompt("Why are you deleting this expense?") || "").trim();
        if (reason.length < 3) return;
        updateDoc(doc(db, "shops", SHOP_ID, "expenses", x.id), { voided: true, voidReason: reason })
          .catch(function (error) { alert("Could not delete: " + error.message); });
      });
      row.appendChild(btn);
    }
    box.appendChild(row);
  });
}

document.getElementById("addExpenseBtn").addEventListener("click", function () {
  const type = document.getElementById("expType").value.trim();
  const amount = parseFloat(document.getElementById("expAmount").value);
  const note = document.getElementById("expNote").value.trim();
  const out = document.getElementById("expMsg");

  if (!type || !(amount > 0) || !note) {
    showAuthMessage(out, "Please fill in type, amount and description.", "error");
    return;
  }

  addDoc(collection(db, "shops", SHOP_ID, "expenses"), {
    type: type,
    amount: amount,
    note: note,
    by: currentUsername,
    uid: auth.currentUser.uid,
    spentAt: new Date().toISOString()
  }).catch(function (error) {
    showAuthMessage(out, "Could not save: " + error.message, "error");
  });

  showAuthMessage(out, "Expense saved.", "ok");
  document.getElementById("expType").value = "";
  document.getElementById("expAmount").value = "";
  document.getElementById("expNote").value = "";
});

// ---------- PURCHASE ORDERS ----------
function shopCol(name) {
  return collection(db, "shops", SHOP_ID, name);
}

function watchPurchases() {
  if (purchasesOn) return;
  purchasesOn = true;
  const failed = function (error) {
    purchasesOn = false;
    console.log("Purchases:", error.message);
  };
  stopListeners.push(onSnapshot(shopCol("purchases"), function (snap) {
    allPurchases = snap.docs.map(function (d) {
      return Object.assign({ id: d.id }, d.data());
    });
    renderPurchases();
    renderPayments();
    renderClosing();
  }, failed));
  stopListeners.push(onSnapshot(shopCol("vendors"), function (snap) {
    document.getElementById("vendorList").innerHTML = snap.docs.map(function (d) {
      return '<option value="' + safe(d.data().name).replace(/"/g, "&quot;") + '">';
    }).join("");
  }, failed));
}

function poMessage(text, type) {
  showAuthMessage(document.getElementById("poMsg"), text, type);
}

function renderDraft() {
  let total = 0;
  let html = poDraft.map(function (l) {
    let text = l.qty + " x " + safe(l.medicine);
    if (l.expiry) {
      total += l.qty * l.buyPrice;
      text += " @ " + l.buyPrice.toLocaleString() + " (exp " + l.expiry + ")";
    }
    return '<div class="alert-item low">' + text + "</div>";
  }).join("");
  if (total) html += "<p><strong>Grand total: TSh " + total.toLocaleString() + "</strong></p>";
  document.getElementById("poLines").innerHTML = html;
}

function field(id) {
  return document.getElementById(id).value.trim();
}

document.getElementById("poInstant").addEventListener("change", function (e) {
  document.getElementById("poExtra").hidden = !e.target.checked;
  poDraft = [];
  renderDraft();
});

document.getElementById("poAddBtn").addEventListener("click", function () {
  const typed = field("poMedicine").toLowerCase();
  const qty = parseInt(field("poQty"), 10);
  const found = medicines.find(function (m) { return m.toLowerCase() === typed; });
  if (!found || !(qty > 0)) {
    poMessage("Choose a medicine from the list and enter a quantity.", "error");
    return;
  }
  const line = { medicine: found, qty: qty };
  if (document.getElementById("poInstant").checked) {
    line.expiry = field("poExpiry");
    line.buyPrice = parseFloat(field("poBuy"));
    line.sellPrice = parseFloat(field("poSell"));
    if (!line.expiry || daysUntil(line.expiry) < 0 || !(line.buyPrice >= 0) || !(line.sellPrice >= 0)) {
      poMessage("Check the expiry date (not expired) and both prices.", "error");
      return;
    }
  }
  poDraft.push(line);
  renderDraft();
  ["poMedicine", "poQty", "poExpiry", "poBuy", "poSell"].forEach(function (id) {
    document.getElementById(id).value = "";
  });
});

document.getElementById("poSaveBtn").addEventListener("click", function () {
  const vendor = field("poVendor");
  const date = field("poDate");
  const billNo = field("poBill");
  if (!vendor || !date || !billNo || poDraft.length === 0) {
    poMessage("Fill in vendor, date, bill number and at least one medicine.", "error");
    return;
  }
  const instant = document.getElementById("poInstant").checked;
  const wb = writeBatch(db);
  const order = {
    vendor: vendor, date: date, billNo: billNo, lines: poDraft,
    status: instant ? "received" : "ordered", by: currentUsername, uid: auth.currentUser.uid
  };
  if (instant) {
    order.total = 0;
    poDraft.forEach(function (l) {
      order.total += l.qty * l.buyPrice;
      wb.set(doc(batchesRef), Object.assign({
        addedBy: currentUsername, createdAt: new Date().toISOString()
      }, l));
    });
  }
  wb.set(doc(shopCol("vendors"), vendor.toLowerCase().replace(/\//g, "-")), { name: vendor });
  wb.set(doc(shopCol("purchases")), order);
  wb.commit().catch(function (error) { poMessage("Could not save: " + error.message, "error"); });
  poDraft = [];
  renderDraft();
  ["poVendor", "poDate", "poBill"].forEach(function (id) { document.getElementById(id).value = ""; });
  poMessage(instant ? "Purchase saved and stock added." : "Purchase order saved.", "ok");
});

// Every payment made on a purchase (also the ones made before installments)
function paymentsOf(p) {
  if (p.installments) {
    return p.installments.filter(function (i) { return i.paidAt; });
  }
  return p.status === "paid"
    ? [{ amount: p.total, paidAt: p.paidAt, paidBy: p.paidBy, paidFrom: p.paidFrom }]
    : [];
}

function renderPurchases() {
  const box = document.getElementById("poList");
  const list = allPurchases.slice().sort(function (a, b) { return b.date.localeCompare(a.date); });
  box.innerHTML = list.length === 0 ? "<p>No purchase orders yet.</p>" : "";

  list.forEach(function (p) {
    const div = document.createElement("div");
    div.className = "alert-section";
    let html = "<h3>" + safe(p.vendor) + " | Bill " + safe(p.billNo) + " | " + safe(p.date) +
      " | " + p.status.toUpperCase() + "</h3>";

    p.lines.forEach(function (l, i) {
      if (p.status !== "ordered") {
        html += "<p>" + l.qty + " x " + safe(l.medicine) + " @ " + l.buyPrice.toLocaleString() + "</p>";
        return;
      }
      const old = batches.find(function (b) { return b.medicine === l.medicine; });
      html += "<p><strong>" + safe(l.medicine) + "</strong> (ordered " + l.qty + ")</p>" +
        '<label>Quantity received</label><input type="number" id="q-' + p.id + i + '" value="' + l.qty + '">' +
        '<label>Expiry date</label><input type="date" id="e-' + p.id + i + '">' +
        '<label>Buying price (each)</label><input type="number" id="b-' + p.id + i + '">' +
        '<label>Selling price (each)</label><input type="number" id="s-' + p.id + i + '" value="' + (old ? old.sellPrice : "") + '">';
    });

    const plan = p.installments || [];
    if (p.status === "ordered") {
      html += '<button type="button" class="po-receive">Receive batch</button>';
    } else {
      const paid = paymentsOf(p).reduce(function (n, x) { return n + x.amount; }, 0);
      html += "<p><strong>Bill: " + money(p.total) + " | Paid: " + money(paid) +
        " | Due: " + money(p.total - paid) + "</strong></p>";

      if (p.status === "received" && !p.installments) {
        html += '<label>Bill date</label><input type="date" class="bill-date">' +
          '<label>Bill number</label><input type="text" class="bill-no">' +
          "<p>Installments (the total must equal the bill)</p><div class=\"rows\"></div>" +
          '<button type="button" class="po-row">+ Add installment</button>' +
          '<button type="button" class="po-bill">Save bill</button>';
      }
      plan.forEach(function (x, i) {
        let state = "Paid from " + safe(x.paidFrom) + " by " + safe(x.paidBy);
        if (!x.paidAt) {
          const days = daysUntil(x.due);
          state = days < 0 ? '<span class="badge expired">OVERDUE</span>'
            : days <= 3 ? '<span class="badge soon">Due in ' + days + " days</span>" : "Not paid";
          state += ' <select><option value="Cash">Cash from sales</option><option>Mobile money</option>' +
            '<option>Bank</option></select> <button type="button" class="delete-btn po-pay" data-i="' + i + '">Pay</button>';
        }
        html += '<div class="inst">' + safe(x.due) + " | " + money(x.amount) + " | " + state + "</div>";
      });
    }
    div.innerHTML = html;

    const save = function (changes) {
      updateDoc(doc(shopCol("purchases"), p.id), changes)
        .catch(function (error) { poMessage("Could not save: " + error.message, "error"); });
    };

    const receive = div.querySelector(".po-receive");
    if (receive) receive.addEventListener("click", function () { receivePurchase(p, div); });

    const rows = div.querySelector(".rows");
    if (rows) {
      const addRow = function (amount) {
        const row = document.createElement("div");
        row.className = "row";
        row.innerHTML = '<div><label>Due date</label><input type="date"></div>' +
          '<div><label>Amount</label><input type="number" min="1"></div>';
        row.querySelector('[type="number"]').value = amount;
        rows.appendChild(row);
      };
      addRow(p.total);
      div.querySelector(".bill-date").value = p.date;
      div.querySelector(".bill-no").value = p.billNo;
      div.querySelector(".po-row").addEventListener("click", function () { addRow(""); });
      div.querySelector(".po-bill").addEventListener("click", function () {
        const billDate = div.querySelector(".bill-date").value;
        const billNo = div.querySelector(".bill-no").value.trim();
        const items = Array.from(rows.children).map(function (row) {
          const inputs = row.querySelectorAll("input");
          return { due: inputs[0].value, amount: parseFloat(inputs[1].value) };
        });
        const sum = items.reduce(function (n, x) { return n + x.amount; }, 0);
        const complete = items.every(function (x) { return x.due && x.amount > 0; });
        if (!billDate || !billNo || !complete || Math.abs(sum - p.total) > 0.5) {
          alert("Fill in the bill date, number and every installment. The total must be " + money(p.total));
          return;
        }
        save({ billDate: billDate, billNo: billNo, installments: items });
      });
    }

    div.querySelectorAll(".po-pay").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const i = Number(btn.dataset.i);
        const from = btn.parentNode.querySelector("select").value;
        if (!confirm("Pay " + money(plan[i].amount) + " from " + from + "?")) return;
        const next = plan.map(function (x) { return Object.assign({}, x); });
        Object.assign(next[i], { paidFrom: from, paidBy: currentUsername, paidAt: new Date().toISOString() });
        const done = next.every(function (x) { return x.paidAt; });
        save({ installments: next, status: done ? "paid" : "received" });
      });
    });
    box.appendChild(div);
  });
}

function receivePurchase(p, div) {
  const wb = writeBatch(db);
  const lines = [];
  let total = 0;

  for (let i = 0; i < p.lines.length; i++) {
    const value = function (key) { return div.querySelector('[id="' + key + "-" + p.id + i + '"]').value; };
    const qty = parseInt(value("q"), 10);
    const expiry = value("e");
    const buyPrice = parseFloat(value("b"));
    const sellPrice = parseFloat(value("s"));
    const medicine = p.lines[i].medicine;

    if (qty === 0) continue; // this medicine did not arrive
    if (!(qty > 0) || !expiry || daysUntil(expiry) < 0 || !(buyPrice >= 0) || !(sellPrice >= 0)) {
      alert("Check quantity, expiry (not expired) and prices for " + medicine);
      return;
    }
    wb.set(doc(batchesRef), {
      medicine: medicine, qty: qty, buyPrice: buyPrice, sellPrice: sellPrice,
      expiry: expiry, addedBy: currentUsername, createdAt: new Date().toISOString()
    });
    lines.push({ medicine: medicine, qty: qty, buyPrice: buyPrice });
    total += qty * buyPrice;
  }

  if (lines.length === 0) {
    alert("Nothing to receive.");
    return;
  }
  wb.update(doc(shopCol("purchases"), p.id), {
    status: "received", lines: lines, total: total,
    receivedBy: currentUsername, receivedAt: new Date().toISOString()
  });
  wb.commit().catch(function (error) { poMessage("Could not receive: " + error.message, "error"); });
}

// ---------- DAILY CLOSING ----------
// Everything the seller did since their last closing
function mySummary() {
  const last = closings.reduce(function (t, c) { return c.at > t ? c.at : t; }, "");
  const sum = { from: last, methods: {}, items: {}, cash: 0, expenses: 0, purchases: 0, count: 0 };

  mySales.forEach(function (s) {
    if (s.voided || s.soldAt <= last) return;
    const name = s.network || s.payment || "Cash";
    sum.methods[name] = (sum.methods[name] || 0) + s.amount;
    sum.items[s.medicine] = (sum.items[s.medicine] || 0) + s.qty;
    if (name === "Cash") sum.cash += s.amount;
    sum.count++;
  });
  allExpenses.forEach(function (x) {
    if (x.voided || x.spentAt <= last || x.by !== currentUsername) return;
    sum.expenses += x.amount;
    sum.count++;
  });
  allPurchases.forEach(function (p) {
    paymentsOf(p).forEach(function (x) {
      if (x.paidFrom !== "Cash" || x.paidAt <= last || x.paidBy !== currentUsername) return;
      sum.purchases += x.amount;
      sum.count++;
    });
  });
  sum.debtCash = 0;
  sum.debtOther = 0;
  repayments.forEach(function (r) {
    if (r.at <= last || r.by !== currentUsername) return;
    if (r.method === "Cash") sum.debtCash += r.amount;
    else sum.debtOther += r.amount;
    sum.count++;
  });
  sum.expected = sum.cash + sum.debtCash - sum.expenses - sum.purchases;
  return sum;
}

function money(n) {
  return "TSh " + (n || 0).toLocaleString();
}

function summaryHtml(c) {
  let html = "<h3>Sales by payment method</h3>";
  Object.keys(c.methods).forEach(function (name) {
    html += "<p>" + safe(name) + ": " + money(c.methods[name]) + "</p>";
  });
  html += "<h3>Dispensed items</h3>";
  Object.keys(c.items).forEach(function (name) {
    html += "<p>" + c.items[name] + " x " + safe(name) + "</p>";
  });
  return html + "<p>Cash sales: " + money(c.cash) + "<br>Debts paid in cash: " + money(c.debtCash) +
    "<br>Debts paid by mobile/bank: " + money(c.debtOther) + "<br>Expenses: " + money(c.expenses) +
    "<br>Purchases paid in cash: " + money(c.purchases) +
    "<br><strong>Cash to hand over: " + money(c.expected) + "</strong></p>";
}

function renderClosing() {
  renderMyDashboard();
  renderDispensed();
  const box = document.getElementById("closingBox");
  box.innerHTML = "";
  const addCard = function (html) {
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = html;
    box.appendChild(card);
    return card;
  };

  if (userRole === "seller") {
    const sum = mySummary();
    const card = addCard("<h2>My account</h2>" + summaryHtml(sum) +
      (sum.count ? '<button type="button">Hand over</button>' : "<p>Nothing to hand over.</p>"));
    const btn = card.querySelector("button");
    if (btn) btn.addEventListener("click", function () {
      if (!confirm("Hand over " + money(sum.expected) + " to the manager?")) return;
      addDoc(collection(db, "shops", SHOP_ID, "closings"), Object.assign({}, sum, {
        by: currentUsername, uid: auth.currentUser.uid,
        at: new Date().toISOString(), status: "pending"
      })).catch(function (error) { alert("Could not hand over: " + error.message); });
    });
  }

  closings.slice().sort(function (a, b) { return b.at.localeCompare(a.at); }).slice(0, 30).forEach(function (c) {
    let html = "<h2>" + safe(c.by) + " | " + new Date(c.at).toLocaleString("en-GB") + "</h2>";
    if (c.status === "confirmed") {
      html += "<p>Expected: " + money(c.expected) + "<br>Received: " + money(c.received) +
        "<br><strong>Difference: " + money(c.difference) + "</strong> " + safe(c.note) + "</p>";
    } else if (userRole === "manager") {
      html += summaryHtml(c) + '<label>Cash received</label><input type="number" min="0">' +
        '<label>Reason (if there is a difference)</label><input type="text">' +
        '<button type="button">Confirm</button>';
    } else {
      html += "<p>" + money(c.expected) + " - waiting for the manager.</p>";
    }
    const card = addCard(html);
    const btn = card.querySelector("button");
    if (btn) btn.addEventListener("click", function () {
      const inputs = card.querySelectorAll("input");
      const received = parseFloat(inputs[0].value);
      const note = inputs[1].value.trim();
      if (!(received >= 0)) { alert("Enter the cash received."); return; }
      const difference = received - c.expected;
      if (difference !== 0 && !note) { alert("Write the reason for the difference."); return; }
      updateDoc(doc(db, "shops", SHOP_ID, "closings", c.id), {
        status: "confirmed", received: received, difference: difference, note: note,
        confirmedBy: currentUsername
      }).catch(function (error) { alert("Could not confirm: " + error.message); });
    });
  });
}

// ---------- SELLER DASHBOARD ----------
// Money since the last hand over, so it reads zero after closing
function renderMyDashboard() {
  const isSeller = userRole === "seller";
  document.querySelector("#tab-dashboard .stats").style.display = isSeller ? "none" : "";
  document.getElementById("alertsCard").style.display = isSeller ? "none" : "";
  const box = document.getElementById("myDash");
  if (!isSeller) {
    box.innerHTML = "";
    return;
  }

  const sum = mySummary();
  let total = 0;
  Object.keys(sum.methods).forEach(function (name) { total += sum.methods[name]; });
  const credit = sum.methods.Credit || 0;
  const tile = function (css, label, value) {
    return '<div class="stat ' + css + '"><div class="stat-label">' + label +
      '</div><div class="stat-value">' + value.toLocaleString() + "</div></div>";
  };
  box.innerHTML = '<div class="stats">' +
    tile("stat-green", "My sales (TSh)", total) +
    tile("stat-blue", "Cash to hand over", sum.expected) +
    tile("stat-blue", "Mobile and bank", total - sum.cash - credit) +
    tile("stat-green", "Debts collected", sum.debtCash + sum.debtOther) +
    tile("stat-orange", "Credit", credit) +
    tile("stat-red", "Expenses", sum.expenses) + "</div>";
}

// ---------- DISPENSED ITEMS ----------
function renderDispensed() {
  const body = document.getElementById("dispBody");
  const from = document.getElementById("dispFrom");
  const to = document.getElementById("dispTo");
  const today = new Date().toLocaleDateString("en-CA");
  if (!from.value) from.value = today;
  if (!to.value) to.value = today;
  const search = document.getElementById("dispSearch").value.trim().toLowerCase();

  const list = (userRole === "manager" ? reportSales : mySales).filter(function (s) {
    const day = new Date(s.soldAt).toLocaleDateString("en-CA");
    return !s.voided && day >= from.value && day <= to.value &&
      s.medicine.toLowerCase().indexOf(search) !== -1;
  }).sort(function (a, b) { return b.soldAt.localeCompare(a.soldAt); });

  body.innerHTML = list.length === 0 ? '<tr><td colspan="7">Nothing dispensed.</td></tr>' : "";

  list.forEach(function (s) {
    const left = batches.reduce(function (n, b) {
      return b.medicine === s.medicine ? n + b.qty : n;
    }, 0);
    (s.items || []).forEach(function (item) {
      const row = document.createElement("tr");
      row.innerHTML = "<td>" + new Date(s.soldAt).toLocaleString("en-GB") + "</td>" +
        "<td>" + safe(s.medicine) + "</td><td>" + safe(item.expiry) + "</td>" +
        "<td>" + item.qty + "</td><td>" + left + "</td>" +
        "<td>" + (item.qty * item.sellPrice).toLocaleString() + "</td>" +
        "<td>" + safe(s.soldBy) + "</td>";
      body.appendChild(row);
    });
  });
}

["dispSearch", "dispFrom", "dispTo"].forEach(function (id) {
  document.getElementById(id).addEventListener("input", renderDispensed);
});

// ---------- GENERAL REPORT (PDF) ----------
function reportTable(head, rows, totalRow) {
  const line = function (cells, tag, css) {
    return "<tr" + (css ? ' class="' + css + '"' : "") + ">" + cells.map(function (c) {
      return "<" + tag + ">" + safe(typeof c === "number" ? c.toLocaleString() : c) + "</" + tag + ">";
    }).join("") + "</tr>";
  };
  return "<table><thead>" + line(head, "th") + "</thead><tbody>" +
    (rows.length ? rows.map(function (r) { return line(r, "td"); }).join("") : line(["No records"], "td")) +
    (totalRow ? line(totalRow, "td", "total") : "") + "</tbody></table>";
}

function printGeneralReport() {
  const period = reportPeriod.value;
  const periodName = reportPeriod.options[reportPeriod.selectedIndex].text;
  const inside = function (date) { return inPeriod(date, period); };
  const add = function (obj, key, value) { obj[key] = (obj[key] || 0) + value; };
  const pairs = function (obj) { return Object.keys(obj).map(function (k) { return [k, obj[k]]; }); };

  const methods = {}, sellers = {}, items = {}, spentBy = {};
  let sales = 0, cost = 0, spent = 0, cashPaid = 0, cashSales = 0, payable = 0, stockValue = 0;

  salesInPeriod().forEach(function (s) {
    const itemCost = (s.items || []).reduce(function (n, i) { return n + i.qty * (i.buyPrice || 0); }, 0);
    sales += s.amount;
    cost += itemCost;
    if (s.payment === "Cash" || !s.payment) cashSales += s.amount;
    add(methods, s.network || s.payment || "Cash", s.amount);
    add(sellers, s.soldBy || "-", s.amount);
    if (!items[s.medicine]) items[s.medicine] = [s.medicine, 0, 0, 0];
    items[s.medicine][1] += s.qty;
    items[s.medicine][2] += s.amount;
    items[s.medicine][3] += s.amount - itemCost;
  });
  allExpenses.forEach(function (x) {
    if (x.voided || !inside(x.spentAt)) return;
    spent += x.amount;
    add(spentBy, x.type, x.amount);
  });
  const owed = [];
  allPurchases.forEach(function (p) {
    let paid = 0;
    paymentsOf(p).forEach(function (x) {
      paid += x.amount;
      if (x.paidFrom === "Cash" && inside(x.paidAt)) cashPaid += x.amount;
    });
    if (p.status === "received") {
      payable += p.total - paid;
      owed.push([p.vendor, p.billNo, p.total - paid]);
    }
  });
  batches.forEach(function (b) { stockValue += b.qty * b.buyPrice; });

  const credit = salesInPeriod().filter(function (s) { return s.payment === "Credit"; })
    .map(function (s) { return [s.customerName + " (due " + s.dueDate + ")", s.medicine, s.amount]; });
  const deleted = reportSales.filter(function (s) { return s.voided && inside(s.soldAt); })
    .map(function (s) { return [s.medicine + " (" + s.voidReason + ")", s.voidedBy, s.amount]; });
  const handovers = closings.filter(function (c) { return inside(c.at); }).map(function (c) {
    const done = c.status === "confirmed";
    return [c.by + " " + new Date(c.at).toLocaleDateString("en-GB"), c.expected,
      done ? c.received : "Pending", done ? c.difference : "-"];
  });

  const debtCash = repayments.reduce(function (n, r) {
    return r.method === "Cash" && inside(r.at) ? n + r.amount : n;
  }, 0);
  const debts = debtList().filter(function (d) { return d.balance > 0; })
    .map(function (d) { return [d.name + " " + d.phone, d.due, d.total, d.balance]; });

  let box = document.getElementById("printReport");
  if (!box) {
    box = document.createElement("div");
    box.id = "printReport";
    document.body.appendChild(box);
  }
  box.innerHTML =
    "<h1>" + safe(document.querySelector(".brand .label").textContent) + "</h1>" +
    "<p><strong>GENERAL BUSINESS REPORT</strong> (amounts in TSh)<br>Period: " + safe(periodName) +
    " | Prepared: " + new Date().toLocaleString("en-GB") + " by " + safe(currentUsername) + "</p>" +
    "<h2>1. Income statement</h2>" + reportTable(["Description", "Amount"],
      [["Sales revenue", sales], ["Less: cost of goods sold", cost], ["Gross profit", sales - cost]]
        .concat(pairs(spentBy).map(function (r) { return ["Less: " + r[0], r[1]]; })),
      ["Net profit", sales - cost - spent]) +
    "<h2>2. Sales by payment method</h2>" + reportTable(["Method", "Amount"], pairs(methods), ["Total", sales]) +
    "<h2>3. Cash movement</h2>" + reportTable(["Description", "Amount"],
      [["Cash sales", cashSales], ["Debts collected in cash", debtCash], ["Less: expenses", spent], ["Less: supplier payments in cash", cashPaid]],
      ["Net cash", cashSales + debtCash - spent - cashPaid]) +
    "<h2>4. Sales by seller</h2>" + reportTable(["Seller", "Amount"], pairs(sellers)) +
    "<h2>5. Sales by medicine</h2>" + reportTable(["Medicine", "Qty", "Sales", "Gross profit"], Object.values(items)) +
    "<h2>6. Outstanding debts (as at today)</h2>" + reportTable(["Customer", "Due date", "Credit", "Balance"], debts) +
    "<h2>7. Owed to suppliers (as at today)</h2>" + reportTable(["Vendor", "Bill", "Due"], owed, ["Total", "", payable]) +
    "<h2>8. Cash hand overs</h2>" + reportTable(["Seller and date", "Expected", "Received", "Difference"], handovers) +
    "<h2>9. Deleted sales</h2>" + reportTable(["Item and reason", "Deleted by", "Amount"], deleted) +
    "<p>Stock on hand at cost (as at today): <strong>TSh " + stockValue.toLocaleString() + "</strong></p>" +
    "<br><p>Manager signature: ______________________ &nbsp; Date: ______________</p>";

  const oldTitle = document.title;
  document.title = "General report - " + periodName;
  document.body.classList.add("printing-report");
  window.addEventListener("afterprint", function () {
    document.body.classList.remove("printing-report");
    document.title = oldTitle;
  }, { once: true });
  window.print();
}

document.getElementById("generalReportBtn").addEventListener("click", printGeneralReport);

// ---------- DEBTS ----------
// One debt for each credit receipt, less what has been paid
function debtList() {
  const debts = {};
  creditSales.forEach(function (s) {
    if (s.voided) return;
    const key = s.receiptNo + s.soldAt;
    if (!debts[key]) {
      debts[key] = {
        key: key, receiptNo: s.receiptNo, name: s.customerName, phone: s.customerPhone,
        due: s.dueDate, total: 0, paid: 0
      };
    }
    debts[key].total += s.amount;
  });
  repayments.forEach(function (r) {
    if (debts[r.key]) debts[r.key].paid += r.amount;
  });
  return Object.values(debts).map(function (d) {
    d.balance = d.total - d.paid;
    return d;
  }).sort(function (a, b) { return a.due.localeCompare(b.due); });
}

function renderDebts() {
  const box = document.getElementById("debtBox");
  const list = debtList().filter(function (d) { return d.balance > 0; });
  const total = list.reduce(function (n, d) { return n + d.balance; }, 0);
  box.innerHTML = '<div class="card"><h2>Total owed by customers: ' + money(total) + "</h2></div>";

  list.forEach(function (d) {
    const days = daysUntil(d.due);
    const badge = days < 0 ? ' <span class="badge expired">OVERDUE</span>'
      : days <= 3 ? ' <span class="badge soon">Due soon</span>' : "";
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = "<h2>" + safe(d.name) + badge + "</h2><p>" + safe(d.phone) +
      " | Receipt " + safe(d.receiptNo) + " | Due " + safe(d.due) +
      "<br>Credit: " + money(d.total) + " | Paid: " + money(d.paid) +
      " | <strong>Balance: " + money(d.balance) + "</strong></p>" +
      '<label>Amount paid now</label><input type="number" min="1">' +
      '<label>Method</label><select class="rp-method"><option>Cash</option><option>Mobile money</option><option>Bank</option></select>' +
      '<div class="rp-net" hidden><label>Mobile network</label><select class="rp-network">' +
      '<option value="">Choose network</option><option value="M-Pesa">Vodacom (M-Pesa)</option>' +
      '<option value="Mixx by Yas">Yas (Mixx by Yas)</option><option value="Airtel Money">Airtel (Airtel Money)</option>' +
      '<option value="HaloPesa">Halotel (HaloPesa)</option></select></div>' +
      '<div class="rp-acc" hidden><label class="rp-label"></label><input type="text" class="rp-number"></div>' +
      '<div class="rp-txn" hidden><label>Transaction reference (optional)</label><input type="text" class="rp-ref"></div>' +
      '<button type="button">Record payment</button>';

    card.querySelector(".rp-method").addEventListener("change", function (e) {
      const mobile = e.target.value === "Mobile money";
      card.querySelector(".rp-net").hidden = !mobile;
      card.querySelector(".rp-txn").hidden = !mobile;
      card.querySelector(".rp-acc").hidden = e.target.value === "Cash";
      card.querySelector(".rp-label").textContent = mobile ? "Lipa Namba that received the money" : "Account number";
    });

    card.querySelector("button").addEventListener("click", function () {
      const amount = parseFloat(card.querySelector("input").value);
      const method = card.querySelector(".rp-method").value;
      const network = method === "Mobile money" ? card.querySelector(".rp-network").value : "";
      const number = method === "Cash" ? "" : card.querySelector(".rp-number").value.trim();
      const ref = method === "Mobile money" ? card.querySelector(".rp-ref").value.trim() : "";
      if (method === "Mobile money" && !network) {
        alert("Choose the mobile network.");
        return;
      }
      if (method !== "Cash" && !number) {
        alert(method === "Bank" ? "Enter the account number." : "Enter the Lipa Namba.");
        return;
      }
      if (!(amount > 0) || amount > d.balance) {
        alert("Enter an amount between 1 and " + d.balance);
        return;
      }
      if (!confirm("Record " + money(amount) + " from " + d.name + " by " + method + "?")) return;
      addDoc(collection(db, "shops", SHOP_ID, "repayments"), {
        key: d.key, receiptNo: d.receiptNo, customer: d.name, amount: amount, method: method,
        network: network, number: number, payRef: ref,
        by: currentUsername, at: new Date().toISOString()
      }).catch(function (error) { alert("Could not save: " + error.message); });
    });
    box.appendChild(card);
  });
}

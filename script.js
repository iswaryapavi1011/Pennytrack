
const form = document.getElementById("transactionForm");

const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");

const transactionList = document.getElementById("transactionList");
const emptyState = document.getElementById("emptyState");
const errorMessage = document.getElementById("errorMessage");

const totalIncome = document.getElementById("totalIncome");
const totalExpense = document.getElementById("totalExpense");
const balance = document.getElementById("balance");

const searchInput = document.getElementById("searchInput");
const filterType = document.getElementById("filterType");

let transactions = JSON.parse(
    localStorage.getItem("pennypilot-data")
) || [];

let editingId = null;

const money = amount =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR"
    }).format(amount);

const saveData = () => {
    localStorage.setItem(
        "pennypilot-data",
        JSON.stringify(transactions)
    );
};

const updateSummary = () => {
    const income = transactions
        .filter(item => item.type === "income")
        .reduce((sum, item) => sum + item.amount, 0);

    const expenses = transactions
        .filter(item => item.type === "expense")
        .reduce((sum, item) => sum + item.amount, 0);

    totalIncome.textContent = money(income);
    totalExpense.textContent = money(expenses);
    balance.textContent = money(income - expenses);
};

const displayTransactions = () => {
    const searchValue = searchInput.value.toLowerCase();
    const selectedType = filterType.value;

    const filteredTransactions = transactions
        .filter(item => {
            const matchesSearch =
                item.description.toLowerCase().includes(searchValue) ||
                item.category.toLowerCase().includes(searchValue);

            const matchesType =
                selectedType === "all" || item.type === selectedType;

            return matchesSearch && matchesType;
        })
        .sort((a, b) => b.date.localeCompare(a.date));

    transactionList.innerHTML = "";

    emptyState.hidden = transactions.length > 0;

    if (transactions.length === 0) {
        emptyState.hidden = false;
        emptyState.querySelector("h3").textContent =
            "No transactions yet!";
        return;
    }

    if (filteredTransactions.length === 0) {
        emptyState.hidden = false;
        emptyState.querySelector("h3").textContent =
            "No matching transactions";
        emptyState.querySelector("p").textContent =
            "Try changing your search or filter.";
        return;
    }

    emptyState.hidden = true;

    filteredTransactions.forEach(item => {
        const row = document.createElement("article");
        row.className = "transaction";

        const info = document.createElement("div");
        info.className = "transaction-info";

        const title = document.createElement("h3");
        title.textContent = item.description;

        const details = document.createElement("p");
        details.textContent = `${item.category} • ${item.date}`;

        info.append(title, details);

        const actions = document.createElement("div");
        actions.className = "transaction-actions";

        const amount = document.createElement("span");
        amount.className =
            `transaction-amount ${
                item.type === "income" ? "income-text" : "expense-text"
            }`;

        amount.textContent =
            `${item.type === "income" ? "+" : "-"}${money(item.amount)}`;

        const editButton = document.createElement("button");
        editButton.className = "action-btn";
        editButton.textContent = "✎";
        editButton.setAttribute(
            "aria-label",
            `Edit ${item.description}`
        );
        editButton.addEventListener("click", () => editTransaction(item.id));

        const deleteButton = document.createElement("button");
        deleteButton.className = "action-btn";
        deleteButton.textContent = "🗑";
        deleteButton.setAttribute(
            "aria-label",
            `Delete ${item.description}`
        );
        deleteButton.addEventListener("click", () => deleteTransaction(item.id));

        actions.append(amount, editButton, deleteButton);
        row.append(info, actions);

        transactionList.appendChild(row);
    });
};

const resetForm = () => {
    form.reset();
    editingId = null;

    document.getElementById("submitBtn").textContent =
        "+ Add Transaction";
};

const editTransaction = id => {
    const item = transactions.find(transaction => transaction.id === id);

    if (!item) return;

    editingId = id;

    descriptionInput.value = item.description;
    amountInput.value = item.amount;
    typeInput.value = item.type;
    categoryInput.value = item.category;
    dateInput.value = item.date;

    document.getElementById("submitBtn").textContent =
        "Update Transaction";

    errorMessage.textContent = "";

    form.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
};

const deleteTransaction = id => {
    transactions = transactions.filter(item => item.id !== id);

    saveData();
    refreshDashboard();
};

const refreshDashboard = () => {
    updateSummary();
    displayTransactions();
};

form.addEventListener("submit", event => {
    event.preventDefault();

    const description = descriptionInput.value.trim();
    const amount = Number(amountInput.value);
    const type = typeInput.value;
    const category = categoryInput.value;
    const date = dateInput.value;

    errorMessage.textContent = "";

    if (!description || !amountInput.value || !type || !category || !date) {
        errorMessage.textContent = "Please fill in all fields.";
        return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
        errorMessage.textContent = "Amount must be greater than zero.";
        return;
    }

    const today = new Date();
    const selectedDate = new Date(`${date}T00:00:00`);
    const localToday = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate()
    );

    if (Number.isNaN(selectedDate.getTime()) || selectedDate > localToday) {
        errorMessage.textContent = "Please select a valid date.";
        return;
    }

    const transactionData = {
        id: editingId || (
            crypto.randomUUID
                ? crypto.randomUUID()
                : `${Date.now()}-${Math.random()}`
        ),
        description,
        amount,
        type,
        category,
        date
    };

    if (editingId) {
        transactions = transactions.map(item =>
            item.id === editingId ? transactionData : item
        );
    } else {
        transactions.push(transactionData);
    }

    saveData();
    refreshDashboard();
    resetForm();
});

searchInput.addEventListener("input", displayTransactions);
filterType.addEventListener("change", displayTransactions);

// Dark / Light mode
const themeToggle = document.getElementById("themeToggle");

const savedTheme = localStorage.getItem("pennypilot-theme");

if (savedTheme === "dark") {
    document.body.classList.add("dark");
}

const updateThemeIcon = () => {
    themeToggle.textContent =
        document.body.classList.contains("dark") ? "🌙" : "☀️";
};

updateThemeIcon();

themeToggle.addEventListener("click", () => {
    document.body.classList.toggle("dark");

    const theme = document.body.classList.contains("dark")
        ? "dark"
        : "light";

    localStorage.setItem("pennypilot-theme", theme);
    updateThemeIcon();
});

// Export CSV
document.getElementById("exportBtn").addEventListener("click", () => {
    if (transactions.length === 0) {
        errorMessage.textContent = "No transactions available to export.";
        return;
    }

    const headers = [
        "Description",
        "Amount",
        "Type",
        "Category",
        "Date"
    ];

    const escapeCSV = value =>
        `"${String(value).replace(/"/g, '""')}"`;

    const rows = transactions.map(
        ({ description, amount, type, category, date }) => [
            description,
            amount,
            type,
            category,
            date
        ].map(escapeCSV).join(",")
    );

    const csv = [headers.join(","), ...rows].join("\n");

    const file = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(file);

    const link = document.createElement("a");
    link.href = url;
    link.download = "pennypilot-transactions.csv";

    link.click();

    URL.revokeObjectURL(url);
});

// Initial dashboard rendering
refreshDashboard();

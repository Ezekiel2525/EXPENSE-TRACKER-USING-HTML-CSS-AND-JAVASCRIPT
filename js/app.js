import { v4 as uuidv4 } from '../libs/esm-browser/index.js'

const Swal = window.Swal;  //initializing SweetAlert2 message notification
const Chart = window.Chart  // initializing chart.js

//Initializing application
const initApp = () => {
    //Dom references
    const UI = {
        expenseForm: document.getElementById("expense-form"),
        nameInput: document.getElementById("expense-name"),
        amountInput: document.getElementById("expense-amount"),
        categoryInput: document.getElementById("expense-category"),
        dateInput: document.getElementById("expense-date"),
        submitBtn: document.getElementById("add-expense-btn"),
        totalAmountText: document.getElementById("total-amount"),
        searchInput: document.getElementById("search-input"),
        filterCategory: document.getElementById("filter-category-select"),
        expenseList: document.getElementById("expense-list"),
        chartCanvas: document.getElementById("expense-chart"),
        clearBtn: document.getElementById("clear-chart-data-btn"),
        exportBtn: document.getElementById("download-data-btn"),
        fileInput: document.getElementById("upload-data-input"),
        importBtn: document.getElementById("upload-data-btn"),
    }

    let myChart;
    let flagId = null  //flag for editing
    const originalColors = ['#FF6384', "#36A2EB", "#FFCE56", "#FFA679", "#c2b59d", "#FF0048"]; //Array of colors
    let expenseDatabase = JSON.parse(localStorage.getItem("expenseInfo")) || [];  //database

    // -----------------DATA CENTRIC FUNCTIONS--------------
    //function to save expenses into local storage
    const saveExpenseData = () => {
        try {
            const storedExpense = JSON.stringify(expenseDatabase, null, 2)
            localStorage.setItem("expenseInfo", storedExpense)
        } catch (error) {
            Swal.fire({
                icon: "error",
                title: "STORAGE ERROR",
                text: "Failed to save data to local storage"
            });
            console.error("Error saving to local storage", error);
        }
    }

    //function to load data from the Json file
    const loadInitialData = async () => {
        if (expenseDatabase.length === 0) {
            try {
                const response = await fetch("data.json");
                if (!response.ok) {
                    Swal.fire({
                        icon: "error",
                        title: "NETWORK ERROR",
                        text: `${response.statusText}`
                    });
                }
                const data = await response.json()
                expenseDatabase = data.initialData.map((item) => ({
                    id: uuidv4(),
                    name: item.name,
                    amount: item.amount,
                    category: item.category,
                    date: item.date
                }));
                saveExpenseData();
                Swal.fire({
                    title: "DATA LOADED!",
                    text: "Initial data has been loaded from the JSON file.",
                    icon: "success",
                    showConfirmButton: false,
                    timer: 1500,
                });
            } catch (error) {
                Swal.fire({
                    icon: "error",
                    title: "OOPS!...",
                    text: `Error loading data: ${error.message}`
                });
                console.error(error);
            }
        }
        initializeChart();
        displayExpenses(expenseDatabase);
        updateTotalAmount(expenseDatabase);
    }

    //--------------CHART---------------
    //function to initialize chart
    function initializeChart() {
        if (!UI.chartCanvas) {
            Swal.fire({
                icon: "ERROR",
                title: "Oops!...",
                text: "Canvas not found!"
            });
            console.error("Canvas not found");
            throw new Error("Canvas #chartCanvas not available in HTML");
        }

        try {
            myChart = new Chart(UI.chartCanvas.getContext("2d"), {
                type: "bar",
                data: {
                    labels: ["Food", "Travels", "Entertainment", "Utilities", "Accessories", "Others"],
                    datasets: [{
                        label: "Expenses",
                        data: [0, 0, 0, 0, 0, 0],
                        backgroundColor: originalColors.slice()
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { position: "top", labels: { color: 'white' } },
                        title: { display: true, text: "My Daily Expenses", color: 'white' },
                        tooltip: {
                            callbacks: {
                                label: function (context) {
                                    let label = context.dataset.label || "";
                                    let value = context.parsed.y
                                    let total = context.dataset.data.reduce((acc, curr) => acc + curr, 0);
                                    let percentage = ((value / total) * 100).toFixed(1)
                                    return `${label} - $${value} (${percentage}%)`
                                }
                            }
                        }
                    },
                    scales: {
                        x: { ticks: { color: 'white' } },
                        y: { ticks: { color: 'white' } },
                    },
                    onClick: function (event, elements, chart) {
                        if (elements.length > 0) {
                            let index = elements[0].index;
                            let label = chart.data.labels[index];
                            let value = chart.data.datasets[0].data[index];
                            const clickColor = originalColors.slice();
                            clickColor[index] = "#428d20";
                            chart.data.datasets[0].backgroundColor = clickColor;
                            chart.update();
                            console.log("Event details", event);
                            Swal.fire({
                                title: "CATEGORY TOTAL!",
                                text: `${label} - $${value}`,
                                icon: "info",
                                showConfirmButton: false,
                                timer: 1500
                            });
                        }
                    }
                }

            })
            Swal.fire({
                title: "SUCCESS!",
                text: 'Chart Initialization Successful',
                icon: "success",
                showConfirmButton: false,
                timer: 1500
            });
            updateChart()
        } catch (error) {
            Swal.fire({
                icon: "error",
                title: "OOPS!...",
                text: `Chart Initialization Failed: ${error.message}`,
                showConfirmButton: false,
                timer: 1500
            });
            console.error(error);
            return;
        }
    }
    //---------------CHART----------------------

    //function to get values from the form
    function getFormValues() {
        const expenseName = UI.nameInput.value.trim();
        const expenseAmount = parseFloat(UI.amountInput.value);
        const expenseCategory = UI.categoryInput.value;
        const expenseDate = UI.dateInput.value;
        return { expenseName, expenseAmount, expenseCategory, expenseDate }
    }

    //form validation function
    function validateValues(expenseName, expenseAmount,
        expenseCategory, expenseDate) {
        if (!expenseName || isNaN(expenseAmount) ||
            expenseAmount <= 0 || !expenseCategory || !expenseDate) {
            Swal.fire({
                icon: "ERROR",
                title: "Oops!",
                text: 'Please fill all fields and amount must be a positive number',
                showConfirmButton: false,
                timer: 1500
            });
            return false;
        }

        if (/[\d]/.test(expenseName)) {
            Swal.fire({
                icon: "ERROR",
                title: "Oops!",
                text: 'Name cannot contain digits',
                showConfirmButton: false,
                timer: 1500
            });
            UI.nameInput.focus();
            return false;
        }
        return true
    }

    //function to process values
    function processValues(expenseName, expenseAmount, expenseCategory, expenseDate) {
        //if we are in edit mode
        if (flagId) {
            let expenseToUpdate = expenseDatabase.find((expense) => expense.id === flagId)
            if (expenseToUpdate) {
                expenseToUpdate.name = expenseName;
                expenseToUpdate.amount = expenseAmount;
                expenseToUpdate.category = expenseCategory;
                expenseToUpdate.date = expenseDate;
                saveExpenseData()
                updateChart()
                Swal.fire({
                    title: "SUCCESS!",
                    text: `Expense ${expenseName.charAt(0).toUpperCase() + expenseName.slice(1)} has been updated! `,
                    icon: "success",
                    showConfirmButton: false,
                    timer: 1500
                });
            }
            flagId = null
            UI.submitBtn.textContent = "Add Expense";
            UI.submitBtn.classList.remove("edit-mode");
        } else {
            const expenseObj = {
                id: uuidv4(),
                name: expenseName.charAt(0).toUpperCase() + expenseName.slice(1),
                amount: expenseAmount,
                category: expenseCategory,
                date: expenseDate
            }
            expenseDatabase.push(expenseObj)
            saveExpenseData();
            Swal.fire({
                title: "SUCCESS!",
                text: `New expense, ${expenseName.charAt(0).toUpperCase() + expenseName.slice(1)} has been added! `,
                icon: "success",
                showConfirmButton: false,
                timer: 1500
            });
        }

        updateChart();
        displayExpenses(expenseDatabase)
        updateTotalAmount(expenseDatabase)
    }

    function updateChart(dataToDisplay = expenseDatabase) {
        if (!myChart) {
            Swal.fire({
                icon: "ERROR",
                title: "Oops!",
                text: 'Chart is undefined or not properly initialized',
                showConfirmButton: false,
                timer: 1500
            });
            console.error(error);
            return
        }
        const newTotals = {} // We create a new, empty object to hold the new totals for each category.
        const categoryLabels = [...new Set(dataToDisplay.map((expense) => expense.category))] //getting labels to avoid duplicates
        categoryLabels.forEach((category) => newTotals[category] = 0) //creates a new array of just the category names and sets the amount to 0.

        // Re-calculate totals based on the current database
        dataToDisplay.forEach((expense) => {
            newTotals[expense.category] += expense.amount
        })

        // Update the chart data with the new totals
        myChart.data.labels = Object.keys(newTotals)   //gets the categories
        myChart.data.datasets[0].data = Object.values(newTotals)  //gets the values
        myChart.update();
    }

    //function to clear chart
    function clearChartData() {
        Swal.fire({
            title: "Are you sure you want to erase all data?",
            text: "You can't revert this!",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#d33",
            cancelButtonColor: "#27d",
            confirmButtonText: "Yes, Delete All"
        }).then((result) => {
            if (result.isConfirmed) {
                expenseDatabase = [];
                if (myChart && myChart.data.datasets[0]) {
                    myChart.data.datasets[0].data = [0, 0, 0, 0, 0, 0];
                    myChart.update();
                }
                localStorage.removeItem("expenseInfo");
                displayExpenses(expenseDatabase)
                updateTotalAmount(expenseDatabase)
                Swal.fire({
                    title: "CLEARED!",
                    text: "All expense data has been successfully erased!",
                    icon: "success"
                });
            } else if (result.dismiss === Swal.DismissReason.cancel) {
                Swal.fire({
                    title: "CANCELLED",
                    text: "Your data is safe",
                    icon: "error"
                });
            }
        });
    }

    //Function to download data from the browser
    function downloadData() {
        const dataStr = JSON.stringify(expenseDatabase, null, 2);
        const blob = new Blob([dataStr], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url
        a.download = "expenses.json";
        document.body.appendChild(a)
        a.click();
        Swal.fire({
            title: "SUCCESS",
            text: "Expenses downloaded successfully!",
            icon: "success",
            showConfirmButton: false,
            timer: 1000
        })
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
    }

    //function to simulate a click to upload data
    function uploadData() {
        UI.fileInput.click();
    }

    //function to handle the file
    function handleFileInput() {
        const fileReceiver = UI.fileInput.files[0]
        const fileReader = new FileReader()
        fileReader.readAsText(fileReceiver)
        fileReader.addEventListener("load", () => {
            const importData = fileReader.result
            const parsedData = JSON.parse(importData)
            expenseDatabase = parsedData
            displayExpenses(expenseDatabase)
            updateTotalAmount(expenseDatabase)
            updateChart();
            Swal.fire({
                title: "SUCCESS",
                text: "File has been uploaded successfully",
                icon: "success",
                showConfirmButton: false,
                timer: 1000
            })
        })
    }
    // -----------------DATA CENTRIC FUNCTIONS--------------

    // --------------UI DISPLAY FUNCTIONS--------------
    //function to display data on the table
    function displayExpenses(currentExpense = expenseDatabase) {
        UI.expenseList.innerHTML = "";
        if (currentExpense.length === 0) {
            UI.expenseList.innerHTML = `<tr><td colspan = "5" style = "padding: 10px; text-align: center;">No Expense $0.00</td></tr>`
            return;
        }
        currentExpense.forEach((expense) => {
            let tableRow = document.createElement("tr");
            tableRow.innerHTML = `<td>${expense.name}</td> 
                                    <td>$${expense.amount}</td>
                                    <td>${expense.category}</td>
                                    <td>${expense.date}</td>
                                    <td><button class = "edit-btn" data-id = "${expense.id}" type = "button">Edit</button> 
                                    <button class = "delete-btn" data-id = "${expense.id}" type = "button">Delete</button></td>`
            UI.expenseList.appendChild(tableRow)
        })
    }

    //function to display amount
    function updateTotalAmount(currentExpense = expenseDatabase) {
        const total = currentExpense.reduce((acc, curr) => acc + curr.amount, 0)
        UI.totalAmountText.textContent = `$${total.toFixed(2)}`
    }

    displayExpenses(expenseDatabase)
    updateTotalAmount(expenseDatabase)

    //function to edit expenses
    function editExpense(event) {
        if (event.target.classList.contains("edit-btn")) {
            let expenseEditId = event.target.dataset.id
            let expenseToEdit = expenseDatabase.find((expense) => expense.id === expenseEditId)
            if (expenseToEdit) {
                UI.nameInput.value = expenseToEdit.name;
                UI.amountInput.value = expenseToEdit.amount;
                UI.categoryInput.value = expenseToEdit.category;
                UI.dateInput.value = expenseToEdit.date;
                flagId = expenseEditId
                UI.submitBtn.textContent = "Update";
                UI.submitBtn.classList.add("edit-mode");
            } else {
                Swal.fire({
                    icon: "ERROR",
                    title: "Oops!",
                    text: `Cannot find ID that matches details`,
                    showConfirmButton: false,
                    timer: 1500
                });
                return;
            }
        }
    }

    //function to delete expenses 
    function deleteExpense(event) {
        if (event.target.classList.contains("delete-btn")) {
            Swal.fire({
                title: "Are you sure?",
                text: "Once you delete it's gone!",
                icon: "warning",
                showCancelButton: true,
                confirmButtonColor: "#d33",
                cancelButtonColor: "#27d",
                confirmButtonText: "Yes, delete it"
            }).then((result) => {
                if (result.isConfirmed) {
                    let expenseDeleteId = event.target.dataset.id
                    expenseDatabase = expenseDatabase.filter((expense) => expense.id !== expenseDeleteId);
                    saveExpenseData();
                    updateChart();
                    displayExpenses(expenseDatabase);
                    updateTotalAmount(expenseDatabase);
                    Swal.fire({
                        title: "SUCCESS!",
                        text: "Expense item has been removed!",
                        icon: "success",
                        showConfirmButton: false,
                        timer: 1500
                    });
                    if (flagId === expenseDeleteId) {
                        flagId = null;
                        UI.expenseForm.reset();
                        UI.submitBtn.textContent = "Add Expense";
                        UI.submitBtn.classList.remove("edit-mode");
                    }
                } else if (result.dismiss === Swal.DismissReason.cancel) {
                    Swal.fire({
                        title: "CANCELLED",
                        text: "Expense item was not deleted",
                        icon: "error",
                    });
                }
            })
        }
    }

    //function to search for data
    function searchExpense() {
        const searchedTerm = UI.searchInput.value.toLowerCase().trim();
        let searchedExpense = [];
        searchedExpense = expenseDatabase.filter((expense) =>
            expense.name.toLowerCase().includes(searchedTerm) ||
            String(expense.amount).toLowerCase().includes(searchedTerm) ||
            expense.category.toLowerCase().includes(searchedTerm)
            || expense.date.toLowerCase().includes(searchedTerm))
        if (searchedTerm !== "") {
            if (searchedExpense.length > 0) {
                displayExpenses(searchedExpense)
                updateTotalAmount(searchedExpense)
                updateChart(searchedExpense)
            } else {
                displayExpenses([]);
                updateTotalAmount([])
                updateChart([])
                Swal.fire({
                    title: "NO EXPENSE!",
                    text: "No Match Found",
                    icon: "error",
                    showConfirmButton: false,
                    timer: 1000
                })
            }
        } else {
            displayExpenses(expenseDatabase)
            updateTotalAmount(expenseDatabase)
            updateChart()
        }
    }

    //function to filter categories
    function filterByCategory() {
        const categoryValue = UI.filterCategory.value
        if (categoryValue === "All") {
            displayExpenses(expenseDatabase);
            updateTotalAmount(expenseDatabase);
            updateChart();
        } else {
            const filteredExpense = expenseDatabase.filter((expense) =>
                expense.category === categoryValue)
            displayExpenses(filteredExpense);
            updateTotalAmount(filteredExpense);
            updateChart(filteredExpense);
        }
    }
    // -------------UI DISPLAY FUNCTIONS--------------

    loadInitialData(); //invoking the function to fetch the json file

    // ----------------EVENT LISTENERS-------------------
    UI.expenseForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const { expenseName, expenseAmount, expenseCategory, expenseDate } = getFormValues();

        if (!validateValues(expenseName, expenseAmount, expenseCategory, expenseDate)) {
            return;
        }

        processValues(expenseName, expenseAmount, expenseCategory, expenseDate);

        UI.expenseForm.reset();
    });

    UI.expenseList.addEventListener("click", (event) => {
        editExpense(event)
        deleteExpense(event)
    });

    UI.clearBtn.addEventListener("click", clearChartData);
    UI.exportBtn.addEventListener("click", downloadData);
    UI.importBtn.addEventListener("click", uploadData);
    UI.fileInput.addEventListener("change", handleFileInput)
    UI.searchInput.addEventListener("input", searchExpense);
    UI.filterCategory.addEventListener("change", filterByCategory);

}

document.addEventListener("DOMContentLoaded", initApp);



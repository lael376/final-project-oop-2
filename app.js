/*
 * app.js
 * Cost Manager Application
 * Handles all UI interactions, event listeners, and chart rendering.
 */

/* Load Google Charts packages before the page is ready */
google.charts.load("current", { packages: ["corechart"] });

/* Open the costs database using our db.js library */
const costsDB = db.openCostsDB("costsdb", 1);

/*
 * addCostHandler()
 * Reads the form inputs and adds a new cost item to the database.
 * Shows a success or error message to the user.
 */
function addCostHandler()
{
    // Read values from the form inputs
    const sumValue = parseFloat(document.getElementById("costSum").value);
    const category = document.getElementById("costCategory").value;
    const description = document.getElementById("costDescription").value.trim();
    const messageDiv = document.getElementById("addCostMessage");

    // Validate the inputs before adding
    if (isNaN(sumValue) || sumValue <= 0)
    {
        messageDiv.innerHTML =
            '<div class="alert alert-danger">Please enter a valid sum.</div>';
        return;
    }

    if (description === "")
    {
        messageDiv.innerHTML =
            '<div class="alert alert-danger">Please enter a description.</div>';
        return;
    }

    try
    {
        // Build the cost object and add it to the database
        const result = costsDB.addCost(
        {
            sum: sumValue,
            currency: "USD",
            category: category,
            description: description
        });

        // Show success message with the details of the added item
        messageDiv.innerHTML =
            '<div class="alert alert-success">Cost added successfully! ' +
            result.category + " — $" + result.sum + " (" +
            result.description + ")" + "</div>";

        // Clear the sum and description fields after adding
        document.getElementById("costSum").value = "";
        document.getElementById("costDescription").value = "";
    }
    catch (exception)
    {
        // Show error message if something went wrong
        messageDiv.innerHTML =
            '<div class="alert alert-danger">Error: ' +
            exception.message + "</div>";
    }
}

/*
 * getReportHandler()
 * Reads the year and month inputs and displays a detailed cost report table.
 */
function getReportHandler()
{
    // Read the year and month from the form inputs
    const year = parseInt(document.getElementById("reportYear").value);
    const month = parseInt(document.getElementById("reportMonth").value);
    const outputDiv = document.getElementById("reportOutput");

    // Validate year input
    if (isNaN(year) || year < 2000)
    {
        outputDiv.innerHTML =
            '<div class="alert alert-danger">Please enter a valid year.</div>';
        return;
    }

    // Get the report from the database
    const report = costsDB.getReport(year, month);

    // If there are no costs for the selected period, show a message
    if (report.costs.length === 0)
    {
        outputDiv.innerHTML =
            '<div class="alert alert-info">No costs found for ' +
            getMonthName(month) + " " + year + ".</div>";
        return;
    }

    // Build an HTML table showing all costs for the selected month/year
    let tableHTML = '<table class="table table-striped table-bordered">';
    tableHTML += "<thead class='table-dark'>";
    tableHTML += "<tr><th>Day</th><th>Category</th>";
    tableHTML += "<th>Description</th><th>Sum (USD)</th></tr>";
    tableHTML += "</thead><tbody>";

    // Loop through each cost and add a row to the table
    for (let i = 0; i < report.costs.length; i++)
    {
        const cost = report.costs[i];
        tableHTML += "<tr>";
        tableHTML += "<td>" + cost.date.day + "</td>";
        tableHTML += "<td>" + cost.category + "</td>";
        tableHTML += "<td>" + cost.description + "</td>";
        tableHTML += "<td>$" + cost.sum.toFixed(2) + "</td>";
        tableHTML += "</tr>";
    }

    tableHTML += "</tbody>";
    tableHTML += "<tfoot class='table-secondary fw-bold'>";
    tableHTML += "<tr><td colspan='3'>Total</td>";
    tableHTML += "<td>$" + report.total.sum.toFixed(2) + "</td></tr>";
    tableHTML += "</tfoot></table>";

    // Insert the table into the output div
    outputDiv.innerHTML = tableHTML;
}

/*
 * showPieChartHandler()
 * Builds a pie chart showing total costs per category for a selected month/year.
 */
function showPieChartHandler()
{
    // Read year and month for the pie chart
    const year = parseInt(document.getElementById("pieYear").value);
    const month = parseInt(document.getElementById("pieMonth").value);

    // Validate year input
    if (isNaN(year) || year < 2000)
    {
        document.getElementById("pieChartDiv").innerHTML =
            '<div class="alert alert-danger">Please enter a valid year.</div>';
        return;
    }

    // Get the report for the selected month and year
    const report = costsDB.getReport(year, month);

    // If there are no costs, show a message instead of an empty chart
    if (report.costs.length === 0)
    {
        document.getElementById("pieChartDiv").innerHTML =
            '<div class="alert alert-info">No data for ' +
            getMonthName(month) + " " + year + ".</div>";
        return;
    }

    // Aggregate costs by category using an object as a map
    const categoryTotals = {};
    for (let i = 0; i < report.costs.length; i++)
    {
        const cost = report.costs[i];
        if (categoryTotals[cost.category])
        {
            categoryTotals[cost.category] += cost.sum;
        }
        else
        {
            categoryTotals[cost.category] = cost.sum;
        }
    }

    // Build the Google Charts DataTable
    const dataTable = new google.visualization.DataTable();
    dataTable.addColumn("string", "Category");
    dataTable.addColumn("number", "Total (USD)");

    // Add one row per category
    for (const category in categoryTotals)
    {
        dataTable.addRows([[category, categoryTotals[category]]]);
    }

    // Set chart options
    const options =
    {
        title: "Costs by Category — " + getMonthName(month) + " " + year,
        width: "100%",
        height: 320,
        chartArea: { width: "90%", height: "75%" }
    };

    // Draw the pie chart inside the designated div
    const chart = new google.visualization.PieChart(
        document.getElementById("pieChartDiv")
    );
    chart.draw(dataTable, options);
}

/*
 * showBarChartHandler()
 * Builds a bar chart showing the total costs for each month of a selected year.
 */
function showBarChartHandler()
{
    // Read the year for the bar chart
    const year = parseInt(document.getElementById("barYear").value);

    // Validate year input
    if (isNaN(year) || year < 2000)
    {
        document.getElementById("barChartDiv").innerHTML =
            '<div class="alert alert-danger">Please enter a valid year.</div>';
        return;
    }

    // Get the 12 monthly totals for the selected year
    const monthlyTotals = costsDB.getYearlyReport(year);

    // Build the Google Charts DataTable with month names and totals
    const dataTable = new google.visualization.DataTable();
    dataTable.addColumn("string", "Month");
    dataTable.addColumn("number", "Total (USD)");

    // Names of the 12 months for the chart labels
    const monthNames = [
        "Jan","Feb","Mar","Apr","May","Jun",
        "Jul","Aug","Sep","Oct","Nov","Dec"
    ];

    // Add one row per month
    for (let i = 0; i < 12; i++)
    {
        dataTable.addRows([[monthNames[i], monthlyTotals[i]]]);
    }

    // Set chart options
    const options =
    {
        title: "Monthly Totals — " + year,
        width: "100%",
        height: 320,
        legend: { position: "none" },
        hAxis: { title: "Month" },
        vAxis: { title: "USD", minValue: 0 },
        chartArea: { width: "80%", height: "70%" },
        colors: ["#0d6efd"]
    };

    // Draw the bar chart inside the designated div
    const chart = new google.visualization.ColumnChart(
        document.getElementById("barChartDiv")
    );
    chart.draw(dataTable, options);
}

/*
 * getMonthName(monthNumber)
 * Helper function that returns the full name of a month by its number (1-12).
 */
function getMonthName(monthNumber)
{
    const names = [
        "January","February","March","April","May","June",
        "July","August","September","October","November","December"
    ];
    return names[monthNumber - 1];
}

/* ===== EVENT LISTENERS ===== */

/* Add cost button click */
document.getElementById("addCostBtn").addEventListener("click", addCostHandler);

/* Get monthly report button click */
document.getElementById("getReportBtn").addEventListener("click", getReportHandler);

/* Show pie chart button click */
document.getElementById("showPieBtn").addEventListener("click", showPieChartHandler);

/* Show bar chart button click */
document.getElementById("showBarBtn").addEventListener("click", showBarChartHandler);

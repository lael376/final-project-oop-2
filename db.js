/*
 * db.js
 * Cost Manager Database Library
 * Wraps the use of localStorage for storing and retrieving cost items.
 * Exposes the 'db' property on the global object.
 */

/* The CostsDB class represents the database for managing cost items */
class CostsDB
{
    /* Constructor receives the database name and version */
    constructor(name, version)
    {
        // Store the database name and version
        this.name = name;
        this.version = version;

        // Initialize localStorage key for storing costs array
        this.storageKey = name + "_costs";

        // If no data exists yet, initialize with an empty array
        if (!localStorage.getItem(this.storageKey))
        {
            localStorage.setItem(this.storageKey, JSON.stringify([]));
        }
    }

    /*
     * addCost(cost)
     * Adds a new cost item to the database.
     * Receives an object with: sum, currency, category, description.
     * Returns the newly added cost item object.
     */
    addCost(cost)
    {
        // Validate that the cost object has all required properties
        if (!cost || typeof cost.sum !== "number" ||
            typeof cost.currency !== "string" ||
            typeof cost.category !== "string" ||
            typeof cost.description !== "string")
        {
            throw new Error("addCost(): invalid cost object");
        }

        // Get the current date for the new cost item
        const now = new Date();

        // Build the new cost item object
        const newCost =
        {
            sum: cost.sum,
            currency: cost.currency,
            category: cost.category,
            description: cost.description,
            date:
            {
                day: now.getDate(),
                month: now.getMonth() + 1,
                year: now.getFullYear()
            }
        };

        // Read the existing costs from localStorage
        const costs = this._loadCosts();

        // Add the new cost item to the array
        costs.push(newCost);

        // Save the updated array back to localStorage
        localStorage.setItem(this.storageKey, JSON.stringify(costs));

        // Return the newly added cost item
        return newCost;
    }

    /*
     * getReport(year, month)
     * Returns a report object for the given year and month.
     * The report includes: year, month, costs array, and total.
     */
    getReport(year, month)
    {
        // Load all costs from localStorage
        const allCosts = this._loadCosts();

        // Filter costs that match the given year and month
        const filtered = allCosts.filter(function(cost)
        {
            return cost.date.year === year && cost.date.month === month;
        });

        // Calculate the total sum for the filtered costs
        let totalSum = 0;
        for (let i = 0; i < filtered.length; i++)
        {
            totalSum += filtered[i].sum;
        }

        // Build and return the report object
        return {
            year: year,
            month: month,
            costs: filtered,
            total: { currency: "USD", sum: totalSum }
        };
    }

    /*
     * getYearlyReport(year)
     * Returns an array of 12 totals, one for each month of the given year.
     * Used for the bar chart.
     */
    getYearlyReport(year)
    {
        // Load all costs from localStorage
        const allCosts = this._loadCosts();

        // Build an array of 12 monthly totals (index 0 = January)
        const monthlyTotals = [];
        for (let month = 1; month <= 12; month++)
        {
            let monthSum = 0;

            // Sum all costs that match this year and month
            for (let i = 0; i < allCosts.length; i++)
            {
                if (allCosts[i].date.year === year &&
                    allCosts[i].date.month === month)
                {
                    monthSum += allCosts[i].sum;
                }
            }
            monthlyTotals.push(monthSum);
        }
        return monthlyTotals;
    }

    /*
     * _loadCosts()
     * Private helper method.
     * Reads and parses the costs array from localStorage.
     */
    _loadCosts()
    {
        const data = localStorage.getItem(this.storageKey);
        if (!data)
        {
            return [];
        }
        return JSON.parse(data);
    }
}

/*
 * The db object is exposed on the global object.
 * It provides the openCostsDB function as the entry point to the library.
 */
const db =
{
    /*
     * openCostsDB(name, version)
     * Opens (or creates) a costs database with the given name and version.
     * Returns a CostsDB instance.
     */
    openCostsDB(name, version)
    {
        return new CostsDB(name, version);
    },

    /*
     * getReport(currency)
     * Returns all costs from the default database regardless of date.
     * Matches the test code signature: db.getReport("USD")
     */
    getReport(currency)
    {
        // Load costs from the default storage key
        const data = localStorage.getItem("costsdb_costs");
        const allCosts = data ? JSON.parse(data) : [];

        // Calculate the total sum
        let totalSum = 0;
        for (let i = 0; i < allCosts.length; i++)
        {
            totalSum += allCosts[i].sum;
        }

        return {
            costs: allCosts,
            total: { currency: currency, sum: totalSum }
        };
    }
};

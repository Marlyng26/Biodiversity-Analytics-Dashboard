
// Biodiversity Analytics Dashboard
// Author: Marlyng Morales
// MBA | MS Data Analytics

const DATA_URL = "./samples.json";

let dataset;

const palette = [
    "#0F766E",
    "#14B8A6",
    "#2563EB",
    "#38BDF8",
    "#6366F1",
    "#94A3B8",
    "#0891B2",
    "#475569",
    "#99F6E4",
    "#CBD5E1"
];

const chartConfig = {
    responsive: true,
    displaylogo: false,
    modeBarButtonsToRemove: [
        "lasso2d",
        "select2d"
    ]
};

const baseLayout = {
    font: {
        family: "Arial, sans-serif",
        color: "#334155",
        size: 12
    },
    paper_bgcolor: "#FFFFFF",
    plot_bgcolor: "#FFFFFF",
    autosize: true,
    margin: {
        l: 85,
        r: 25,
        t: 55,
        b: 55
    }
};

// Initialize dashboard
async function init() {
    try {
        dataset = await d3.json(DATA_URL);

        if (!dataset || !dataset.names.length) {
            throw new Error("No sample data available.");
        }

        const dropdown = d3.select("#selDataset");

        dropdown.selectAll("option").remove();

        dropdown.selectAll("option")
            .data(dataset.names)
            .enter()
            .append("option")
            .text(id => id)
            .attr("value", id => id);

        optionChanged(dataset.names[0]);

    } catch (error) {
        console.error("Dashboard initialization failed:", error);

        d3.select("#sample-metadata")
            .text("Unable to load the dataset. Please verify the JSON file path.");
    }
}

// Update dashboard when a subject is selected
function optionChanged(id) {
    if (!dataset) return;

    const sample = dataset.samples.find(
        item => String(item.id) === String(id)
    );

    const metadata = dataset.metadata.find(
        item => String(item.id) === String(id)
    );

    if (!sample || !metadata) {
        console.error("Selected subject was not found.");
        return;
    }

    renderBarChart(sample);
    renderBubbleChart(sample);
    renderDonutChart(sample);
    renderMetadata(metadata);
}

// Prepare top 10 microbial observations
function getTopObservations(sample) {
    return sample.otu_ids.map((id, index) => ({
        id: id,
        value: sample.sample_values[index],
        label: sample.otu_labels[index]
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 10);
}

// Horizontal bar chart
function renderBarChart(sample) {
    const observations = getTopObservations(sample)
        .reverse();

    const trace = {
        x: observations.map(item => item.value),
        y: observations.map(item => `OTU ${item.id}`),
        text: observations.map(item => item.label),
        type: "bar",
        orientation: "h",
        marker: {
            color: "#0F766E",
            line: {
                width: 0
            }
        },
        hovertemplate:
            "%{y}<br>" +
            "Abundance: %{x}<br>" +
            "%{text}<extra></extra>"
    };

    const layout = {
        ...baseLayout,
        title: {
            text: "Top 10 Microbial OTUs",
            font: { size: 17 }
        },
        height: 420,
        xaxis: {
            title: "Microbial Abundance",
            gridcolor: "#E2E8F0"
        },
        yaxis: {
            automargin: true,
            type: "category"
        }
    };

    Plotly.react("bar", [trace], layout, chartConfig);
}

// Bubble chart
function renderBubbleChart(sample) {
    const maximum = Math.max(
        1, ...sample.sample_values
    );

    const trace = {
        x: sample.otu_ids,
        y: sample.sample_values,
        text: sample.otu_labels,
        mode: "markers",
        type: "scatter",
        marker: {
            size: sample.sample_values,
            sizemode: "area",
            sizeref: 2 * maximum / (65 ** 2),
            sizemin: 4,
            color: sample.otu_ids,
            colorscale: "Teal",
            opacity: 0.75,
            line: {
                color: "#FFFFFF",
                width: 1
            }
        },
        hovertemplate:
            "OTU ID: %{x}<br>" +
            "Abundance: %{y}<br>" +
            "%{text}<extra></extra>"
    };

    const layout = {
        ...baseLayout,
        title: {
            text: "Microbial Abundance & Distribution",
            font: { size: 17 }
        },
        height: 460,
        xaxis: {
            title: "Operational Taxonomic Unit ID",
            gridcolor: "#E2E8F0"
        },
        yaxis: {
            title: "Microbial Abundance",
            gridcolor: "#E2E8F0"
        }
    };

    Plotly.react("bubble", [trace], layout, chartConfig);
}

// Donut chart
function renderDonutChart(sample) {
    const observations = getTopObservations(sample);

    const trace = {
        labels: observations.map(
            item => `OTU ${item.id}`
        ),
        values: observations.map(item => item.value),
        type: "pie",
        hole: 0.55,
        marker: {
            colors: palette
        },
        textinfo: "percent",
        hovertemplate:
            "%{label}<br>" +
            "Abundance: %{value}<br>" +
            "%{percent}<extra></extra>"
    };

    const layout = {
        ...baseLayout,
        title: {
            text: "Top 10 Microbial Composition",
            font: { size: 17 }
        },
        height: 420,
        margin: {
            l: 20,
            r: 20,
            t: 55,
            b: 55
        },
        legend: {
            orientation: "h",
            font: { size: 10 }
        }
    };

    Plotly.react("gauge", [trace], layout, chartConfig);
}

// Display demographic information
function renderMetadata(metadata) {
    const panel = d3.select("#sample-metadata");

    panel.html("");

    const fieldLabels = {
        id: "Subject ID",
        ethnicity: "Ethnicity",
        gender: "Gender",
        age: "Age",
        location: "Location",
        bbtype: "Belly Button Type",
        wfreq: "Weekly Washing Frequency"
    };

    Object.entries(metadata).forEach(([key, value]) => {
        const row = panel.append("div")
            .attr("class", "metadata-row");

        row.append("strong")
            .text(fieldLabels[key] || key);

        row.append("div")
            .text(value ?? "Not available");
    });

    // Optional KPI cards for the redesigned HTML
    const sample = dataset.samples.find(
        item => String(item.id) === String(metadata.id)
    );

    if (sample) {
        d3.select("#kpi-diversity")
            .text(new Set(sample.otu_ids).size);

        d3.select("#kpi-abundance")
            .text(d3.sum(sample.sample_values)
                .toLocaleString());

        d3.select("#kpi-washing")
            .text(metadata.wfreq ?? "N/A");
    }
}

init();


   

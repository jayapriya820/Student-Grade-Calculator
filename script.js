
// DEFAULT GRADING SCHEME
const defaultScheme = {
    passMark: 35,
    bands: [
        { min: 90, grade: "A+", points: 10 },
        { min: 80, grade: "A", points: 9 },
        { min: 70, grade: "B+", points: 8 },
        { min: 60, grade: "B", points: 7 },
        { min: 50, grade: "C", points: 6 },
        { min: 35, grade: "D", points: 5 },
        { min: 0, grade: "F", points: 0 }
    ]
};

let scheme = loadScheme();
let currentResult = null;
let editingId = null;

// LOAD SAVED GRADING SCHEME
function loadScheme() {
    try {
        const saved = JSON.parse(localStorage.getItem("grades:scheme"));

        if (
            saved &&
            Array.isArray(saved.bands) &&
            saved.bands.length > 0
        ) {
            return saved;
        }
    } catch (error) {
        console.error("Could not load grading scheme:", error);
    }

    return JSON.parse(JSON.stringify(defaultScheme));
}

// SAVE GRADING SCHEME
function saveScheme() {
    const passMark = Number(
        document.getElementById("passMark").value
    );

    const rows = document.querySelectorAll("#gradeBandBody tr");
    const bands = [];
    const errors = [];
    const minimums = new Set();

    if (!Number.isFinite(passMark) || passMark < 0 || passMark > 100) {
        errors.push("Pass mark must be between 0 and 100.");
    }

    if (rows.length === 0) {
        errors.push("Add at least one grade band.");
    }

    rows.forEach((row, index) => {
        const inputs = row.querySelectorAll("input");

        const minText = inputs[0].value.trim();
        const grade = inputs[1].value.trim();
        const pointsText = inputs[2].value.trim();

        const min = Number(minText);
        const points = Number(pointsText);

        if (
            minText === "" ||
            pointsText === "" ||
            !grade ||
            !Number.isFinite(min) ||
            !Number.isFinite(points) ||
            min < 0 ||
            min > 100 ||
            points < 0 ||
            points > 10
        ) {
            errors.push("Invalid information in grade band " + (index + 1) + ".");
            return;
        }

        if (minimums.has(min)) {
            errors.push("Duplicate minimum percentage: " + min + ".");
            return;
        }

        minimums.add(min);

        bands.push({
            min: min,
            grade: grade,
            points: points
        });
    });

    if (!minimums.has(0)) {
        errors.push("A grade band with minimum percentage 0 is required.");
    }

    if (errors.length > 0) {
        document.getElementById("schemeMessage").textContent =
            errors.join("\n");
        document.getElementById("schemeMessage").className = "error";
        return;
    }

    bands.sort((a, b) => b.min - a.min);

    scheme = {
        passMark: passMark,
        bands: bands
    };

    localStorage.setItem("grades:scheme", JSON.stringify(scheme));

    document.getElementById("schemeMessage").textContent =
        "Grading scheme saved successfully.";

    document.getElementById("schemeMessage").className = "message";

    currentResult = null;
}

// DISPLAY GRADING SCHEME
function displayScheme() {
    document.getElementById("passMark").value = scheme.passMark;

    const tbody = document.getElementById("gradeBandBody");
    tbody.innerHTML = "";

    scheme.bands.forEach(band => {
        addGradeBand(band);
    });
}

// ADD GRADE BAND
function addGradeBand(band = null) {
    const tbody = document.getElementById("gradeBandBody");

    const row = tbody.insertRow();

    row.innerHTML = `
        <td>
            <input type="number" min="0" max="100" step="0.01"
                placeholder="Minimum %"
                value="${band ? band.min : ""}">
        </td>
        <td>
            <input type="text" placeholder="Grade"
                value="${band ? escapeHTML(band.grade) : ""}">
        </td>
        <td>
            <input type="number" min="0" max="10" step="0.01"
                placeholder="Points"
                value="${band ? band.points : ""}">
        </td>
        <td>
            <button class="delete-btn"
                onclick="removeGradeBand(this)">✕</button>
        </td>
    `;
}

// REMOVE GRADE BAND
function removeGradeBand(button) {
    button.closest("tr").remove();
}

// RESET GRADING SCHEME
function resetScheme() {
    if (!confirm("Reset the grading scheme to default settings?")) {
        return;
    }

    scheme = JSON.parse(JSON.stringify(defaultScheme));

    localStorage.setItem("grades:scheme", JSON.stringify(scheme));

    displayScheme();

    document.getElementById("schemeMessage").textContent =
        "Default grading scheme restored.";

    document.getElementById("schemeMessage").className = "message";

    currentResult = null;
}

// SAFE HTML TEXT FOR INPUT VALUES
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

// FIND GRADE
function getGrade(percentage) {
    const band = scheme.bands
        .slice()
        .sort((a, b) => b.min - a.min)
        .find(item => percentage >= item.min);

    return band || {
        grade: "F",
        points: 0
    };
}

// ADD SUBJECT
function addSubject() {
    const tbody = document.getElementById("subjectBody");

    if (tbody.rows.length >= 15) {
        showErrors(["Maximum 15 subjects allowed."]);
        return;
    }

    const row = tbody.insertRow();

    row.innerHTML = `
        <td><input type="text" placeholder="Subject name"></td>
        <td><input type="number" min="0" step="any" placeholder="Marks"></td>
        <td><input type="number" min="0.01" step="any" value="100"></td>
        <td><input type="number" min="0.01" step="any" value="4"></td>
        <td>
            <button class="delete-btn"
                onclick="removeSubject(this)">✕</button>
        </td>
    `;
}

// REMOVE SUBJECT
function removeSubject(button) {
    const tbody = document.getElementById("subjectBody");

    if (tbody.rows.length <= 1) {
        showErrors(["At least one subject is required."]);
        return;
    }

    button.closest("tr").remove();
    clearErrors();
}

// SHOW VALIDATION ERRORS
function showErrors(errors) {
    document.getElementById("error").textContent =
        errors.join("\n");

    document.getElementById("errorCount").textContent =
        "Total errors: " + errors.length;

    document.getElementById("errorCount").style.color = "#d32f2f";
}

// CLEAR VALIDATION ERRORS
function clearErrors() {
    document.getElementById("error").textContent = "";
    document.getElementById("errorCount").textContent = "";
}

// CALCULATE STUDENT GRADE
function calculateGrade() {
    clearErrors();

    // SAVE CURRENT GRADING SETTINGS BEFORE CALCULATION
    saveScheme();

    const name = document.getElementById("studentName").value.trim();
    const roll = document.getElementById("rollNumber").value.trim();
    const cls = document.getElementById("studentClass").value.trim();
    const school = document.getElementById("schoolName").value.trim();

    const rows = document.querySelectorAll("#subjectBody tr");
    const errors = [];

    if (!name) errors.push("Student name is required.");
    if (!roll) errors.push("Roll number is required.");
    if (!cls) errors.push("Class is required.");
    if (!school) errors.push("School / College name is required.");

    if (rows.length < 1 || rows.length > 15) {
        errors.push("Enter between 1 and 15 subjects.");
    }

    const subjects = [];
    const subjectNames = new Set();

    rows.forEach((row, index) => {
        const inputs = row.querySelectorAll("input");

        const subjectName = inputs[0].value.trim();
        const marksText = inputs[1].value.trim();
        const maxText = inputs[2].value.trim();
        const creditText = inputs[3].value.trim();

        const marks = Number(marksText);
        const max = Number(maxText);
        const credit = Number(creditText);

        const rowNumber = index + 1;

        if (!subjectName) {
            errors.push("Subject " + rowNumber + ": Subject name is required.");
        } else {
            const key = subjectName.toLowerCase();

            if (subjectNames.has(key)) {
                errors.push("Subject " + rowNumber + ": Duplicate subject name.");
            }

            subjectNames.add(key);
        }

        if (marksText === "" || !Number.isFinite(marks)) {
            errors.push("Subject " + rowNumber + ": Enter valid marks.");
        } else if (marks < 0) {
            errors.push("Subject " + rowNumber + ": Marks cannot be negative.");
        }

        if (maxText === "" || !Number.isFinite(max) || max <= 0) {
            errors.push("Subject " + rowNumber + ": Maximum marks must be greater than zero.");
        }

        if (creditText === "" || !Number.isFinite(credit) || credit <= 0) {
            errors.push("Subject " + rowNumber + ": Credit must be greater than zero.");
        }

        if (
            marksText !== "" &&
            maxText !== "" &&
            Number.isFinite(marks) &&
            Number.isFinite(max) &&
            marks > max
        ) {
            errors.push("Subject " + rowNumber + ": Marks cannot exceed maximum marks.");
        }

        if (
            subjectName &&
            marksText !== "" &&
            maxText !== "" &&
            creditText !== "" &&
            Number.isFinite(marks) &&
            Number.isFinite(max) &&
            Number.isFinite(credit) &&
            marks >= 0 &&
            max > 0 &&
            credit > 0 &&
            marks <= max
        ) {
            subjects.push({
                name: subjectName,
                marks: marks,
                max: max,
                credit: credit
            });
        }
    });

    if (errors.length > 0) {
        showErrors(errors);
        currentResult = null;
        return;
    }

    // CALCULATIONS
    const total = subjects.reduce(
        (sum, subject) => sum + subject.marks, 0
    );

    const maxTotal = subjects.reduce(
        (sum, subject) => sum + subject.max, 0
    );

    const totalCredits = subjects.reduce(
        (sum, subject) => sum + subject.credit, 0
    );

    // CREDIT-WEIGHTED PERCENTAGE
    const weighted = subjects.reduce(
        (sum, subject) =>
            sum + (subject.marks / subject.max) * subject.credit,
        0
    ) / totalCredits * 100;

    const percentage = Number(weighted.toFixed(2));

    let weightedPoints = 0;

    subjects.forEach(subject => {
        const subjectPercentage = (subject.marks / subject.max) * 100;
        const gradeInfo = getGrade(subjectPercentage);

        subject.percentage = Number(subjectPercentage.toFixed(2));
        subject.grade = gradeInfo.grade;
        subject.points = gradeInfo.points;
        subject.result =
            subjectPercentage >= scheme.passMark ? "Pass" : "Fail";

        weightedPoints += gradeInfo.points * subject.credit;
    });

    const gpa = Number((weightedPoints / totalCredits).toFixed(2));

    const overallGrade = getGrade(percentage).grade;

    const overallPass = subjects.every(
        subject => subject.result === "Pass"
    );

    // BEST AND WEAKEST SUBJECT
    const sortedSubjects = [...subjects].sort(
        (a, b) => b.percentage - a.percentage
    );

    const bestSubject = sortedSubjects[0];
    const weakSubject = sortedSubjects[sortedSubjects.length - 1];

    let improvement;

    if (weakSubject.result === "Fail") {
        improvement =
            "Focus on " + weakSubject.name +
            ". You need at least " + scheme.passMark +
            "% to pass this subject.";
    } else if (weakSubject.percentage < 60) {
        improvement =
            "Practice more in " + weakSubject.name +
            " to improve your performance.";
    } else {
        improvement =
            "Good performance! Continue revising " +
            weakSubject.name + " to achieve an even higher grade.";
    }

    // RANKING
    const ranking = calculateRanking(total);

    // STORE RESULT
    currentResult = {
        name,
        roll,
        cls,
        school,
        subjects,
        total,
        maxTotal,
        percentage,
        gpa,
        overallGrade,
        overallPass,
        bestSubject: bestSubject.name,
        weakSubject: weakSubject.name,
        improvement,
        rank: ranking.rank,
        classAverage: ranking.average
    };

    // DISPLAY REPORT DETAILS
    document.getElementById("reportSchool").textContent = school;
    document.getElementById("reportName").textContent = name;
    document.getElementById("reportRoll").textContent = roll;
    document.getElementById("reportClass").textContent = cls;

    document.getElementById("total").textContent =
        total + " / " + maxTotal;

    document.getElementById("percentage").textContent =
        percentage.toFixed(2) + "%";

    document.getElementById("grade").textContent = overallGrade;
    document.getElementById("gpa").textContent = gpa.toFixed(2);

    const status = document.getElementById("status");

    status.textContent = overallPass
        ? "Overall Result: PASS ✓"
        : "Overall Result: FAIL ✗";

    status.className = overallPass ? "success" : "error";

    // SUBJECT-WISE TABLE
    const resultBody = document.getElementById("resultBody");
    resultBody.innerHTML = "";

    subjects.forEach(subject => {
        const row = document.createElement("tr");

        const values = [
            subject.name,
            subject.marks + " / " + subject.max,
            subject.percentage.toFixed(2) + "%",
            subject.grade,
            subject.result
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        resultBody.appendChild(row);
    });

    // PERFORMANCE ANALYSIS
    document.getElementById("bestSubject").textContent =
        bestSubject.name + " (" + bestSubject.percentage.toFixed(2) + "%)";

    document.getElementById("weakSubject").textContent =
        weakSubject.name + " (" + weakSubject.percentage.toFixed(2) + "%)";

    document.getElementById("improvement").textContent = improvement;

    // RANKING DISPLAY
    document.getElementById("rank").textContent =
        ranking.rank === null ? "Not provided" :
        ranking.rank + " out of " + ranking.count;

    document.getElementById("classAverage").textContent =
        ranking.average === null ? "Not provided" :
        ranking.average.toFixed(2);

    // TOTAL IN WORDS
    document.getElementById("totalWords").textContent =
        numberToWords(total) + " out of " + numberToWords(maxTotal);

    clearErrors();

    document.getElementById("resultSection").scrollIntoView({
        behavior: "smooth"
    });
}

// CLASS RANKING
function calculateRanking(studentTotal) {
    const text = document.getElementById("classTotals").value.trim();

    if (!text) {
        return {
            rank: null,
            average: null,
            count: 0
        };
    }

    const parts = text.split(/[\s,;]+/).filter(Boolean);
    const totals = parts.map(Number);

    const valid = totals.every(value =>
        Number.isFinite(value) && value >= 0
    );

    if (!valid || totals.length === 0) {
        showErrors(["Ranking mode: Enter valid non-negative class totals."]);
        return {
            rank: null,
            average: null,
            count: 0
        };
    }

    // The class list must include the current student's total.
    const hasStudent = totals.some(
        value => Math.abs(value - studentTotal) < 0.000001
    );

    if (!hasStudent) {
        return {
            rank: null,
            average: null,
            count: totals.length
        };
    }

    const rank = totals.filter(
        value => value > studentTotal
    ).length + 1;

    const average = totals.reduce(
        (sum, value) => sum + value, 0
    ) / totals.length;

    return {
        rank,
        average,
        count: totals.length
    };
}

// NUMBER TO WORDS
function numberToWords(number) {
    const ones = [
        "Zero", "One", "Two", "Three", "Four",
        "Five", "Six", "Seven", "Eight", "Nine",
        "Ten", "Eleven", "Twelve", "Thirteen",
        "Fourteen", "Fifteen", "Sixteen",
        "Seventeen", "Eighteen", "Nineteen"
    ];

    const tens = [
        "", "", "Twenty", "Thirty", "Forty",
        "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"
    ];

    function convert(value) {
        if (value < 20) return ones[value];

        if (value < 100) {
            return tens[Math.floor(value / 10)] +
                (value % 10 ? " " + ones[value % 10] : "");
        }

        if (value < 1000) {
            return ones[Math.floor(value / 100)] +
                " Hundred" +
                (value % 100 ? " and " + convert(value % 100) : "");
        }

        if (value < 1000000) {
            return convert(Math.floor(value / 1000)) +
                " Thousand" +
                (value % 1000 ? " " + convert(value % 1000) : "");
        }

        if (value < 1000000000) {
            return convert(Math.floor(value / 1000000)) +
                " Million" +
                (value % 1000000 ? " " + convert(value % 1000000) : "");
        }

        return String(value);
    }

    const whole = Math.floor(number);
    const decimal = Math.round((number - whole) * 100);

    let result = convert(whole);

    if (decimal > 0) {
        result += " and " + convert(decimal) + " Paise";
    }

    return result;
}

// GET SAVED STUDENTS
function getStudents() {
    try {
        const students = JSON.parse(
            localStorage.getItem("grades:students") || "[]"
        );

        return Array.isArray(students) ? students : [];
    } catch (error) {
        return [];
    }
}

// SAVE RESULT
function saveResult() {
    if (!currentResult) {
        alert("Please calculate the grade first.");
        return;
    }

    const students = getStudents();

    const record = {
        id: editingId || Date.now(),
        ...currentResult,
        totals: {
            total: currentResult.total,
            percentage: currentResult.percentage,
            gpa: currentResult.gpa,
            grade: currentResult.overallGrade,
            pass: currentResult.overallPass
        },
        savedAt: new Date().toLocaleString()
    };

    const existingIndex = students.findIndex(
        student => student.id === record.id
    );

    if (existingIndex >= 0) {
        students[existingIndex] = record;
    } else {
        students.push(record);
    }

    localStorage.setItem(
        "grades:students",
        JSON.stringify(students)
    );

    editingId = record.id;

    displayRecords();

    alert(
        existingIndex >= 0
            ? "Student record updated successfully!"
            : "Student result saved successfully!"
    );
}

// DISPLAY SAVED RECORDS
function displayRecords() {
    const students = getStudents();

    const container = document.getElementById("savedRecords");
    container.innerHTML = "";

    if (students.length === 0) {
        container.textContent = "No saved records yet.";
        return;
    }

    students.forEach(student => {
        const div = document.createElement("div");
        div.className = "record";

        const info = document.createElement("span");

        const percentage = student.percentage ??
            student.totals?.percentage ?? 0;

        info.textContent =
            student.name + " | " +
            student.roll + " | " +
            Number(percentage).toFixed(2) + "%";

        const actions = document.createElement("div");

        const viewButton = document.createElement("button");
        viewButton.textContent = "View / Edit";

        viewButton.onclick = function () {
            loadStudent(student.id);
        };

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-record-btn";

        deleteButton.onclick = function () {
            deleteStudent(student.id);
        };

        actions.appendChild(viewButton);
        actions.appendChild(deleteButton);

        div.appendChild(info);
        div.appendChild(actions);

        container.appendChild(div);
    });
}

// LOAD STUDENT FOR EDITING
function loadStudent(id) {
    const students = getStudents();

    const student = students.find(
        item => item.id === id
    );

    if (!student) {
        alert("Student record not found.");
        return;
    }

    document.getElementById("studentName").value = student.name || "";
    document.getElementById("rollNumber").value = student.roll || "";
    document.getElementById("studentClass").value = student.cls || "";
    document.getElementById("schoolName").value = student.school || "";

    const tbody = document.getElementById("subjectBody");
    tbody.innerHTML = "";

    student.subjects.forEach(subject => {
        const row = tbody.insertRow();

        const values = [
            subject.name,
            subject.marks,
            subject.max,
            subject.credit
        ];

        values.forEach(value => {
            const cell = row.insertCell();
            const input = document.createElement("input");

            input.value = value;

            cell.appendChild(input);
        });

        const action = row.insertCell();

        const removeButton = document.createElement("button");
        removeButton.className = "delete-btn";
        removeButton.textContent = "✕";
        removeButton.onclick = function () {
            removeSubject(this);
        };

        action.appendChild(removeButton);
    });

    if (student.rank !== null && student.rank !== undefined) {
        // Ranking input is intentionally not saved with names.
        // The user can paste class totals again if needed.
    }

    editingId = student.id;

    currentResult = null;
    clearErrors();

    document.getElementById("studentName").scrollIntoView({
        behavior: "smooth"
    });

    alert("Student details loaded. Edit the details and calculate again.");
}

// DELETE STUDENT RECORD
function deleteStudent(id) {
    if (!confirm("Are you sure you want to delete this student's saved marks?")) {
        return;
    }

    let students = getStudents();

    students = students.filter(
        student => student.id !== id
    );

    localStorage.setItem(
        "grades:students",
        JSON.stringify(students)
    );

    if (editingId === id) {
        editingId = null;
        currentResult = null;
    }

    displayRecords();

    alert("Student record deleted successfully.");
}

// INITIALIZE WEBSITE
function initialize() {
    displayScheme();

    const tbody = document.getElementById("subjectBody");

    // Start with one empty subject row
    addSubject();

    displayRecords();
}

initialize();

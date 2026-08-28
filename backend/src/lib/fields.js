export const APP_FIELDS = [
  { key: "student_name", label: "Student Name", required: true },
  { key: "father_name", label: "Father Name" },
  { key: "mother_name", label: "Mother Name" },
  { key: "register_number", label: "Register Number" },
  { key: "roll_number", label: "Roll Number" },
  { key: "dob", label: "Date of Birth" },
  { key: "gender", label: "Gender" },
  { key: "department", label: "Department" },
  { key: "course", label: "Course" },
  { key: "academic_year", label: "Year" },
  { key: "contact_number", label: "Contact Number" },
  { key: "address", label: "Address" },
  { key: "attendance", label: "Attendance" },
  { key: "institution_name", label: "Institution" },
];

export const FIELD_SYNONYMS = {
  student_name: ["studentname", "name", "candidatename", "studentfullname", "student"],
  father_name: ["fathername", "father", "fathersname", "so", "guardianname"],
  mother_name: ["mothername", "mother", "mothersname"],
  register_number: ["registernumber", "regno", "registrationnumber", "regnumber", "registerno"],
  roll_number: ["rollnumber", "rollno", "roll"],
  dob: ["dob", "dateofbirth", "birthdate"],
  gender: ["gender", "sex"],
  department: ["department", "dept", "branch"],
  course: ["course", "programme", "program", "degree"],
  academic_year: ["year", "academicyear", "class", "yearofstudy"],
  contact_number: ["contactnumber", "phone", "mobile", "mobilenumber", "phonenumber", "contact"],
  address: ["address", "residentialaddress", "homeaddress"],
  attendance: ["attendance", "attendancepercentage", "attendancepercent"],
  institution_name: ["institution", "institutionname", "college", "school", "collegename", "schoolname"],
};

export function norm(s) {
  return String(s ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function autoMapColumns(headers) {
  const mapping = {};
  for (const f of APP_FIELDS) {
    const synonyms = FIELD_SYNONYMS[f.key] || [f.key];
    const match = headers.find((h) => synonyms.includes(norm(h)) || norm(h) === norm(f.key));
    if (match) mapping[f.key] = match;
  }
  return mapping;
}

export function fmtDateValue(v) {
  if (v == null || v === "") return "";
  if (v instanceof Date && !isNaN(v)) {
    return v.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  }
  if (typeof v === "string") {
    const m = v.trim().match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
    if (m) {
      let [, a, b, y] = m;
      if (y.length === 2) y = "20" + y;
      const dt = new Date(+y, +b - 1, +a);
      if (!isNaN(dt)) return dt.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
    }
    return v;
  }
  return String(v);
}

export function studentValueFromRow(rowData, mapping, appKey, settings) {
  if (appKey === "institution_name") {
    const mapped = mapping.institution_name;
    if (mapped && rowData[mapped] != null && String(rowData[mapped]).trim() !== "") return rowData[mapped];
    return settings?.institution_name || "";
  }
  const col = mapping[appKey];
  if (!col) return "";
  let v = rowData[col];
  if (appKey === "dob") return fmtDateValue(v);
  if (appKey === "attendance" && typeof v === "number") return v <= 1 ? (v * 100).toFixed(0) + "%" : v + "%";
  return v == null ? "" : String(v);
}

export function missingRequiredFields(template, rowData, mapping, settings) {
  const required = JSON.parse(template.required_fields || "[]");
  const missing = [];
  for (const k of required) {
    const val = studentValueFromRow(rowData, mapping, k, settings);
    if (!val) missing.push(k);
  }
  return missing;
}

export function fieldLabel(key) {
  return APP_FIELDS.find((f) => f.key === key)?.label || key;
}

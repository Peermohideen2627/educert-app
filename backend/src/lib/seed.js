import db from "./db.js";

const BUILTIN_TEMPLATES = [
  {
    id: "bonafide",
    name: "Bonafide Certificate",
    description: "Confirms the student is a bonafide student of the institution.",
    required_fields: ["student_name", "register_number", "institution_name"],
    cert_code: "BON",
    body: `This is to certify that Mr./Ms. {{student_name}}, S/O / D/O {{father_name}}, bearing Register Number {{register_number}}, is a bonafide student of {{institution_name}}, studying {{course}} in the {{department}} department during the academic year {{academic_year}}.

Date of Birth: {{dob}}

This certificate is issued upon request for official purposes.`,
  },
  {
    id: "attendance",
    name: "Attendance Certificate",
    description: "Certifies the student's attendance percentage for the year.",
    required_fields: ["student_name", "register_number", "attendance"],
    cert_code: "ATT",
    body: `This is to certify that {{student_name}}, bearing Register Number {{register_number}}, a student of {{department}}, {{course}}, has secured {{attendance}} attendance during the academic year {{academic_year}} at {{institution_name}}.`,
  },
  {
    id: "study",
    name: "Study Certificate",
    description: "Confirms the period and course of study.",
    required_fields: ["student_name", "register_number", "course"],
    cert_code: "STU",
    body: `This is to certify that {{student_name}}, S/O / D/O {{father_name}}, Register Number {{register_number}}, has studied {{course}} in the {{department}} department at {{institution_name}} during the academic year {{academic_year}}.`,
  },
  {
    id: "course_completion",
    name: "Course Completion Certificate",
    description: "Confirms successful completion of the course.",
    required_fields: ["student_name", "course"],
    cert_code: "CC",
    body: `This is to certify that {{student_name}}, Register Number {{register_number}}, has successfully completed the course {{course}} in the {{department}} department at {{institution_name}}.`,
  },
  {
    id: "conduct",
    name: "Conduct Certificate",
    description: "Confirms satisfactory conduct during the course of study.",
    required_fields: ["student_name"],
    cert_code: "CON",
    body: `This is to certify that {{student_name}}, S/O / D/O {{father_name}}, Register Number {{register_number}}, was a student of {{department}} at {{institution_name}} and, to the best of our knowledge, their conduct and character during this period were satisfactory.`,
  },
  {
    id: "participation",
    name: "Participation Certificate",
    description: "Certifies participation in an institutional event or activity.",
    required_fields: ["student_name"],
    cert_code: "PAR",
    body: `This is to certify that {{student_name}}, {{department}}, {{course}}, has actively participated in the event / activity conducted at {{institution_name}}.`,
  },
];

export function seedTemplates() {
  const insert = db.prepare(`
    INSERT OR IGNORE INTO templates (id, name, description, body, required_fields, is_builtin, cert_code)
    VALUES (@id, @name, @description, @body, @required_fields, 1, @cert_code)
  `);
  const tx = db.transaction((rows) => {
    for (const t of rows) {
      insert.run({ ...t, required_fields: JSON.stringify(t.required_fields) });
    }
  });
  tx(BUILTIN_TEMPLATES);
}

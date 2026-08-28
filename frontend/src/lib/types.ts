export interface AppField {
  key: string;
  label: string;
  required?: boolean;
}

export const APP_FIELDS: AppField[] = [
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

export function fieldLabel(key: string) {
  return APP_FIELDS.find((f) => f.key === key)?.label || key;
}

export interface Batch {
  id: number;
  name: string;
  source_filename: string;
  columns: string[];
  mapping: Record<string, string>;
  student_count: number;
  created_at: string;
}

export interface Student {
  id: number;
  [key: string]: any;
}

export interface Template {
  id: string;
  name: string;
  description: string;
  body: string;
  required_fields: string[];
  is_builtin: boolean;
  cert_code: string;
}

export interface Settings {
  institution_name: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  principal_name: string;
  authorized_name: string;
  cert_prefix: string;
  logo_data: string | null;
  principal_sig_data: string | null;
  seal_data: string | null;
}

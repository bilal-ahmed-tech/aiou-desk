/**
 * AIOU programmes, transcribed from the AIOU "Admissions Autumn 2026" advertisement.
 *
 * RULES
 *  - A programme `code` is saved in the database. NEVER change or reuse an existing code.
 *    If AIOU renames a programme, change only its `name` / `fullName`.
 *  - To add a programme, add a new entry with a new code. To retire one, keep it here
 *    (old admissions still need it) and set `retired: true`.
 *  - Durations are only filled in where the advertisement printed them. Where it did not,
 *    `durationYears` is null and the enrolment form asks for the number of semesters.
 *  - Campuses: in the Face-to-Face lists a star in the advertisement points to a footnote.
 *    One star in the BS (FA/FSc) list means Islamabad, Lahore and Karachi only. Two stars,
 *    and a single star in the other Face-to-Face lists, mean all 14 campuses. Programmes
 *    without a star have no campus list in the advertisement, so `campuses` is left out.
 *  - Check this file against the official prospectus before relying on it.
 */

import { CAMPUSES, type CampusCode } from "@/data/campuses";

const ALL_CAMPUSES: readonly CampusCode[] = CAMPUSES.map((campus) => campus.code);
const ISLAMABAD_LAHORE_KARACHI: readonly CampusCode[] = ["islamabad", "lahore", "karachi"];

export type ProgrammeLevel =
  "matric" | "intermediate" | "associate" | "bs" | "bba" | "bed" | "pgd" | "certificate";

export type DeliveryMode = "odl" | "face_to_face";

export interface ProgrammeGroup {
  code: string;
  /** The heading used in the advertisement. */
  label: string;
  level: ProgrammeLevel;
  mode: DeliveryMode;
  /** Printed duration in years, or null when the advertisement did not print one. */
  durationYears: number | null;
}

export interface Programme {
  code: string;
  groupCode: ProgrammeGroupCode;
  /** Name inside its group, for example "Computer Sciences". */
  name: string;
  /** Complete name for lists, vouchers and the database copy, for example "BS (HSSC) Arabic". */
  fullName: string;
  /** Campuses the advertisement lists for this programme. Missing means it does not say. */
  campuses?: readonly CampusCode[];
  retired?: boolean;
}

export const PROGRAMME_GROUPS = [
  { code: "matric", label: "Matric Programmes", level: "matric", mode: "odl", durationYears: null },
  {
    code: "intermediate",
    label: "Intermediate Programmes",
    level: "intermediate",
    mode: "odl",
    durationYears: null,
  },
  {
    code: "associate-general",
    label: "Associate Degree Programmes (General), Duration 2 Years",
    level: "associate",
    mode: "odl",
    durationYears: 2,
  },
  {
    code: "associate-subject",
    label: "Associate Degree Programmes (Subject), Duration 2 Years",
    level: "associate",
    mode: "odl",
    durationYears: 2,
  },
  {
    code: "bs-hssc",
    label: "BS Programmes (HSSC Based), Duration 4 Years",
    level: "bs",
    mode: "odl",
    durationYears: 4,
  },
  {
    code: "bs-ba-bsc",
    label: "BS Programmes (BA/BSc Based), Duration 2.5 Years",
    level: "bs",
    mode: "odl",
    durationYears: 2.5,
  },
  {
    code: "bs-ad",
    label: "BS Programmes (AD Based), Duration 2 Years",
    level: "bs",
    mode: "odl",
    durationYears: 2,
  },
  { code: "bba", label: "BBA Programmes", level: "bba", mode: "odl", durationYears: null },
  {
    code: "bed-bs-ma-msc",
    label: "BEd (BS/MA/MSc Based)",
    level: "bed",
    mode: "odl",
    durationYears: 1.5,
  },
  {
    code: "bed-ade",
    label: "BEd (ADE Based), Duration 2 Years",
    level: "bed",
    mode: "odl",
    durationYears: 2,
  },
  {
    code: "bed-ba-bsc-ad",
    label: "BEd (BA/BSc/AD Based), Duration 2.5 Years",
    level: "bed",
    mode: "odl",
    durationYears: 2.5,
  },
  {
    code: "bed-hssc",
    label: "BEd (HSSC Based), Duration 4 Years",
    level: "bed",
    mode: "odl",
    durationYears: 4,
  },
  { code: "pgd", label: "Post Graduate Diplomas", level: "pgd", mode: "odl", durationYears: null },
  {
    code: "certificates",
    label: "Certificate/Diplomas",
    level: "certificate",
    mode: "odl",
    durationYears: null,
  },
  {
    code: "f2f-bs-bsc",
    label: "BS Programmes (BSc Based), Duration 2.5 Years, Face to Face",
    level: "bs",
    mode: "face_to_face",
    durationYears: 2.5,
  },
  {
    code: "f2f-bs-ads",
    label: "BS Programmes (ADS Based), Duration 2 Years, Face to Face",
    level: "bs",
    mode: "face_to_face",
    durationYears: 2,
  },
  {
    code: "f2f-pgd-certificate",
    label: "Post Graduate Diploma / Certificate, Face to Face",
    level: "pgd",
    mode: "face_to_face",
    durationYears: null,
  },
  {
    code: "f2f-associate",
    label: "Associate Degree Programmes, Face to Face",
    level: "associate",
    mode: "face_to_face",
    durationYears: null,
  },
  {
    code: "f2f-bs-fsc",
    label: "BS Programmes (FA/FSc Based), Duration 4 Years, Face to Face",
    level: "bs",
    mode: "face_to_face",
    durationYears: 4,
  },
] as const satisfies readonly Omit<ProgrammeGroup, never>[];

export type ProgrammeGroupCode = (typeof PROGRAMME_GROUPS)[number]["code"];

export const PROGRAMMES = [
  {
    code: "matric-general",
    groupCode: "matric",
    name: "Matric (General)",
    fullName: "Matric (General)",
  },
  {
    code: "matric-science",
    groupCode: "matric",
    name: "Matric (Science)",
    fullName: "Matric (Science)",
  },
  {
    code: "matric-dars-e-nizami",
    groupCode: "matric",
    name: "Matric (Dars-e-Nizami)",
    fullName: "Matric (Dars-e-Nizami)",
  },
  {
    code: "matric-open-courses",
    groupCode: "matric",
    name: "Matric (Open Courses)",
    fullName: "Matric (Open Courses)",
  },
  {
    code: "intermediate-fa-general",
    groupCode: "intermediate",
    name: "FA (General)",
    fullName: "FA (General)",
  },
  {
    code: "intermediate-fa-dars-e-nizami",
    groupCode: "intermediate",
    name: "FA (Dars-e-Nizami)",
    fullName: "FA (Dars-e-Nizami)",
  },
  { code: "intermediate-i-com", groupCode: "intermediate", name: "I.Com", fullName: "I.Com" },
  {
    code: "intermediate-fa-open-courses",
    groupCode: "intermediate",
    name: "FA (Open Courses)",
    fullName: "FA (Open Courses)",
  },
  {
    code: "intermediate-fsc-pre-medical-pre-engineering",
    groupCode: "intermediate",
    name: "FSc (Pre-Medical/Pre-Engineering)",
    fullName: "FSc (Pre-Medical/Pre-Engineering)",
  },
  {
    code: "associate-general-degree-in-arts-ba-general",
    groupCode: "associate-general",
    name: "Associate Degree in Arts (BA General)",
    fullName: "Associate Degree in Arts (BA General)",
  },
  {
    code: "associate-general-degree-in-commerce-bcom",
    groupCode: "associate-general",
    name: "Associate Degree in Commerce (BCom)",
    fullName: "Associate Degree in Commerce (BCom)",
  },
  {
    code: "associate-general-ba-open-courses",
    groupCode: "associate-general",
    name: "BA Open Courses",
    fullName: "BA Open Courses",
  },
  {
    code: "associate-general-bs-open-courses",
    groupCode: "associate-general",
    name: "BS Open Courses",
    fullName: "BS Open Courses",
  },
  {
    code: "associate-subject-arabic",
    groupCode: "associate-subject",
    name: "Arabic",
    fullName: "Associate Degree in Arabic",
  },
  {
    code: "associate-subject-business-administration",
    groupCode: "associate-subject",
    name: "Business Administration",
    fullName: "Associate Degree in Business Administration",
  },
  {
    code: "associate-subject-e-commerce",
    groupCode: "associate-subject",
    name: "E-Commerce",
    fullName: "Associate Degree in E-Commerce",
  },
  {
    code: "associate-subject-english",
    groupCode: "associate-subject",
    name: "English",
    fullName: "Associate Degree in English",
  },
  {
    code: "associate-subject-education",
    groupCode: "associate-subject",
    name: "Education",
    fullName: "Associate Degree in Education",
  },
  {
    code: "associate-subject-economics",
    groupCode: "associate-subject",
    name: "Economics",
    fullName: "Associate Degree in Economics",
  },
  {
    code: "associate-subject-gender-and-women-studies",
    groupCode: "associate-subject",
    name: "Gender & Women Studies",
    fullName: "Associate Degree in Gender & Women Studies",
  },
  {
    code: "associate-subject-instructional-design-and-technology",
    groupCode: "associate-subject",
    name: "Instructional Design & Technology",
    fullName: "Associate Degree in Instructional Design & Technology",
  },
  {
    code: "associate-subject-history",
    groupCode: "associate-subject",
    name: "History",
    fullName: "Associate Degree in History",
  },
  {
    code: "associate-subject-international-relations",
    groupCode: "associate-subject",
    name: "International Relations",
    fullName: "Associate Degree in International Relations",
  },
  {
    code: "associate-subject-library-and-information-sciences",
    groupCode: "associate-subject",
    name: "Library and Information Sciences",
    fullName: "Associate Degree in Library and Information Sciences",
  },
  {
    code: "associate-subject-mass-communication",
    groupCode: "associate-subject",
    name: "Mass Communication",
    fullName: "Associate Degree in Mass Communication",
  },
  {
    code: "associate-subject-pakistan-studies",
    groupCode: "associate-subject",
    name: "Pakistan Studies",
    fullName: "Associate Degree in Pakistan Studies",
  },
  {
    code: "associate-subject-political-science",
    groupCode: "associate-subject",
    name: "Political Science",
    fullName: "Associate Degree in Political Science",
  },
  {
    code: "associate-subject-psychology",
    groupCode: "associate-subject",
    name: "Psychology",
    fullName: "Associate Degree in Psychology",
  },
  {
    code: "associate-subject-sociology",
    groupCode: "associate-subject",
    name: "Sociology",
    fullName: "Associate Degree in Sociology",
  },
  {
    code: "associate-subject-urdu",
    groupCode: "associate-subject",
    name: "Urdu",
    fullName: "Associate Degree in Urdu",
  },
  { code: "bs-hssc-arabic", groupCode: "bs-hssc", name: "Arabic", fullName: "BS (HSSC) Arabic" },
  {
    code: "bs-hssc-islamic-studies-dars-e-nizami",
    groupCode: "bs-hssc",
    name: "Islamic Studies (Dars-e-Nizami)",
    fullName: "BS (HSSC) Islamic Studies (Dars-e-Nizami)",
  },
  {
    code: "bs-hssc-islamic-studies-interfaith-studies",
    groupCode: "bs-hssc",
    name: "Islamic Studies (Interfaith Studies)",
    fullName: "BS (HSSC) Islamic Studies (Interfaith Studies)",
  },
  {
    code: "bs-hssc-islamic-studies-seerat-studies",
    groupCode: "bs-hssc",
    name: "Islamic Studies (Seerat Studies)",
    fullName: "BS (HSSC) Islamic Studies (Seerat Studies)",
  },
  {
    code: "bs-hssc-accounting-and-finance",
    groupCode: "bs-hssc",
    name: "Accounting & Finance",
    fullName: "BS (HSSC) Accounting & Finance",
  },
  { code: "bs-hssc-english", groupCode: "bs-hssc", name: "English", fullName: "BS (HSSC) English" },
  {
    code: "bs-hssc-international-relations",
    groupCode: "bs-hssc",
    name: "International Relations",
    fullName: "BS (HSSC) International Relations",
  },
  {
    code: "bs-hssc-pakistan-studies",
    groupCode: "bs-hssc",
    name: "Pakistan Studies",
    fullName: "BS (HSSC) Pakistan Studies",
  },
  {
    code: "bs-hssc-agricultural-extension",
    groupCode: "bs-hssc",
    name: "Agricultural Extension",
    fullName: "BS (HSSC) Agricultural Extension",
  },
  {
    code: "bs-hssc-political-science",
    groupCode: "bs-hssc",
    name: "Political Science",
    fullName: "BS (HSSC) Political Science",
  },
  {
    code: "bs-hssc-computer-sciences",
    groupCode: "bs-hssc",
    name: "Computer Sciences (AI & Data Science)",
    fullName: "BS (HSSC) Computer Sciences (AI & Data Science)",
  },
  {
    code: "bs-hssc-instructional-design-and-technology",
    groupCode: "bs-hssc",
    name: "Instructional Design & Technology",
    fullName: "BS (HSSC) Instructional Design & Technology",
  },
  {
    code: "bs-hssc-islamic-studies-general",
    groupCode: "bs-hssc",
    name: "Islamic Studies (General)",
    fullName: "BS (HSSC) Islamic Studies (General)",
  },
  {
    code: "bs-hssc-islamic-studies-hadith-and-hadith-science",
    groupCode: "bs-hssc",
    name: "Islamic Studies (Hadith & Hadith Science)",
    fullName: "BS (HSSC) Islamic Studies (Hadith & Hadith Science)",
  },
  {
    code: "bs-hssc-islamic-studies-islamic-law-and-jurisprudence",
    groupCode: "bs-hssc",
    name: "Islamic Studies (Islamic Law and Jurisprudence)",
    fullName: "BS (HSSC) Islamic Studies (Islamic Law and Jurisprudence)",
  },
  {
    code: "bs-hssc-islamic-studies-quran-and-tafseer",
    groupCode: "bs-hssc",
    name: "Islamic Studies (Quran and Tafseer)",
    fullName: "BS (HSSC) Islamic Studies (Quran and Tafseer)",
  },
  {
    code: "bs-hssc-early-childhood-care-and-education",
    groupCode: "bs-hssc",
    name: "Early Childhood Care & Education",
    fullName: "BS (HSSC) Early Childhood Care & Education",
  },
  {
    code: "bs-hssc-gender-and-women-studies",
    groupCode: "bs-hssc",
    name: "Gender & Women Studies",
    fullName: "BS (HSSC) Gender & Women Studies",
  },
  {
    code: "bs-hssc-library-and-information-sciences",
    groupCode: "bs-hssc",
    name: "Library and Information Sciences",
    fullName: "BS (HSSC) Library and Information Sciences",
  },
  {
    code: "bs-hssc-sociology",
    groupCode: "bs-hssc",
    name: "Sociology",
    fullName: "BS (HSSC) Sociology",
  },
  {
    code: "bs-hssc-rural-development",
    groupCode: "bs-hssc",
    name: "Rural Development",
    fullName: "BS (HSSC) Rural Development",
  },
  {
    code: "bs-hssc-psychology",
    groupCode: "bs-hssc",
    name: "Psychology",
    fullName: "BS (HSSC) Psychology",
  },
  {
    code: "bs-hssc-islamic-finance",
    groupCode: "bs-hssc",
    name: "Islamic Finance",
    fullName: "BS (HSSC) Islamic Finance",
  },
  {
    code: "bs-hssc-economics",
    groupCode: "bs-hssc",
    name: "Economics",
    fullName: "BS (HSSC) Economics",
  },
  { code: "bs-hssc-history", groupCode: "bs-hssc", name: "History", fullName: "BS (HSSC) History" },
  {
    code: "bs-hssc-mass-communication",
    groupCode: "bs-hssc",
    name: "Mass Communication",
    fullName: "BS (HSSC) Mass Communication",
  },
  { code: "bs-hssc-urdu", groupCode: "bs-hssc", name: "Urdu", fullName: "BS (HSSC) Urdu" },
  {
    code: "bs-hssc-environmental-studies",
    groupCode: "bs-hssc",
    name: "Environmental Studies",
    fullName: "BS (HSSC) Environmental Studies",
  },
  {
    code: "bs-hssc-e-commerce",
    groupCode: "bs-hssc",
    name: "E-Commerce",
    fullName: "BS (HSSC) E-Commerce",
  },
  {
    code: "bs-ba-bsc-arabic",
    groupCode: "bs-ba-bsc",
    name: "Arabic",
    fullName: "BS (BA/BSc) Arabic",
  },
  {
    code: "bs-ba-bsc-islamic-studies-dars-e-nizami",
    groupCode: "bs-ba-bsc",
    name: "Islamic Studies (Dars-e-Nizami)",
    fullName: "BS (BA/BSc) Islamic Studies (Dars-e-Nizami)",
  },
  {
    code: "bs-ba-bsc-islamic-studies-interfaith-studies",
    groupCode: "bs-ba-bsc",
    name: "Islamic Studies (Interfaith Studies)",
    fullName: "BS (BA/BSc) Islamic Studies (Interfaith Studies)",
  },
  {
    code: "bs-ba-bsc-islamic-studies-seerat-studies",
    groupCode: "bs-ba-bsc",
    name: "Islamic Studies (Seerat Studies)",
    fullName: "BS (BA/BSc) Islamic Studies (Seerat Studies)",
  },
  {
    code: "bs-ba-bsc-accounting-and-finance",
    groupCode: "bs-ba-bsc",
    name: "Accounting & Finance",
    fullName: "BS (BA/BSc) Accounting & Finance",
  },
  {
    code: "bs-ba-bsc-gender-and-women-studies",
    groupCode: "bs-ba-bsc",
    name: "Gender & Women Studies",
    fullName: "BS (BA/BSc) Gender & Women Studies",
  },
  {
    code: "bs-ba-bsc-instructional-design-and-technology",
    groupCode: "bs-ba-bsc",
    name: "Instructional Design & Technology",
    fullName: "BS (BA/BSc) Instructional Design & Technology",
  },
  {
    code: "bs-ba-bsc-pakistan-studies",
    groupCode: "bs-ba-bsc",
    name: "Pakistan Studies",
    fullName: "BS (BA/BSc) Pakistan Studies",
  },
  {
    code: "bs-ba-bsc-islamic-studies-general",
    groupCode: "bs-ba-bsc",
    name: "Islamic Studies (General)",
    fullName: "BS (BA/BSc) Islamic Studies (General)",
  },
  {
    code: "bs-ba-bsc-islamic-studies-hadith-and-hadith-science",
    groupCode: "bs-ba-bsc",
    name: "Islamic Studies (Hadith & Hadith Science)",
    fullName: "BS (BA/BSc) Islamic Studies (Hadith & Hadith Science)",
  },
  {
    code: "bs-ba-bsc-islamic-studies-islamic-law-and-jurisprudence",
    groupCode: "bs-ba-bsc",
    name: "Islamic Studies (Islamic Law and Jurisprudence)",
    fullName: "BS (BA/BSc) Islamic Studies (Islamic Law and Jurisprudence)",
  },
  {
    code: "bs-ba-bsc-islamic-studies-quran-and-tafseer",
    groupCode: "bs-ba-bsc",
    name: "Islamic Studies (Quran and Tafseer)",
    fullName: "BS (BA/BSc) Islamic Studies (Quran and Tafseer)",
  },
  {
    code: "bs-ba-bsc-economics",
    groupCode: "bs-ba-bsc",
    name: "Economics",
    fullName: "BS (BA/BSc) Economics",
  },
  {
    code: "bs-ba-bsc-history",
    groupCode: "bs-ba-bsc",
    name: "History",
    fullName: "BS (BA/BSc) History",
  },
  {
    code: "bs-ba-bsc-library-and-information-sciences",
    groupCode: "bs-ba-bsc",
    name: "Library and Information Sciences",
    fullName: "BS (BA/BSc) Library and Information Sciences",
  },
  {
    code: "bs-ba-bsc-sociology",
    groupCode: "bs-ba-bsc",
    name: "Sociology",
    fullName: "BS (BA/BSc) Sociology",
  },
  {
    code: "bs-ba-bsc-islamic-finance",
    groupCode: "bs-ba-bsc",
    name: "Islamic Finance",
    fullName: "BS (BA/BSc) Islamic Finance",
  },
  {
    code: "bs-ba-bsc-english",
    groupCode: "bs-ba-bsc",
    name: "English",
    fullName: "BS (BA/BSc) English",
  },
  {
    code: "bs-ba-bsc-international-relations",
    groupCode: "bs-ba-bsc",
    name: "International Relations",
    fullName: "BS (BA/BSc) International Relations",
  },
  {
    code: "bs-ba-bsc-mass-communication",
    groupCode: "bs-ba-bsc",
    name: "Mass Communication",
    fullName: "BS (BA/BSc) Mass Communication",
  },
  { code: "bs-ba-bsc-urdu", groupCode: "bs-ba-bsc", name: "Urdu", fullName: "BS (BA/BSc) Urdu" },
  { code: "bs-ad-arabic", groupCode: "bs-ad", name: "Arabic", fullName: "BS (AD) Arabic" },
  {
    code: "bs-ad-islamic-studies-dars-e-nizami",
    groupCode: "bs-ad",
    name: "Islamic Studies (Dars-e-Nizami)",
    fullName: "BS (AD) Islamic Studies (Dars-e-Nizami)",
  },
  {
    code: "bs-ad-islamic-studies-interfaith-studies",
    groupCode: "bs-ad",
    name: "Islamic Studies (Interfaith Studies)",
    fullName: "BS (AD) Islamic Studies (Interfaith Studies)",
  },
  {
    code: "bs-ad-islamic-studies-seerat-studies",
    groupCode: "bs-ad",
    name: "Islamic Studies (Seerat Studies)",
    fullName: "BS (AD) Islamic Studies (Seerat Studies)",
  },
  {
    code: "bs-ad-accounting-and-finance",
    groupCode: "bs-ad",
    name: "Accounting & Finance",
    fullName: "BS (AD) Accounting & Finance",
  },
  {
    code: "bs-ad-gender-and-women-studies",
    groupCode: "bs-ad",
    name: "Gender & Women Studies",
    fullName: "BS (AD) Gender & Women Studies",
  },
  {
    code: "bs-ad-library-and-information-sciences",
    groupCode: "bs-ad",
    name: "Library and Information Sciences",
    fullName: "BS (AD) Library and Information Sciences",
  },
  {
    code: "bs-ad-islamic-studies-general",
    groupCode: "bs-ad",
    name: "Islamic Studies (General)",
    fullName: "BS (AD) Islamic Studies (General)",
  },
  {
    code: "bs-ad-islamic-studies-hadith-and-hadith-science",
    groupCode: "bs-ad",
    name: "Islamic Studies (Hadith & Hadith Science)",
    fullName: "BS (AD) Islamic Studies (Hadith & Hadith Science)",
  },
  {
    code: "bs-ad-islamic-studies-islamic-law-and-jurisprudence",
    groupCode: "bs-ad",
    name: "Islamic Studies (Islamic Law and Jurisprudence)",
    fullName: "BS (AD) Islamic Studies (Islamic Law and Jurisprudence)",
  },
  {
    code: "bs-ad-islamic-studies-quran-and-tafseer",
    groupCode: "bs-ad",
    name: "Islamic Studies (Quran and Tafseer)",
    fullName: "BS (AD) Islamic Studies (Quran and Tafseer)",
  },
  { code: "bs-ad-economics", groupCode: "bs-ad", name: "Economics", fullName: "BS (AD) Economics" },
  { code: "bs-ad-history", groupCode: "bs-ad", name: "History", fullName: "BS (AD) History" },
  {
    code: "bs-ad-pakistan-studies",
    groupCode: "bs-ad",
    name: "Pakistan Studies",
    fullName: "BS (AD) Pakistan Studies",
  },
  {
    code: "bs-ad-islamic-finance",
    groupCode: "bs-ad",
    name: "Islamic Finance",
    fullName: "BS (AD) Islamic Finance",
  },
  { code: "bs-ad-english", groupCode: "bs-ad", name: "English", fullName: "BS (AD) English" },
  {
    code: "bs-ad-international-relations",
    groupCode: "bs-ad",
    name: "International Relations",
    fullName: "BS (AD) International Relations",
  },
  { code: "bs-ad-sociology", groupCode: "bs-ad", name: "Sociology", fullName: "BS (AD) Sociology" },
  { code: "bs-ad-urdu", groupCode: "bs-ad", name: "Urdu", fullName: "BS (AD) Urdu" },
  {
    code: "bba-hssc-based",
    groupCode: "bba",
    name: "BBA (HSSC Based)",
    fullName: "BBA (HSSC Based)",
  },
  {
    code: "bba-ba-bsc-based",
    groupCode: "bba",
    name: "BBA (BA/BSc Based)",
    fullName: "BBA (BA/BSc Based)",
  },
  { code: "bba-ad-based", groupCode: "bba", name: "BBA (AD Based)", fullName: "BBA (AD Based)" },
  {
    code: "bed-bs-ma-msc-1-5-years",
    groupCode: "bed-bs-ma-msc",
    name: "BEd (1.5 Years)",
    fullName: "BEd (1.5 Years)",
  },
  {
    code: "bed-bs-ma-msc-1-5-years-special-education",
    groupCode: "bed-bs-ma-msc",
    name: "BEd (1.5 Years) Special Education",
    fullName: "BEd (1.5 Years) Special Education",
  },
  {
    code: "bed-ade-distance-and-non-formal-education",
    groupCode: "bed-ade",
    name: "Distance & Non Formal Education",
    fullName: "BEd (ADE) Distance & Non Formal Education",
  },
  {
    code: "bed-ade-elementary-teacher-education",
    groupCode: "bed-ade",
    name: "Elementary Teacher Education",
    fullName: "BEd (ADE) Elementary Teacher Education",
  },
  {
    code: "bed-ade-school-leadership-and-management",
    groupCode: "bed-ade",
    name: "School Leadership & Management",
    fullName: "BEd (ADE) School Leadership & Management",
  },
  {
    code: "bed-ade-science-education",
    groupCode: "bed-ade",
    name: "Science Education",
    fullName: "BEd (ADE) Science Education",
  },
  {
    code: "bed-ade-secondary-teacher-education",
    groupCode: "bed-ade",
    name: "Secondary Teacher Education",
    fullName: "BEd (ADE) Secondary Teacher Education",
  },
  {
    code: "bed-ba-bsc-ad-elementary-teacher-education",
    groupCode: "bed-ba-bsc-ad",
    name: "Elementary Teacher Education",
    fullName: "BEd (BA/BSc/AD) Elementary Teacher Education",
  },
  {
    code: "bed-ba-bsc-ad-science-education",
    groupCode: "bed-ba-bsc-ad",
    name: "Science Education",
    fullName: "BEd (BA/BSc/AD) Science Education",
  },
  {
    code: "bed-ba-bsc-ad-special-education",
    groupCode: "bed-ba-bsc-ad",
    name: "Special Education",
    fullName: "BEd (BA/BSc/AD) Special Education",
  },
  {
    code: "bed-hssc-distance-and-non-formal-education",
    groupCode: "bed-hssc",
    name: "Distance & Non Formal Education",
    fullName: "BEd (HSSC) Distance & Non Formal Education",
  },
  {
    code: "bed-hssc-elementary-teacher-education",
    groupCode: "bed-hssc",
    name: "Elementary Teacher Education",
    fullName: "BEd (HSSC) Elementary Teacher Education",
  },
  {
    code: "bed-hssc-school-leadership-and-management",
    groupCode: "bed-hssc",
    name: "School Leadership & Management",
    fullName: "BEd (HSSC) School Leadership & Management",
  },
  {
    code: "bed-hssc-secondary-teacher-education",
    groupCode: "bed-hssc",
    name: "Secondary Teacher Education",
    fullName: "BEd (HSSC) Secondary Teacher Education",
  },
  {
    code: "bed-hssc-special-education",
    groupCode: "bed-hssc",
    name: "Special Education",
    fullName: "BEd (HSSC) Special Education",
  },
  {
    code: "bed-hssc-science-education-fsc-a-level-based",
    groupCode: "bed-hssc",
    name: "Science Education (FSc/A level Based)",
    fullName: "BEd (HSSC) Science Education (FSc/A level Based)",
  },
  { code: "pgd-criminology", groupCode: "pgd", name: "Criminology", fullName: "PGD Criminology" },
  {
    code: "pgd-early-childhood-education",
    groupCode: "pgd",
    name: "Early Childhood Education",
    fullName: "PGD Early Childhood Education",
  },
  {
    code: "pgd-educational-leadership-and-management-elm",
    groupCode: "pgd",
    name: "Educational Leadership and Management (ELM)",
    fullName: "PGD Educational Leadership and Management (ELM)",
  },
  {
    code: "pgd-educational-planning-and-management-epm",
    groupCode: "pgd",
    name: "Educational Planning & Management (EPM)",
    fullName: "PGD Educational Planning & Management (EPM)",
  },
  {
    code: "pgd-entrepreneurship",
    groupCode: "pgd",
    name: "Entrepreneurship",
    fullName: "PGD Entrepreneurship",
  },
  {
    code: "pgd-entrepreneurship-in-early-childhood-care-and-education",
    groupCode: "pgd",
    name: "Entrepreneurship in Early Childhood Care & Education",
    fullName: "PGD Entrepreneurship in Early Childhood Care & Education",
  },
  {
    code: "pgd-gender-and-women-studies",
    groupCode: "pgd",
    name: "Gender & Women Studies",
    fullName: "PGD Gender & Women Studies",
  },
  {
    code: "pgd-human-resource-management",
    groupCode: "pgd",
    name: "Human Resource Management",
    fullName: "PGD Human Resource Management",
  },
  {
    code: "pgd-international-financial-reporting-standards-ifrs",
    groupCode: "pgd",
    name: "International Financial Reporting Standards (IFRS)",
    fullName: "PGD International Financial Reporting Standards (IFRS)",
  },
  {
    code: "pgd-population-and-development",
    groupCode: "pgd",
    name: "Population and Development",
    fullName: "PGD Population and Development",
  },
  {
    code: "pgd-supply-chain-management",
    groupCode: "pgd",
    name: "Supply Chain Management",
    fullName: "PGD Supply Chain Management",
  },
  {
    code: "pgd-teaching-of-english-as-a-foreign-language-tefl",
    groupCode: "pgd",
    name: "Teaching of English as a Foreign Language (TEFL)",
    fullName: "PGD Teaching of English as a Foreign Language (TEFL)",
  },
  {
    code: "pgd-sustainable-environmental-design",
    groupCode: "pgd",
    name: "Sustainable Environmental Design",
    fullName: "PGD Sustainable Environmental Design",
  },
  {
    code: "pgd-public-health-and-nutrition",
    groupCode: "pgd",
    name: "Public Health and Nutrition",
    fullName: "PGD Public Health and Nutrition",
  },
  {
    code: "pgd-environment-health-and-safety",
    groupCode: "pgd",
    name: "Environment Health & Safety",
    fullName: "PGD Environment Health & Safety",
  },
  {
    code: "certificates-al-lisanul-arabi",
    groupCode: "certificates",
    name: "Al Lisanul Arabi",
    fullName: "Al Lisanul Arabi",
  },
  {
    code: "certificates-arabi-bol-chaal",
    groupCode: "certificates",
    name: "Arabi Bol Chaal",
    fullName: "Arabi Bol Chaal",
  },
  {
    code: "certificates-arabic-certificate-course",
    groupCode: "certificates",
    name: "Arabic Certificate Course",
    fullName: "Arabic Certificate Course",
  },
  { code: "certificates-attc", groupCode: "certificates", name: "ATTC", fullName: "ATTC" },
  {
    code: "certificates-certificate-iftaa",
    groupCode: "certificates",
    name: "Certificate IFTAA",
    fullName: "Certificate IFTAA",
  },
  {
    code: "certificates-lughat-ul-quran",
    groupCode: "certificates",
    name: "Lughat ul Quran",
    fullName: "Lughat ul Quran",
  },
  {
    code: "certificates-certificate-imam-and-khateeb",
    groupCode: "certificates",
    name: "Certificate Imam & Khateeb",
    fullName: "Certificate Imam & Khateeb",
  },
  {
    code: "certificates-certificate-in-tajweed-ul-quran",
    groupCode: "certificates",
    name: "Certificate in Tajweed ul Quran",
    fullName: "Certificate in Tajweed ul Quran",
  },
  {
    code: "certificates-certificate-in-literacy-and-non-formal-education",
    groupCode: "certificates",
    name: "Certificate in Literacy & Non Formal Education",
    fullName: "Certificate in Literacy & Non Formal Education",
  },
  {
    code: "certificates-entrepreneurship-in-early-childhood-education",
    groupCode: "certificates",
    name: "Entrepreneurship in Early Childhood Education",
    fullName: "Entrepreneurship in Early Childhood Education",
  },
  {
    code: "certificates-certificate-in-librarianship",
    groupCode: "certificates",
    name: "Certificate in Librarianship",
    fullName: "Certificate in Librarianship",
  },
  {
    code: "certificates-special-education",
    groupCode: "certificates",
    name: "Special Education",
    fullName: "Special Education",
  },
  {
    code: "certificates-hearing-impairment",
    groupCode: "certificates",
    name: "Hearing Impairment",
    fullName: "Hearing Impairment",
  },
  {
    code: "certificates-intellectual-disability",
    groupCode: "certificates",
    name: "Intellectual Disability",
    fullName: "Intellectual Disability",
  },
  {
    code: "certificates-physical-and-health-impairment",
    groupCode: "certificates",
    name: "Physical & Health Impairment",
    fullName: "Physical & Health Impairment",
  },
  {
    code: "certificates-visual-impairment",
    groupCode: "certificates",
    name: "Visual Impairment",
    fullName: "Visual Impairment",
  },
  {
    code: "certificates-e-commerce-skills-and-online-courses",
    groupCode: "certificates",
    name: "E-Commerce Skills & Online Courses",
    fullName: "E-Commerce Skills & Online Courses",
  },
  {
    code: "certificates-organic-kitchen-gardening",
    groupCode: "certificates",
    name: "Organic Kitchen Gardening",
    fullName: "Organic Kitchen Gardening",
  },
  {
    code: "certificates-diploma-in-islamic-law-and-jurisprudence",
    groupCode: "certificates",
    name: "Diploma in Islamic Law and Jurisprudence",
    fullName: "Diploma in Islamic Law and Jurisprudence",
  },
  {
    code: "certificates-diploma-islamic-finance",
    groupCode: "certificates",
    name: "Diploma Islamic Finance",
    fullName: "Diploma Islamic Finance",
  },
  {
    code: "certificates-diploma-in-literacy-and-non-formal-education",
    groupCode: "certificates",
    name: "Diploma in Literacy & Non Formal Education",
    fullName: "Diploma in Literacy & Non Formal Education",
  },
  {
    code: "certificates-diploma-in-library-and-information-sciences",
    groupCode: "certificates",
    name: "Diploma in Library and Information Sciences",
    fullName: "Diploma in Library and Information Sciences",
  },
  {
    code: "f2f-bs-bsc-chemistry",
    groupCode: "f2f-bs-bsc",
    name: "Chemistry",
    fullName: "BS (BSc, Face to Face) Chemistry",
  },
  {
    code: "f2f-bs-bsc-human-nutrition-and-dietetics",
    groupCode: "f2f-bs-bsc",
    name: "Human Nutrition & Dietetics",
    fullName: "BS (BSc, Face to Face) Human Nutrition & Dietetics",
  },
  {
    code: "f2f-bs-bsc-mathematics",
    groupCode: "f2f-bs-bsc",
    name: "Mathematics",
    fullName: "BS (BSc, Face to Face) Mathematics",
  },
  {
    code: "f2f-bs-bsc-physics",
    groupCode: "f2f-bs-bsc",
    name: "Physics",
    fullName: "BS (BSc, Face to Face) Physics",
  },
  {
    code: "f2f-bs-bsc-statistics",
    groupCode: "f2f-bs-bsc",
    name: "Statistics",
    fullName: "BS (BSc, Face to Face) Statistics",
    campuses: ALL_CAMPUSES,
  },
  {
    code: "f2f-bs-ads-biochemistry",
    groupCode: "f2f-bs-ads",
    name: "Biochemistry",
    fullName: "BS (ADS, Face to Face) Biochemistry",
  },
  {
    code: "f2f-bs-ads-botany",
    groupCode: "f2f-bs-ads",
    name: "Botany",
    fullName: "BS (ADS, Face to Face) Botany",
  },
  {
    code: "f2f-bs-ads-chemistry",
    groupCode: "f2f-bs-ads",
    name: "Chemistry",
    fullName: "BS (ADS, Face to Face) Chemistry",
  },
  {
    code: "f2f-bs-ads-mathematics",
    groupCode: "f2f-bs-ads",
    name: "Mathematics",
    fullName: "BS (ADS, Face to Face) Mathematics",
  },
  {
    code: "f2f-bs-ads-microbiology",
    groupCode: "f2f-bs-ads",
    name: "Microbiology",
    fullName: "BS (ADS, Face to Face) Microbiology",
  },
  {
    code: "f2f-bs-ads-physics",
    groupCode: "f2f-bs-ads",
    name: "Physics",
    fullName: "BS (ADS, Face to Face) Physics",
  },
  {
    code: "f2f-bs-ads-statistics",
    groupCode: "f2f-bs-ads",
    name: "Statistics",
    fullName: "BS (ADS, Face to Face) Statistics",
    campuses: ALL_CAMPUSES,
  },
  {
    code: "f2f-pgd-certificate-pgd-data-science",
    groupCode: "f2f-pgd-certificate",
    name: "PGD Data Science",
    fullName: "PGD Data Science",
  },
  {
    code: "f2f-pgd-certificate-certificate-in-autocad-civil",
    groupCode: "f2f-pgd-certificate",
    name: "Certificate in AutoCAD (Civil)",
    fullName: "Certificate in AutoCAD (Civil)",
  },
  {
    code: "f2f-associate-botany",
    groupCode: "f2f-associate",
    name: "Botany",
    fullName: "Associate Degree (Face to Face) Botany",
  },
  {
    code: "f2f-associate-chemistry",
    groupCode: "f2f-associate",
    name: "Chemistry",
    fullName: "Associate Degree (Face to Face) Chemistry",
  },
  {
    code: "f2f-associate-data-analytics",
    groupCode: "f2f-associate",
    name: "Data Analytics",
    fullName: "Associate Degree (Face to Face) Data Analytics",
    campuses: ALL_CAMPUSES,
  },
  {
    code: "f2f-associate-human-nutrition-and-dietetics",
    groupCode: "f2f-associate",
    name: "Human Nutrition and Dietetics",
    fullName: "Associate Degree (Face to Face) Human Nutrition and Dietetics",
  },
  {
    code: "f2f-associate-mathematics",
    groupCode: "f2f-associate",
    name: "Mathematics",
    fullName: "Associate Degree (Face to Face) Mathematics",
  },
  {
    code: "f2f-associate-physics",
    groupCode: "f2f-associate",
    name: "Physics",
    fullName: "Associate Degree (Face to Face) Physics",
  },
  {
    code: "f2f-associate-statistics",
    groupCode: "f2f-associate",
    name: "Statistics",
    fullName: "Associate Degree (Face to Face) Statistics",
    campuses: ALL_CAMPUSES,
  },
  {
    code: "f2f-bs-fsc-biochemistry",
    groupCode: "f2f-bs-fsc",
    name: "Biochemistry",
    fullName: "BS (FA/FSc, Face to Face) Biochemistry",
  },
  {
    code: "f2f-bs-fsc-botany",
    groupCode: "f2f-bs-fsc",
    name: "Botany",
    fullName: "BS (FA/FSc, Face to Face) Botany",
  },
  {
    code: "f2f-bs-fsc-chemistry",
    groupCode: "f2f-bs-fsc",
    name: "Chemistry",
    fullName: "BS (FA/FSc, Face to Face) Chemistry",
  },
  {
    code: "f2f-bs-fsc-computer-sciences",
    groupCode: "f2f-bs-fsc",
    name: "Computer Sciences (AI, CyberSecurity, Data Science, IT & Software Engineering)",
    fullName:
      "BS (FA/FSc, Face to Face) Computer Sciences (AI, CyberSecurity, Data Science, IT & Software Engineering)",
    campuses: ISLAMABAD_LAHORE_KARACHI,
  },
  {
    code: "f2f-bs-fsc-data-analytics",
    groupCode: "f2f-bs-fsc",
    name: "Data Analytics",
    fullName: "BS (FA/FSc, Face to Face) Data Analytics",
    campuses: ALL_CAMPUSES,
  },
  {
    code: "f2f-bs-fsc-human-nutrition-and-dietetics",
    groupCode: "f2f-bs-fsc",
    name: "Human Nutrition & Dietetics",
    fullName: "BS (FA/FSc, Face to Face) Human Nutrition & Dietetics",
  },
  {
    code: "f2f-bs-fsc-health-and-physical-education",
    groupCode: "f2f-bs-fsc",
    name: "Health & Physical Education",
    fullName: "BS (FA/FSc, Face to Face) Health & Physical Education",
  },
  {
    code: "f2f-bs-fsc-mathematics",
    groupCode: "f2f-bs-fsc",
    name: "Mathematics",
    fullName: "BS (FA/FSc, Face to Face) Mathematics",
    campuses: ISLAMABAD_LAHORE_KARACHI,
  },
  {
    code: "f2f-bs-fsc-microbiology",
    groupCode: "f2f-bs-fsc",
    name: "Microbiology",
    fullName: "BS (FA/FSc, Face to Face) Microbiology",
  },
  {
    code: "f2f-bs-fsc-physics-data-science-minor",
    groupCode: "f2f-bs-fsc",
    name: "Physics (Data Science Minor)",
    fullName: "BS (FA/FSc, Face to Face) Physics (Data Science Minor)",
  },
  {
    code: "f2f-bs-fsc-physics",
    groupCode: "f2f-bs-fsc",
    name: "Physics",
    fullName: "BS (FA/FSc, Face to Face) Physics",
  },
  {
    code: "f2f-bs-fsc-statistics",
    groupCode: "f2f-bs-fsc",
    name: "Statistics",
    fullName: "BS (FA/FSc, Face to Face) Statistics",
    campuses: ALL_CAMPUSES,
  },
  {
    code: "f2f-bs-fsc-statistics-data-science",
    groupCode: "f2f-bs-fsc",
    name: "Statistics (Data Science)",
    fullName: "BS (FA/FSc, Face to Face) Statistics (Data Science)",
    campuses: ALL_CAMPUSES,
  },
  {
    code: "f2f-bs-fsc-bsc-hons-agriculture",
    groupCode: "f2f-bs-fsc",
    name: "BSc (Hons) Agriculture",
    fullName: "BS (FA/FSc, Face to Face) BSc (Hons) Agriculture",
  },
] as const satisfies readonly Programme[];

export type ProgrammeCode = (typeof PROGRAMMES)[number]["code"];

const GROUPS_BY_CODE: ReadonlyMap<string, ProgrammeGroup> = new Map(
  PROGRAMME_GROUPS.map((group) => [group.code, group]),
);
const PROGRAMMES_BY_CODE: ReadonlyMap<string, Programme> = new Map(
  PROGRAMMES.map((programme) => [programme.code, programme]),
);

export function getProgrammeGroup(code: string): ProgrammeGroup | undefined {
  return GROUPS_BY_CODE.get(code);
}

/** Matric and FSc run one fee a year (Year 1, Year 2). Every other programme runs two semesters a year. */
export type TermsPerYear = 1 | 2;

export function termsPerYearFor(programmeCode: string): TermsPerYear {
  const programme = PROGRAMMES_BY_CODE.get(programmeCode);
  const level = programme === undefined ? undefined : GROUPS_BY_CODE.get(programme.groupCode)?.level;
  return level === "matric" || level === "intermediate" ? 1 : 2;
}

export function getProgramme(code: string): Programme | undefined {
  return PROGRAMMES_BY_CODE.get(code);
}

export function programmesInGroup(groupCode: string): Programme[] {
  return PROGRAMMES.filter((programme) => programme.groupCode === groupCode);
}

/** The campuses the advertisement lists for a programme, or null when it does not say. */
export function listedCampuses(programme: Programme): readonly CampusCode[] | null {
  return programme.campuses ?? null;
}

/**
 * Semesters to pre-fill in the enrolment form: two per printed year of duration
 * (4 years = 8, 2.5 years = 5). Null when the duration was not printed.
 */
export function defaultSemesters(programme: Programme): number | null {
  const years = getProgrammeGroup(programme.groupCode)?.durationYears;
  return years === undefined || years === null ? null : Math.round(years * 2);
}

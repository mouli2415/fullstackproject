import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient, type ApplicationStatus } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Starting seed...");

  // ── 1. Admin user ──────────────────────────────────────────────────────────
  const adminEmail = "admin@placement.edu";
  const adminPasswordHash = await bcrypt.hash("Admin@123456", 12);
  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: { email: adminEmail, passwordHash: adminPasswordHash, role: "ADMIN" },
  });
  console.log("✅ Admin user:", admin.email);

  // ── 2. Skills ──────────────────────────────────────────────────────────────
  const skillNames = [
    "DSA", "Java", "Python", "C++", "JavaScript", "TypeScript",
    "React", "Node.js", "SQL", "MongoDB", "AWS", "Git",
    "Machine Learning", "System Design", "DBMS", "OS", "CN",
    "Spring Boot", "Docker", "REST APIs",
  ];
  const skillMap: Record<string, number> = {};
  for (const name of skillNames) {
    const skill = await prisma.skill.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    skillMap[name] = skill.id;
  }
  console.log("✅ Skills seeded:", skillNames.length);

  // ── 3. Companies ───────────────────────────────────────────────────────────
  const companies = [
    { name: "TCS", industry: "IT Services", location: "Pan India", website: "https://www.tcs.com", description: "Tata Consultancy Services – India's largest IT company.", hrContact: "Priya Sharma", hrEmail: "campus@tcs.com" },
    { name: "Infosys", industry: "IT Services", location: "Bangalore", website: "https://www.infosys.com", description: "Global leader in next-generation digital services.", hrContact: "Rahul Verma", hrEmail: "campus@infosys.com" },
    { name: "Wipro", industry: "IT Services", location: "Bangalore", website: "https://www.wipro.com", description: "Leading global IT, consulting and business process services company.", hrContact: "Anjali Singh", hrEmail: "campus@wipro.com" },
    { name: "Microsoft", industry: "Technology", location: "Hyderabad", website: "https://www.microsoft.com", description: "Technology company enabling digital transformation.", hrContact: "Arjun Nair", hrEmail: "campus@microsoft.com" },
    { name: "Google", industry: "Technology", location: "Bangalore", website: "https://careers.google.com", description: "World's leading search engine and technology company.", hrContact: "Nisha Patel", hrEmail: "campus@google.com" },
    { name: "Amazon", industry: "E-Commerce / Cloud", location: "Hyderabad", website: "https://www.amazon.jobs", description: "Global e-commerce and cloud computing giant.", hrContact: "Kiran Reddy", hrEmail: "campus@amazon.com" },
    { name: "Accenture", industry: "Consulting", location: "Pan India", website: "https://www.accenture.com", description: "Global professional services company in strategy, consulting, and technology.", hrContact: "Deepak Gupta", hrEmail: "campus@accenture.com" },
    { name: "Capgemini", industry: "IT Consulting", location: "Mumbai", website: "https://www.capgemini.com", description: "Leading provider of consulting, technology, and outsourcing services.", hrContact: "Meera Joshi", hrEmail: "campus@capgemini.com" },
    { name: "Cognizant", industry: "IT Services", location: "Chennai", website: "https://www.cognizant.com", description: "Multinational technology company providing IT services.", hrContact: "Suresh Kumar", hrEmail: "campus@cognizant.com" },
    { name: "HCL Technologies", industry: "IT Services", location: "Noida", website: "https://www.hcltech.com", description: "Global technology company with 60K+ employees.", hrContact: "Pooja Mehta", hrEmail: "campus@hcltech.com" },
  ];
  const companyMap: Record<string, number> = {};
  for (const c of companies) {
    const co = await prisma.company.upsert({
      where: { name: c.name },
      update: {},
      create: { ...c, status: "active" },
    });
    companyMap[c.name] = co.id;
  }
  console.log("✅ Companies seeded:", companies.length);

  // ── 4. Recruitment Drives ─────────────────────────────────────────────────
  const now = new Date();
  const future = (days: number) => new Date(now.getTime() + days * 86_400_000);
  const past = (days: number) => new Date(now.getTime() - days * 86_400_000);

  const drives = [
    {
      companyId: companyMap["TCS"],
      jobRole: "System Engineer",
      jobType: "Full-time",
      workMode: "Hybrid",
      minCgpa: 6.0,
      maxActiveBacklogs: 0,
      ctcLpa: 7.0,
      location: "Pan India",
      eligibleBranches: ["CSE", "IT", "ECE", "EEE", "ME"],
      eligibleGradYears: [2025, 2026],
      openDate: past(10),
      lastDate: future(20),
      driveDate: future(30),
      vacancies: 150,
      status: "ACTIVE",
      details: "TCS is hiring System Engineers for digital projects. Strong programming skills required.",
    },
    {
      companyId: companyMap["Infosys"],
      jobRole: "Systems Engineer",
      jobType: "Full-time",
      workMode: "On-site",
      minCgpa: 6.5,
      maxActiveBacklogs: 0,
      ctcLpa: 6.5,
      location: "Bangalore",
      eligibleBranches: ["CSE", "IT", "ECE"],
      eligibleGradYears: [2025, 2026],
      openDate: past(5),
      lastDate: future(15),
      driveDate: future(25),
      vacancies: 100,
      status: "ACTIVE",
      details: "Join Infosys as a Systems Engineer. Work on cutting-edge enterprise applications.",
    },
    {
      companyId: companyMap["Wipro"],
      jobRole: "Project Engineer",
      jobType: "Full-time",
      workMode: "Hybrid",
      minCgpa: 6.0,
      maxActiveBacklogs: 1,
      ctcLpa: 6.5,
      location: "Bangalore",
      eligibleBranches: ["CSE", "IT", "ECE", "EEE"],
      eligibleGradYears: [2025, 2026],
      openDate: past(3),
      lastDate: future(25),
      driveDate: future(35),
      vacancies: 80,
      status: "ACTIVE",
      details: "Wipro is looking for Project Engineers with strong problem-solving abilities.",
    },
    {
      companyId: companyMap["Microsoft"],
      jobRole: "Software Development Engineer",
      jobType: "Full-time",
      workMode: "Hybrid",
      minCgpa: 8.0,
      maxActiveBacklogs: 0,
      ctcLpa: 45.0,
      location: "Hyderabad",
      eligibleBranches: ["CSE", "IT"],
      eligibleGradYears: [2025, 2026],
      openDate: past(2),
      lastDate: future(10),
      driveDate: future(20),
      vacancies: 20,
      status: "ACTIVE",
      details: "Microsoft SDE role. Excellent DSA skills and system design knowledge required.",
      minTenthPercent: 80.0,
      minTwelfthPercent: 80.0,
    },
    {
      companyId: companyMap["Google"],
      jobRole: "Software Engineer",
      jobType: "Full-time",
      workMode: "Hybrid",
      minCgpa: 8.5,
      maxActiveBacklogs: 0,
      ctcLpa: 60.0,
      location: "Bangalore",
      eligibleBranches: ["CSE", "IT"],
      eligibleGradYears: [2025, 2026],
      openDate: past(1),
      lastDate: future(7),
      driveDate: future(14),
      vacancies: 10,
      status: "ACTIVE",
      details: "Google campus hiring for Software Engineer roles. Top-tier DSA and system design required.",
      minTenthPercent: 85.0,
      minTwelfthPercent: 85.0,
    },
    {
      companyId: companyMap["Amazon"],
      jobRole: "SDE-1",
      jobType: "Full-time",
      workMode: "On-site",
      minCgpa: 7.5,
      maxActiveBacklogs: 0,
      ctcLpa: 32.0,
      location: "Hyderabad",
      eligibleBranches: ["CSE", "IT", "ECE"],
      eligibleGradYears: [2025, 2026],
      openDate: past(7),
      lastDate: future(5),
      driveDate: future(12),
      vacancies: 30,
      status: "ACTIVE",
      details: "Amazon SDE-1 role. Strong data structures, algorithms, and OOP concepts required.",
    },
    {
      companyId: companyMap["Accenture"],
      jobRole: "Associate Software Engineer",
      jobType: "Full-time",
      workMode: "Hybrid",
      minCgpa: 6.0,
      maxActiveBacklogs: 0,
      ctcLpa: 8.0,
      location: "Pan India",
      eligibleBranches: ["CSE", "IT", "ECE", "EEE", "ME", "Civil"],
      eligibleGradYears: [2025, 2026],
      openDate: past(15),
      lastDate: past(2),
      driveDate: past(1) ,
      vacancies: 200,
      status: "CLOSED",
      details: "Accenture hiring for ASE role. Applications are now closed.",
    },
    {
      companyId: companyMap["Capgemini"],
      jobRole: "Analyst",
      jobType: "Full-time",
      workMode: "On-site",
      minCgpa: 6.5,
      maxActiveBacklogs: 0,
      ctcLpa: 7.5,
      location: "Mumbai",
      eligibleBranches: ["CSE", "IT", "ECE"],
      eligibleGradYears: [2025, 2026],
      openDate: past(20),
      lastDate: past(5),
      driveDate: past(3),
      vacancies: 60,
      status: "COMPLETED",
      details: "Capgemini Analyst role recruitment completed successfully.",
    },
    {
      companyId: companyMap["Cognizant"],
      jobRole: "Programmer Analyst",
      jobType: "Full-time",
      workMode: "Hybrid",
      minCgpa: 6.0,
      maxActiveBacklogs: 0,
      ctcLpa: 7.0,
      location: "Chennai",
      eligibleBranches: ["CSE", "IT", "ECE", "EEE"],
      eligibleGradYears: [2025, 2026],
      openDate: future(5),
      lastDate: future(30),
      driveDate: future(45),
      vacancies: 90,
      status: "UPCOMING",
      details: "Cognizant is looking for Programmer Analysts. Drive will start soon – prepare now!",
    },
    {
      companyId: companyMap["HCL Technologies"],
      jobRole: "Graduate Engineer Trainee",
      jobType: "Full-time",
      workMode: "On-site",
      minCgpa: 5.5,
      maxActiveBacklogs: 2,
      ctcLpa: 5.0,
      location: "Noida",
      eligibleBranches: ["CSE", "IT", "ECE", "EEE", "ME"],
      eligibleGradYears: [2025, 2026],
      openDate: future(10),
      lastDate: future(40),
      driveDate: future(50),
      vacancies: 120,
      status: "UPCOMING",
      details: "HCL GET program for fresh graduates. Training provided on latest technologies.",
    },
  ];

  const driveIds: number[] = [];
  for (const d of drives) {
    const existing = await prisma.recruitmentDrive.findFirst({
      where: { companyId: d.companyId, jobRole: d.jobRole },
    });
    if (!existing) {
      const drive = await prisma.recruitmentDrive.create({ data: d });
      driveIds.push(drive.id);
    } else {
      driveIds.push(existing.id);
    }
  }
  console.log("✅ Drives seeded:", drives.length);

  // ── 5. Drive requirements ─────────────────────────────────────────────────
  const driveRequirements: Array<{ driveIdx: number; skills: Array<{ name: string; level: number }> }> = [
    { driveIdx: 0, skills: [{ name: "Java", level: 2 }, { name: "DSA", level: 2 }, { name: "SQL", level: 1 }] },
    { driveIdx: 1, skills: [{ name: "Java", level: 2 }, { name: "DSA", level: 2 }, { name: "DBMS", level: 1 }] },
    { driveIdx: 2, skills: [{ name: "Python", level: 2 }, { name: "DSA", level: 2 }, { name: "Git", level: 1 }] },
    { driveIdx: 3, skills: [{ name: "DSA", level: 3 }, { name: "System Design", level: 2 }, { name: "C++", level: 2 }] },
    { driveIdx: 4, skills: [{ name: "DSA", level: 3 }, { name: "System Design", level: 3 }, { name: "Python", level: 2 }] },
    { driveIdx: 5, skills: [{ name: "DSA", level: 3 }, { name: "Java", level: 2 }, { name: "System Design", level: 2 }] },
    { driveIdx: 6, skills: [{ name: "JavaScript", level: 1 }, { name: "SQL", level: 1 }] },
    { driveIdx: 7, skills: [{ name: "JavaScript", level: 2 }, { name: "React", level: 1 }] },
    { driveIdx: 8, skills: [{ name: "Java", level: 2 }, { name: "SQL", level: 2 }] },
    { driveIdx: 9, skills: [{ name: "Python", level: 1 }, { name: "SQL", level: 1 }] },
  ];
  for (const req of driveRequirements) {
    const driveId = driveIds[req.driveIdx];
    if (!driveId) continue;
    for (const s of req.skills) {
      const skillId = skillMap[s.name];
      if (!skillId) continue;
      await prisma.driveRequirement.upsert({
        where: { driveId_skillId: { driveId, skillId } },
        update: { requiredLevel: s.level },
        create: { driveId, skillId, requiredLevel: s.level },
      });
    }
  }
  console.log("✅ Drive requirements seeded");

  // ── 6. Student users + profiles ───────────────────────────────────────────
  const students = [
    { email: "rahul.sharma@student.edu", name: "Rahul Sharma", branch: "CSE", year: 4, graduationYear: 2026, enrollmentNo: "EN2022001", phone: "9876543201", cgpa: 8.5, tenthPercent: 92.0, twelfthPercent: 88.0, activeBacklogs: 0, academicVerified: true },
    { email: "priya.patel@student.edu", name: "Priya Patel", branch: "IT", year: 4, graduationYear: 2026, enrollmentNo: "EN2022002", phone: "9876543202", cgpa: 7.8, tenthPercent: 86.0, twelfthPercent: 84.0, activeBacklogs: 0, academicVerified: true },
    { email: "amit.kumar@student.edu", name: "Amit Kumar", branch: "ECE", year: 4, graduationYear: 2026, enrollmentNo: "EN2022003", phone: "9876543203", cgpa: 7.2, tenthPercent: 78.0, twelfthPercent: 80.0, activeBacklogs: 0, academicVerified: true },
    { email: "sneha.gupta@student.edu", name: "Sneha Gupta", branch: "CSE", year: 4, graduationYear: 2026, enrollmentNo: "EN2022004", phone: "9876543204", cgpa: 9.1, tenthPercent: 95.0, twelfthPercent: 92.0, activeBacklogs: 0, academicVerified: true },
    { email: "raj.verma@student.edu", name: "Raj Verma", branch: "ME", year: 4, graduationYear: 2026, enrollmentNo: "EN2022005", phone: "9876543205", cgpa: 6.4, tenthPercent: 72.0, twelfthPercent: 70.0, activeBacklogs: 1, academicVerified: true },
    { email: "anjali.singh@student.edu", name: "Anjali Singh", branch: "IT", year: 4, graduationYear: 2026, enrollmentNo: "EN2022006", phone: "9876543206", cgpa: 8.2, tenthPercent: 88.0, twelfthPercent: 86.0, activeBacklogs: 0, academicVerified: true },
    { email: "vikram.nair@student.edu", name: "Vikram Nair", branch: "CSE", year: 4, graduationYear: 2026, enrollmentNo: "EN2022007", phone: "9876543207", cgpa: 7.5, tenthPercent: 82.0, twelfthPercent: 79.0, activeBacklogs: 0, academicVerified: true },
    { email: "divya.menon@student.edu", name: "Divya Menon", branch: "EEE", year: 4, graduationYear: 2026, enrollmentNo: "EN2022008", phone: "9876543208", cgpa: 7.0, tenthPercent: 76.0, twelfthPercent: 74.0, activeBacklogs: 0, academicVerified: false },
    { email: "kiran.reddy@student.edu", name: "Kiran Reddy", branch: "CSE", year: 4, graduationYear: 2026, enrollmentNo: "EN2022009", phone: "9876543209", cgpa: 6.8, tenthPercent: 74.0, twelfthPercent: 73.0, activeBacklogs: 2, academicVerified: true },
    { email: "pooja.joshi@student.edu", name: "Pooja Joshi", branch: "IT", year: 3, graduationYear: 2027, enrollmentNo: "EN2023010", phone: "9876543210", cgpa: 8.9, tenthPercent: 93.0, twelfthPercent: 91.0, activeBacklogs: 0, academicVerified: true },
    { email: "deepak.sharma@student.edu", name: "Deepak Sharma", branch: "CSE", year: 4, graduationYear: 2026, enrollmentNo: "EN2022011", phone: "9876543211", cgpa: 8.0, tenthPercent: 85.0, twelfthPercent: 83.0, activeBacklogs: 0, academicVerified: true },
    { email: "nisha.kapoor@student.edu", name: "Nisha Kapoor", branch: "CSE", year: 4, graduationYear: 2026, enrollmentNo: "EN2022012", phone: "9876543212", cgpa: 7.3, tenthPercent: 80.0, twelfthPercent: 77.0, activeBacklogs: 0, academicVerified: true },
    { email: "arjun.malhotra@student.edu", name: "Arjun Malhotra", branch: "ECE", year: 4, graduationYear: 2026, enrollmentNo: "EN2022013", phone: "9876543213", cgpa: 6.6, tenthPercent: 70.0, twelfthPercent: 68.0, activeBacklogs: 0, academicVerified: true },
    { email: "simran.kaur@student.edu", name: "Simran Kaur", branch: "IT", year: 4, graduationYear: 2026, enrollmentNo: "EN2022014", phone: "9876543214", cgpa: 7.9, tenthPercent: 84.0, twelfthPercent: 82.0, activeBacklogs: 0, academicVerified: true },
    { email: "rohit.jain@student.edu", name: "Rohit Jain", branch: "CSE", year: 4, graduationYear: 2026, enrollmentNo: "EN2022015", phone: "9876543215", cgpa: 9.3, tenthPercent: 96.0, twelfthPercent: 94.0, activeBacklogs: 0, academicVerified: true },
  ];

  const studentProfileMap: Record<string, number> = {};
  const stdPass = await bcrypt.hash("Student@123", 10);

  for (const s of students) {
    const user = await prisma.user.upsert({
      where: { email: s.email },
      update: {},
      create: { email: s.email, passwordHash: stdPass, role: "STUDENT" },
    });
    const profile = await prisma.studentProfile.upsert({
      where: { enrollmentNo: s.enrollmentNo },
      update: {},
      create: {
        userId: user.id,
        name: s.name,
        branch: s.branch,
        year: s.year,
        graduationYear: s.graduationYear,
        enrollmentNo: s.enrollmentNo,
        phone: s.phone,
        cgpa: s.cgpa,
        tenthPercent: s.tenthPercent,
        twelfthPercent: s.twelfthPercent,
        activeBacklogs: s.activeBacklogs,
        academicVerified: s.academicVerified,
      },
    });
    studentProfileMap[s.email] = profile.id;
  }
  console.log("✅ Students seeded:", students.length);

  // ── 7. Student skills ─────────────────────────────────────────────────────
  const studentSkills: Array<{ email: string; skills: Array<{ name: string; level: number }> }> = [
    { email: "rahul.sharma@student.edu", skills: [{ name: "DSA", level: 3 }, { name: "Java", level: 3 }, { name: "SQL", level: 2 }, { name: "System Design", level: 2 }] },
    { email: "priya.patel@student.edu", skills: [{ name: "React", level: 3 }, { name: "JavaScript", level: 3 }, { name: "Node.js", level: 2 }, { name: "SQL", level: 2 }] },
    { email: "sneha.gupta@student.edu", skills: [{ name: "DSA", level: 3 }, { name: "Python", level: 3 }, { name: "Machine Learning", level: 2 }, { name: "System Design", level: 3 }] },
    { email: "anjali.singh@student.edu", skills: [{ name: "Java", level: 2 }, { name: "DSA", level: 2 }, { name: "SQL", level: 2 }] },
    { email: "vikram.nair@student.edu", skills: [{ name: "C++", level: 3 }, { name: "DSA", level: 2 }, { name: "OS", level: 2 }] },
    { email: "rohit.jain@student.edu", skills: [{ name: "DSA", level: 3 }, { name: "System Design", level: 3 }, { name: "Java", level: 3 }, { name: "Python", level: 2 }, { name: "AWS", level: 2 }] },
    { email: "deepak.sharma@student.edu", skills: [{ name: "DSA", level: 2 }, { name: "Java", level: 2 }, { name: "SQL", level: 2 }] },
    { email: "nisha.kapoor@student.edu", skills: [{ name: "JavaScript", level: 2 }, { name: "React", level: 2 }, { name: "Python", level: 1 }] },
  ];
  for (const ss of studentSkills) {
    const studentId = studentProfileMap[ss.email];
    if (!studentId) continue;
    for (const sk of ss.skills) {
      const skillId = skillMap[sk.name];
      if (!skillId) continue;
      await prisma.studentSkill.upsert({
        where: { studentId_skillId: { studentId, skillId } },
        update: { selfReportedLevel: sk.level },
        create: { studentId, skillId, selfReportedLevel: sk.level },
      });
    }
  }
  console.log("✅ Student skills seeded");

  // ── 8. Assessment results ─────────────────────────────────────────────────
  const assessments = [
    { email: "rahul.sharma@student.edu", skill: "DSA", score: 85 },
    { email: "rahul.sharma@student.edu", skill: "Java", score: 78 },
    { email: "sneha.gupta@student.edu", skill: "DSA", score: 92 },
    { email: "sneha.gupta@student.edu", skill: "Python", score: 88 },
    { email: "sneha.gupta@student.edu", skill: "System Design", score: 90 },
    { email: "rohit.jain@student.edu", skill: "DSA", score: 95 },
    { email: "rohit.jain@student.edu", skill: "System Design", score: 91 },
    { email: "rohit.jain@student.edu", skill: "Java", score: 88 },
    { email: "anjali.singh@student.edu", skill: "Java", score: 72 },
    { email: "anjali.singh@student.edu", skill: "DSA", score: 65 },
  ];
  for (const a of assessments) {
    const studentId = studentProfileMap[a.email];
    const skillId = skillMap[a.skill];
    if (!studentId || !skillId) continue;
    await prisma.assessmentResult.create({ data: { studentId, skillId, score: a.score } });
  }
  console.log("✅ Assessment results seeded");

  // ── 9. Applications ───────────────────────────────────────────────────────
  // Map drive index → driveId
  const apps: Array<{ email: string; driveIdx: number; status: ApplicationStatus; note?: string }> = [
    { email: "rahul.sharma@student.edu", driveIdx: 0, status: "SHORTLISTED", note: "Strong profile" },
    { email: "rahul.sharma@student.edu", driveIdx: 1, status: "APPLIED" },
    { email: "priya.patel@student.edu", driveIdx: 0, status: "APPLIED" },
    { email: "priya.patel@student.edu", driveIdx: 2, status: "APPLIED" },
    { email: "sneha.gupta@student.edu", driveIdx: 3, status: "SHORTLISTED", note: "Excellent CGPA and skills" },
    { email: "sneha.gupta@student.edu", driveIdx: 4, status: "APPLIED" },
    { email: "anjali.singh@student.edu", driveIdx: 1, status: "APPLIED" },
    { email: "anjali.singh@student.edu", driveIdx: 2, status: "APPLIED" },
    { email: "vikram.nair@student.edu", driveIdx: 0, status: "APPLIED" },
    { email: "rohit.jain@student.edu", driveIdx: 3, status: "SELECTED", note: "Exceptional performance – selected!" },
    { email: "rohit.jain@student.edu", driveIdx: 4, status: "INTERVIEW", note: "Cleared coding round" },
    { email: "rohit.jain@student.edu", driveIdx: 5, status: "SHORTLISTED" },
    { email: "deepak.sharma@student.edu", driveIdx: 1, status: "APPLIED" },
    { email: "nisha.kapoor@student.edu", driveIdx: 2, status: "APPLIED" },
    { email: "simran.kaur@student.edu", driveIdx: 1, status: "APPLIED" },
    { email: "simran.kaur@student.edu", driveIdx: 2, status: "APPLIED" },
    { email: "amit.kumar@student.edu", driveIdx: 0, status: "REJECTED", note: "Did not clear written test" },
    { email: "arjun.malhotra@student.edu", driveIdx: 2, status: "APPLIED" },
  ];

  for (const app of apps) {
    const studentId = studentProfileMap[app.email];
    const driveId = driveIds[app.driveIdx];
    if (!studentId || !driveId) continue;
    const existing = await prisma.application.findUnique({
      where: { studentId_driveId: { studentId, driveId } },
    });
    if (!existing) {
      await prisma.application.create({
        data: {
          studentId,
          driveId,
          status: app.status,
          adminNote: app.note || null,
          history: {
            create: { status: "APPLIED", note: "Application submitted", changedById: admin.id },
          },
        },
      });
      if (app.status !== "APPLIED") {
        const created = await prisma.application.findUnique({
          where: { studentId_driveId: { studentId, driveId } },
        });
        if (created) {
          await prisma.application.update({
            where: { id: created.id },
            data: { status: app.status, adminNote: app.note || null },
          });
          await prisma.applicationHistory.create({
            data: {
              applicationId: created.id,
              status: app.status,
              note: app.note || null,
              changedById: admin.id,
            },
          });
        }
      }
    }
  }
  console.log("✅ Applications seeded");

  // ── 10. Preparation tasks ─────────────────────────────────────────────────
  const tasks = [
    { email: "rahul.sharma@student.edu", driveIdx: 0, title: "Revise Java fundamentals", status: "done" },
    { email: "rahul.sharma@student.edu", driveIdx: 0, title: "Solve 10 DSA practice problems", status: "done" },
    { email: "rahul.sharma@student.edu", driveIdx: 0, title: "Practice SQL queries on sample database", status: "pending" },
    { email: "sneha.gupta@student.edu", driveIdx: 3, title: "Revise System Design concepts", status: "done" },
    { email: "sneha.gupta@student.edu", driveIdx: 3, title: "Solve 20 LeetCode hard problems", status: "pending" },
    { email: "anjali.singh@student.edu", driveIdx: 1, title: "Practice Java OOP concepts", status: "pending" },
    { email: "anjali.singh@student.edu", driveIdx: 1, title: "Build a small Java project", status: "pending" },
    { email: "rohit.jain@student.edu", driveIdx: 4, title: "Prepare for system design interview", status: "done" },
    { email: "rohit.jain@student.edu", driveIdx: 4, title: "Mock interview practice", status: "done" },
    { email: "vikram.nair@student.edu", driveIdx: 0, title: "Revise DSA fundamentals", status: "pending" },
  ];
  for (const t of tasks) {
    const studentId = studentProfileMap[t.email];
    const driveId = driveIds[t.driveIdx];
    if (!studentId || !driveId) continue;
    const existing = await prisma.preparationTask.findUnique({
      where: { studentId_driveId_title: { studentId, driveId: driveId, title: t.title } },
    });
    if (!existing) {
      await prisma.preparationTask.create({
        data: {
          studentId,
          driveId,
          title: t.title,
          status: t.status,
          completedAt: t.status === "done" ? new Date() : null,
        },
      });
    }
  }
  console.log("✅ Preparation tasks seeded");

  // ── 11. Recruiters & Faculty ──────────────────────────────────────────────
  const recPass = await bcrypt.hash("Recruiter@123", 10);
  const facPass = await bcrypt.hash("Faculty@123", 10);

  const approvedRecruiterUser = await prisma.user.upsert({
    where: { email: "recruiter@tcs.com" },
    update: {},
    create: {
      email: "recruiter@tcs.com",
      passwordHash: recPass,
      role: "RECRUITER",
      approvalStatus: "APPROVED",
      approvedAt: new Date(),
    },
  });
  await prisma.recruiterProfile.upsert({
    where: { userId: approvedRecruiterUser.id },
    update: {},
    create: {
      userId: approvedRecruiterUser.id,
      companyId: companyMap["TCS"],
      name: "Priya Sharma",
      designation: "Campus Recruitment Lead",
      phone: "9876500001",
      approvalStatus: "APPROVED",
    },
  });

  const pendingRecruiterUser = await prisma.user.upsert({
    where: { email: "hr@infosys.com" },
    update: {},
    create: {
      email: "hr@infosys.com",
      passwordHash: recPass,
      role: "RECRUITER",
      approvalStatus: "PENDING",
    },
  });
  await prisma.recruiterProfile.upsert({
    where: { userId: pendingRecruiterUser.id },
    update: {},
    create: {
      userId: pendingRecruiterUser.id,
      companyId: companyMap["Infosys"],
      name: "Rahul Verma",
      designation: "Talent Acquisition",
      phone: "9876500002",
      approvalStatus: "PENDING",
    },
  });

  const approvedFacultyUser = await prisma.user.upsert({
    where: { email: "faculty.cse@placement.edu" },
    update: {},
    create: {
      email: "faculty.cse@placement.edu",
      passwordHash: facPass,
      role: "FACULTY",
      approvalStatus: "APPROVED",
      approvedAt: new Date(),
    },
  });
  const approvedFaculty = await prisma.facultyProfile.upsert({
    where: { userId: approvedFacultyUser.id },
    update: {},
    create: {
      userId: approvedFacultyUser.id,
      name: "Dr. Meenakshi Iyer",
      department: "CSE",
      designation: "Associate Professor & Placement Coordinator",
      employeeId: "FAC-CSE-001",
      phone: "9876500101",
      approvalStatus: "APPROVED",
    },
  });

  const pendingFacultyUser = await prisma.user.upsert({
    where: { email: "faculty.it@placement.edu" },
    update: {},
    create: {
      email: "faculty.it@placement.edu",
      passwordHash: facPass,
      role: "FACULTY",
      approvalStatus: "PENDING",
    },
  });
  await prisma.facultyProfile.upsert({
    where: { userId: pendingFacultyUser.id },
    update: {},
    create: {
      userId: pendingFacultyUser.id,
      name: "Prof. Arvind Deshmukh",
      department: "IT",
      designation: "Assistant Professor",
      employeeId: "FAC-IT-002",
      phone: "9876500102",
      approvalStatus: "PENDING",
    },
  });

  const assignedStudentEmails = [
    "rahul.sharma@student.edu",
    "sneha.gupta@student.edu",
    "vikram.nair@student.edu",
    "rohit.jain@student.edu",
  ];
  for (const email of assignedStudentEmails) {
    const studentId = studentProfileMap[email];
    if (!studentId) continue;
    await prisma.facultyStudentAssignment.upsert({
      where: { facultyId_studentId: { facultyId: approvedFaculty.id, studentId } },
      update: {},
      create: {
        facultyId: approvedFaculty.id,
        studentId,
        assignedById: admin.id,
        notes: "CSE Final Year Mentor Group",
      },
    });
  }

  const rahulId = studentProfileMap["rahul.sharma@student.edu"];
  if (rahulId) {
    const existingFb = await prisma.facultyFeedback.findFirst({
      where: { facultyId: approvedFaculty.id, studentId: rahulId },
    });
    if (!existingFb) {
      await prisma.facultyFeedback.create({
        data: {
          facultyId: approvedFaculty.id,
          studentId: rahulId,
          category: "readiness",
          message: "Good progress in DSA and Java. Focus on System Design case studies before upcoming product drives.",
          recommendation: "Complete 2 system design mock interviews this week.",
        },
      });
    }
  }
  console.log("✅ Recruiters, Faculty & assignments seeded");

  console.log("\n🎉 Seed complete!");
  console.log("──────────────────────────────────────────────");
  console.log("Admin login     : admin@placement.edu / Admin@123456");
  console.log("Student login   : rahul.sharma@student.edu / Student@123");
  console.log("Recruiter login : recruiter@tcs.com / Recruiter@123");
  console.log("Faculty login   : faculty.cse@placement.edu / Faculty@123");
  console.log("──────────────────────────────────────────────");
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());

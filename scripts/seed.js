const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const DATA_DIR = path.join(__dirname, '..', 'storage', 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function writeCollection(collection, items) {
  const filePath = path.join(DATA_DIR, `${collection}.json`);
  fs.writeFileSync(filePath, JSON.stringify(items, null, 2), 'utf-8');
}

async function runSeed() {
  console.log('🌱 Starting CVScreen AI database seed...');

  const passwordAdmin = await bcrypt.hash('Admin123!', 10);
  const passwordHR = await bcrypt.hash('Reviewer123!', 10);
  const passwordApplicant = await bcrypt.hash('Applicant123!', 10);

  // 1. Users
  const users = [
    {
      id: 'usr_admin_1',
      name: 'Dr. Amna Siddiqui',
      email: 'admin@cvscreen.ai',
      passwordHash: passwordAdmin,
      role: 'admin',
      phone: '+92 300 0000001',
      city: 'Karachi',
      linkedin: 'linkedin.com/in/amnasiddiqui',
      github: '',
      education: null,
      defaultCvId: null,
      createdAt: '2026-08-01T08:00:00.000Z',
    },
    {
      id: 'usr_hr_1',
      name: 'Sarah Khan',
      email: 'hr@cvscreen.ai',
      passwordHash: passwordHR,
      role: 'hr',
      phone: '+92 300 0000002',
      city: 'Islamabad',
      linkedin: 'linkedin.com/in/sarahkhan',
      github: '',
      education: null,
      defaultCvId: null,
      createdAt: '2026-08-10T09:30:00.000Z',
    },
    {
      id: 'usr_app_1',
      name: 'Muhammad Ali Khan',
      email: 'applicant@demo.com',
      passwordHash: passwordApplicant,
      role: 'applicant',
      phone: '+92 300 1234567',
      city: 'Karachi',
      linkedin: 'linkedin.com/in/alikhan',
      github: 'github.com/alikhan',
      education: { degree: 'BS Computer Science', university: 'FAST-NUCES Karachi', year: '2027', cgpa: '3.72' },
      defaultCvId: null,
      createdAt: '2026-09-01T10:00:00.000Z',
    },
    {
      id: 'usr_app_2',
      name: 'Ayesha Raza',
      email: 'ayesha@demo.com',
      passwordHash: passwordApplicant,
      role: 'applicant',
      phone: '+92 333 9876543',
      city: 'Lahore',
      linkedin: 'linkedin.com/in/ayesharaza',
      github: 'github.com/ayesharaza',
      education: { degree: 'BS Data Science', university: 'LUMS Lahore', year: '2027', cgpa: '3.85' },
      defaultCvId: null,
      createdAt: '2026-09-05T11:00:00.000Z',
    },
    {
      id: 'usr_app_3',
      name: 'Hamza Farooq',
      email: 'hamza@demo.com',
      passwordHash: passwordApplicant,
      role: 'applicant',
      phone: '+92 321 5551234',
      city: 'Islamabad',
      linkedin: 'linkedin.com/in/hamzafarooq',
      github: 'github.com/hamzafarooq',
      education: { degree: 'BS Software Engineering', university: 'NUST Islamabad', year: '2026', cgpa: '3.60' },
      defaultCvId: null,
      createdAt: '2026-09-10T12:00:00.000Z',
    },
  ];
  writeCollection('users', users);
  console.log(`✅ Seeded ${users.length} users (Admin, HR, Applicants)`);

  // 2. Positions (6 real positions from SPEC & prototype)
  const positions = [
    {
      id: 'pos_1',
      title: 'Software Engineering Intern',
      department: 'Engineering',
      location: 'Karachi, Pakistan',
      workMode: 'Hybrid',
      duration: '3 Months',
      openings: 4,
      deadline: '2026-11-30',
      stipend: 'PKR 45,000 / month',
      description: 'Join our engineering team to build and maintain scalable web applications. Work alongside senior software engineers on production-grade features.',
      responsibilities: 'Develop REST APIs, write unit tests, collaborate in code reviews, and build front-end components.',
      eligibility: 'Enrolled in 3rd or 4th year BS Computer Science / Software Engineering with minimum 3.0 CGPA.',
      requiredSkills: ['Python', 'Flask', 'SQL', 'Git', 'REST APIs'],
      preferredSkills: ['React', 'Docker', 'Linux', 'PostgreSQL'],
      status: 'open',
      createdBy: 'usr_admin_1',
      createdAt: '2026-09-01T08:00:00.000Z',
    },
    {
      id: 'pos_2',
      title: 'AI & Machine Learning Intern',
      department: 'Data Science',
      location: 'Lahore, Pakistan',
      workMode: 'On-site',
      duration: '4 Months',
      openings: 2,
      deadline: '2026-11-25',
      stipend: 'PKR 50,000 / month',
      description: 'Work on machine learning models and AI-powered evaluation pipelines. You will assist in dataset preparation, model fine-tuning, and deployment.',
      responsibilities: 'Preprocess unstructured data, evaluate deep learning models, benchmark model inference, and build test scripts.',
      eligibility: 'BS/MS in Computer Science, AI, or Data Science with coursework in Machine Learning.',
      requiredSkills: ['Python', 'TensorFlow', 'Scikit-learn', 'Pandas', 'NumPy'],
      preferredSkills: ['PyTorch', 'Hugging Face', 'NLP', 'Docker'],
      status: 'open',
      createdBy: 'usr_admin_1',
      createdAt: '2026-09-03T09:00:00.000Z',
    },
    {
      id: 'pos_3',
      title: 'Data Science & Analytics Intern',
      department: 'Analytics',
      location: 'Remote',
      workMode: 'Remote',
      duration: '3 Months',
      openings: 3,
      deadline: '2026-12-05',
      stipend: 'PKR 40,000 / month',
      description: 'Analyze student recruitment and performance data to extract actionable insights. Build interactive dashboards and automated reports.',
      responsibilities: 'Write complex SQL queries, build dashboards in Power BI/Tableau, and perform statistical exploratory data analysis.',
      eligibility: 'Undergraduate student with strong analytical skills and proficiency in SQL.',
      requiredSkills: ['Python', 'SQL', 'Tableau', 'Power BI', 'Excel'],
      preferredSkills: ['R', 'Statistical Modeling', 'ETL Pipelines'],
      status: 'open',
      createdBy: 'usr_admin_1',
      createdAt: '2026-09-05T10:00:00.000Z',
    },
    {
      id: 'pos_4',
      title: 'UI/UX Design Intern',
      department: 'Product Design',
      location: 'Islamabad, Pakistan',
      workMode: 'Hybrid',
      duration: '3 Months',
      openings: 2,
      deadline: '2026-11-20',
      stipend: 'PKR 40,000 / month',
      description: 'Design intuitive, modern user interfaces for web and mobile. Conduct user interviews, create design systems, and build clickable prototypes in Figma.',
      responsibilities: 'Design responsive wireframes and high-fidelity mockups, conduct user testing, and collaborate closely with developers.',
      eligibility: 'Portfolio demonstrating web/mobile UI design projects and strong grasp of design fundamentals.',
      requiredSkills: ['Figma', 'User Research', 'Wireframing', 'Prototyping', 'CSS'],
      preferredSkills: ['Design Systems', 'Tailwind CSS', 'Adobe Illustrator'],
      status: 'open',
      createdBy: 'usr_admin_1',
      createdAt: '2026-09-08T11:00:00.000Z',
    },
    {
      id: 'pos_5',
      title: 'Cloud Infrastructure & DevOps Intern',
      department: 'DevOps',
      location: 'Remote',
      workMode: 'Remote',
      duration: '3 Months',
      openings: 2,
      deadline: '2026-12-15',
      stipend: 'PKR 45,000 / month',
      description: 'Assist our DevOps team in managing cloud infrastructure on AWS, optimizing container workloads, and maintaining automated CI/CD pipelines.',
      responsibilities: 'Write Dockerfiles, configure GitHub Actions workflows, monitor server health, and automate system scripts.',
      eligibility: 'Knowledge of Linux system administration and basic cloud concepts.',
      requiredSkills: ['AWS', 'Docker', 'Kubernetes', 'CI/CD', 'Linux'],
      preferredSkills: ['Terraform', 'Bash Scripting', 'Prometheus'],
      status: 'open',
      createdBy: 'usr_admin_1',
      createdAt: '2026-09-10T12:00:00.000Z',
    },
    {
      id: 'pos_6',
      title: 'Cybersecurity Intern',
      department: 'IT Security',
      location: 'Karachi, Pakistan',
      workMode: 'On-site',
      duration: '6 Months',
      openings: 1,
      deadline: '2026-10-05',
      stipend: 'PKR 40,000 / month',
      description: 'Support the information security team in vulnerability assessments, security log audits, and system hardening.',
      responsibilities: 'Perform routine vulnerability scans, document security incidents, and assist in security compliance checks.',
      eligibility: 'Enrolled in Computer Science or Information Security program.',
      requiredSkills: ['Network Security', 'Linux', 'Python', 'Penetration Testing'],
      preferredSkills: ['Wireshark', 'Metasploit', 'OWASP Top 10'],
      status: 'closed',
      createdBy: 'usr_admin_1',
      createdAt: '2026-08-15T09:00:00.000Z',
    },
  ];
  writeCollection('positions', positions);
  console.log(`✅ Seeded ${positions.length} internship positions`);

  // 3. Criteria for each position
  const criteria = positions.map((p) => ({
    id: `crit_${p.id}`,
    positionId: p.id,
    items: [
      { key: 'education', label: 'Education & Academics', weight: 20, enabled: true },
      { key: 'skills', label: 'Technical Skills & Tools', weight: 30, enabled: true },
      { key: 'projects', label: 'Projects & Coursework', weight: 20, enabled: true },
      { key: 'experience', label: 'Internship / Experience', weight: 20, enabled: true },
      { key: 'certifications', label: 'Certifications & Courses', weight: 10, enabled: true },
    ],
    autoFlagThreshold: 80,
  }));
  writeCollection('criteria', criteria);
  console.log(`✅ Seeded screening criteria for ${criteria.length} positions`);

  // 4. Sample Applications (12 candidates spread across all 7 statuses)
  const applications = [
    {
      id: 'app_1',
      trackingId: 'APP-2026-00001',
      userId: 'usr_app_1',
      positionId: 'pos_1',
      source: 'form',
      personal: { name: 'Muhammad Ali Khan', email: 'applicant@demo.com', phone: '+92 300 1234567', city: 'Karachi', linkedin: 'linkedin.com/in/alikhan', github: 'github.com/alikhan' },
      education: { degree: 'BS Computer Science', university: 'FAST-NUCES Karachi', year: '2027', cgpa: '3.72' },
      experience: [{ role: 'Junior Developer', organization: 'CodeLab PK', duration: 'Jun 2025 – Aug 2025', type: 'Internship' }],
      skills: ['Python', 'Flask', 'SQL', 'Git', 'JavaScript', 'React', 'Docker'],
      coverNote: 'Excited to apply my backend Python and database design skills to CVScreen AI.',
      status: 'shortlisted',
      flags: { needsManualReview: false, priority: true },
      submittedAt: '2026-09-24T10:24:00.000Z',
    },
    {
      id: 'app_2',
      trackingId: 'APP-2026-00002',
      userId: 'usr_app_2',
      positionId: 'pos_2',
      source: 'form',
      personal: { name: 'Ayesha Raza', email: 'ayesha@demo.com', phone: '+92 333 9876543', city: 'Lahore', linkedin: 'linkedin.com/in/ayesharaza', github: 'github.com/ayesharaza' },
      education: { degree: 'BS Data Science', university: 'LUMS Lahore', year: '2027', cgpa: '3.85' },
      experience: [{ role: 'Research Assistant', organization: 'LUMS AI Lab', duration: 'Sep 2025 – Present', type: 'Academic' }],
      skills: ['Python', 'TensorFlow', 'Pandas', 'NumPy', 'Scikit-learn', 'PyTorch'],
      coverNote: 'Passionate about deep learning architectures and NLP model deployment.',
      status: 'interview',
      flags: { needsManualReview: false, priority: true },
      submittedAt: '2026-09-24T11:15:00.000Z',
    },
    {
      id: 'app_3',
      trackingId: 'APP-2026-00003',
      userId: 'usr_app_3',
      positionId: 'pos_1',
      source: 'form',
      personal: { name: 'Hamza Farooq', email: 'hamza@demo.com', phone: '+92 321 5551234', city: 'Islamabad', linkedin: 'linkedin.com/in/hamzafarooq', github: 'github.com/hamzafarooq' },
      education: { degree: 'BS Software Engineering', university: 'NUST Islamabad', year: '2026', cgpa: '3.60' },
      experience: [{ role: 'Web Developer Intern', organization: 'TechLogix', duration: 'Jul 2025 – Sep 2025', type: 'Internship' }],
      skills: ['Python', 'SQL', 'Git', 'REST APIs', 'PostgreSQL'],
      coverNote: 'Looking to expand my API architecture and distributed systems knowledge.',
      status: 'in_review',
      flags: { needsManualReview: false, priority: false },
      submittedAt: '2026-09-25T09:00:00.000Z',
    },
    {
      id: 'app_4',
      trackingId: 'APP-2026-00004',
      userId: null,
      positionId: 'pos_3',
      source: 'hr_upload',
      personal: { name: 'Bilal Ahmed', email: 'bilal.ahmed@gmail.com', phone: '+92 345 1112233', city: 'Lahore', linkedin: '', github: '' },
      education: { degree: 'BS Information Technology', university: 'Punjab University', year: '2026', cgpa: '3.40' },
      experience: [],
      skills: ['Python', 'SQL', 'Tableau', 'Excel', 'Power BI'],
      coverNote: '',
      status: 'selected',
      flags: { needsManualReview: false, priority: true },
      submittedAt: '2026-09-25T14:30:00.000Z',
    },
    {
      id: 'app_5',
      trackingId: 'APP-2026-00005',
      userId: null,
      positionId: 'pos_4',
      source: 'form',
      personal: { name: 'Zainab Fatima', email: 'zainab.design@gmail.com', phone: '+92 312 4443322', city: 'Karachi', linkedin: 'linkedin.com/in/zainabfatima', github: '' },
      education: { degree: 'Bachelors in Design', university: 'IVS Karachi', year: '2027', cgpa: '3.90' },
      experience: [{ role: 'UI Design Freelancer', organization: 'Self-Employed', duration: '2024 – Present', type: 'Freelance' }],
      skills: ['Figma', 'User Research', 'Wireframing', 'Prototyping', 'CSS', 'Tailwind CSS'],
      coverNote: 'Portfolio showcases mobile fintech app and design system components.',
      status: 'shortlisted',
      flags: { needsManualReview: false, priority: true },
      submittedAt: '2026-09-26T08:20:00.000Z',
    },
    {
      id: 'app_6',
      trackingId: 'APP-2026-00006',
      userId: null,
      positionId: 'pos_5',
      source: 'form',
      personal: { name: 'Usman Tariq', email: 'usman.tariq@gmail.com', phone: '+92 301 7778899', city: 'Rawalpindi', linkedin: 'linkedin.com/in/usmantariq', github: 'github.com/usmantariq' },
      education: { degree: 'BS Computer Science', university: 'COMSATS Islamabad', year: '2026', cgpa: '3.25' },
      experience: [{ role: 'DevOps Trainee', organization: 'OpenSource Community', duration: '3 Months', type: 'Community' }],
      skills: ['Docker', 'AWS', 'Linux', 'CI/CD', 'Bash'],
      coverNote: 'Hands-on experience configuring container pipelines and Kubernetes clusters.',
      status: 'interview',
      flags: { needsManualReview: false, priority: false },
      submittedAt: '2026-09-26T16:00:00.000Z',
    },
    {
      id: 'app_7',
      trackingId: 'APP-2026-00007',
      userId: null,
      positionId: 'pos_1',
      source: 'form',
      personal: { name: 'Sara Ahmed', email: 'sara.ahmed@gmail.com', phone: '+92 334 9991122', city: 'Karachi', linkedin: '', github: '' },
      education: { degree: 'BS Mathematics', university: 'Karachi University', year: '2025', cgpa: '2.80' },
      experience: [],
      skills: ['HTML', 'CSS', 'Basic Python'],
      coverNote: '',
      status: 'rejected',
      flags: { needsManualReview: false, priority: false },
      submittedAt: '2026-09-27T10:00:00.000Z',
    },
    {
      id: 'app_8',
      trackingId: 'APP-2026-00008',
      userId: null,
      positionId: 'pos_2',
      source: 'form',
      personal: { name: 'Kashif Mehmood', email: 'kashif.m@gmail.com', phone: '+92 302 4441188', city: 'Faisalabad', linkedin: '', github: '' },
      education: { degree: 'BS Electrical Engineering', university: 'UET Lahore', year: '2026', cgpa: '3.10' },
      experience: [],
      skills: ['C++', 'Python', 'MATLAB'],
      coverNote: '',
      status: 'rejected',
      flags: { needsManualReview: false, priority: false },
      submittedAt: '2026-09-27T11:45:00.000Z',
    },
    {
      id: 'app_9',
      trackingId: 'APP-2026-00009',
      userId: null,
      positionId: 'pos_1',
      source: 'form',
      personal: { name: 'Danish Ali', email: 'danish.ali@gmail.com', phone: '+92 322 8882211', city: 'Karachi', linkedin: 'linkedin.com/in/danishali', github: 'github.com/danishali' },
      education: { degree: 'BS Computer Science', university: 'FAST-NUCES', year: '2027', cgpa: '3.50' },
      experience: [],
      skills: ['Python', 'SQL', 'Flask', 'Git'],
      coverNote: '',
      status: 'ai_screening',
      flags: { needsManualReview: false, priority: false },
      submittedAt: '2026-09-28T09:15:00.000Z',
    },
    {
      id: 'app_10',
      trackingId: 'APP-2026-00010',
      userId: null,
      positionId: 'pos_4',
      source: 'form',
      personal: { name: 'Mariam Siddiqui', email: 'mariam.s@gmail.com', phone: '+92 331 2223344', city: 'Islamabad', linkedin: '', github: '' },
      education: { degree: 'BS Computer Arts', university: 'Fatima Jinnah University', year: '2027', cgpa: '3.65' },
      experience: [],
      skills: ['Figma', 'Adobe XD', 'Illustrator', 'Prototyping'],
      coverNote: 'Excited about the UI/UX internship opportunity.',
      status: 'submitted',
      flags: { needsManualReview: false, priority: false },
      submittedAt: '2026-09-28T14:20:00.000Z',
    },
    {
      id: 'app_11',
      trackingId: 'APP-2026-00011',
      userId: null,
      positionId: 'pos_3',
      source: 'hr_upload',
      personal: { name: 'Fahad Sheikh', email: 'fahad.sheikh@gmail.com', phone: '+92 300 7771234', city: 'Lahore', linkedin: '', github: '' },
      education: { degree: 'BS Statistics', university: 'GCU Lahore', year: '2026', cgpa: '3.30' },
      experience: [],
      skills: ['Python', 'SQL', 'Excel', 'Tableau'],
      coverNote: '',
      status: 'in_review',
      flags: { needsManualReview: true, priority: false },
      submittedAt: '2026-09-29T11:00:00.000Z',
    },
    {
      id: 'app_12',
      trackingId: 'APP-2026-00012',
      userId: null,
      positionId: 'pos_5',
      source: 'form',
      personal: { name: 'Omer Khalid', email: 'omer.k@gmail.com', phone: '+92 315 6667788', city: 'Peshawar', linkedin: '', github: 'github.com/omerkhalid' },
      education: { degree: 'BS Computer Science', university: 'UET Peshawar', year: '2027', cgpa: '3.55' },
      experience: [{ role: 'Lab Assistant', organization: 'UET Peshawar', duration: '6 Months', type: 'Academic' }],
      skills: ['Linux', 'Docker', 'AWS', 'Python', 'Git'],
      coverNote: 'Passionate about cloud architecture and distributed computing.',
      status: 'shortlisted',
      flags: { needsManualReview: false, priority: true },
      submittedAt: '2026-09-29T15:30:00.000Z',
    },
  ];
  writeCollection('applications', applications);
  console.log(`✅ Seeded ${applications.length} applications across all statuses`);

  // 5. Screenings for applications
  const screenings = [
    {
      id: 'scr_app_1',
      applicationId: 'app_1',
      finalScore: 92,
      band: 'high',
      components: { education: 93, skills: 95, projects: 90, experience: 85, certs: 80 },
      strengths: ['Exceptional Python and Flask alignment', 'Industry experience at CodeLab PK', 'High CGPA (3.72/4.0)', 'Active GitHub portfolio'],
      gaps: ['Limited cloud deployment certifications'],
      skillMatch: { Python: 95, SQL: 90, Flask: 85, Git: 90, React: 75 },
      summary: 'Muhammad Ali is an exceptional candidate for the Software Engineering Intern role. His solid Python and Flask background, paired with academic web systems and CodeLab PK internship experience, directly satisfies core criteria.',
      model: 'deterministic-keyword-engine',
      createdAt: '2026-09-24T10:30:00.000Z',
    },
    {
      id: 'scr_app_2',
      applicationId: 'app_2',
      finalScore: 88,
      band: 'high',
      components: { education: 96, skills: 90, projects: 85, experience: 85, certs: 70 },
      strengths: ['Outstanding 3.85 CGPA in Data Science at LUMS', 'Active AI Lab research experience', 'Deep knowledge of TensorFlow and PyTorch'],
      gaps: ['No production deployment pipelines documented'],
      skillMatch: { Python: 95, TensorFlow: 90, Pandas: 90, NumPy: 90, ScikitLearn: 85 },
      summary: 'Ayesha Raza showcases strong academic grounding and hands-on ML research at LUMS AI Lab. Highly suitable for exploratory modeling and data pipeline tasks.',
      model: 'deterministic-keyword-engine',
      createdAt: '2026-09-24T11:20:00.000Z',
    },
    {
      id: 'scr_app_3',
      applicationId: 'app_3',
      finalScore: 76,
      band: 'mid',
      components: { education: 90, skills: 75, projects: 70, experience: 75, certs: 60 },
      strengths: ['Solid foundation in Python and relational databases', 'Completed tech internship at TechLogix'],
      gaps: ['Lacks familiarity with modern frontend frameworks (React)'],
      skillMatch: { Python: 85, SQL: 80, Git: 80, REST_APIs: 70, Flask: 65 },
      summary: 'Hamza Farooq satisfies core backend expectations with solid API fundamentals from NUST and previous internship exposure.',
      model: 'deterministic-keyword-engine',
      createdAt: '2026-09-25T09:10:00.000Z',
    },
    {
      id: 'scr_app_4',
      applicationId: 'app_4',
      finalScore: 84,
      band: 'high',
      components: { education: 85, skills: 90, projects: 80, experience: 75, certs: 85 },
      strengths: ['Comprehensive BI stack knowledge (Tableau + Power BI)', 'Proficient SQL query writing'],
      gaps: ['No previous corporate analytics experience'],
      skillMatch: { Python: 80, SQL: 90, Tableau: 85, PowerBI: 85, Excel: 90 },
      summary: 'Bilal Ahmed demonstrates deep aptitude in dashboard construction and analytical queries. Strong candidate for reporting automation.',
      model: 'deterministic-keyword-engine',
      createdAt: '2026-09-25T14:40:00.000Z',
    },
    {
      id: 'scr_app_5',
      applicationId: 'app_5',
      finalScore: 90,
      band: 'high',
      components: { education: 95, skills: 92, projects: 90, experience: 85, certs: 75 },
      strengths: ['Exceptional visual design portfolio', 'Proven client freelance experience', 'High CGPA (3.90) at IVS'],
      gaps: ['Limited experience in complex SaaS design systems'],
      skillMatch: { Figma: 95, UserResearch: 85, Wireframing: 90, Prototyping: 90, CSS: 80 },
      summary: 'Zainab Fatima brings outstanding aesthetic sense and wireframing proficiency. Her freelance background proves independent initiative.',
      model: 'deterministic-keyword-engine',
      createdAt: '2026-09-26T08:30:00.000Z',
    },
    {
      id: 'scr_app_6',
      applicationId: 'app_6',
      finalScore: 78,
      band: 'mid',
      components: { education: 82, skills: 85, projects: 75, experience: 70, certs: 70 },
      strengths: ['Practical Docker and AWS infrastructure experience', 'Comfortable with Linux CLI'],
      gaps: ['Moderate academic CGPA (3.25)'],
      skillMatch: { AWS: 75, Docker: 85, Kubernetes: 70, CICD: 75, Linux: 85 },
      summary: 'Usman Tariq demonstrates good practical capability in containerized deployments and CI/CD pipelines.',
      model: 'deterministic-keyword-engine',
      createdAt: '2026-09-26T16:15:00.000Z',
    },
    {
      id: 'scr_app_7',
      applicationId: 'app_7',
      finalScore: 42,
      band: 'low',
      components: { education: 60, skills: 35, projects: 30, experience: 30, certs: 20 },
      strengths: ['Enthusiasm for software field'],
      gaps: ['Degree is Mathematics rather than Computer Science', 'Missing core backend frameworks (Flask, SQL)', 'CGPA below 3.0 threshold'],
      skillMatch: { Python: 40, SQL: 20, Flask: 10, Git: 20 },
      summary: 'Candidate does not currently satisfy required technical benchmarks or degree prerequisites for this software engineering role.',
      model: 'deterministic-keyword-engine',
      createdAt: '2026-09-27T10:15:00.000Z',
    },
  ];
  writeCollection('screenings', screenings);
  console.log(`✅ Seeded ${screenings.length} detailed AI candidate screenings`);

  // 6. Status Events (Audit log of transitions)
  const statusEvents = [
    { id: 'se_1', applicationId: 'app_1', from: 'submitted', to: 'ai_screening', by: 'system', reason: 'Automatic queue processing', note: '', createdAt: '2026-09-24T10:25:00.000Z' },
    { id: 'se_2', applicationId: 'app_1', from: 'ai_screening', to: 'in_review', by: 'system', reason: 'Screening finished with score 92', note: '', createdAt: '2026-09-24T10:30:00.000Z' },
    { id: 'se_3', applicationId: 'app_1', from: 'in_review', to: 'shortlisted', by: 'usr_admin_1', reason: 'Strong match on technical skills and coursework', note: 'Top candidate for team interview', createdAt: '2026-09-25T11:15:00.000Z' },
    { id: 'se_4', applicationId: 'app_2', from: 'submitted', to: 'ai_screening', by: 'system', reason: 'Automatic queue processing', note: '', createdAt: '2026-09-24T11:16:00.000Z' },
    { id: 'se_5', applicationId: 'app_2', from: 'ai_screening', to: 'in_review', by: 'system', reason: 'Screening finished with score 88', note: '', createdAt: '2026-09-24T11:20:00.000Z' },
    { id: 'se_6', applicationId: 'app_2', from: 'in_review', to: 'shortlisted', by: 'usr_hr_1', reason: 'Outstanding research pedigree', note: '', createdAt: '2026-09-25T12:00:00.000Z' },
    { id: 'se_7', applicationId: 'app_2', from: 'shortlisted', to: 'interview', by: 'usr_hr_1', reason: 'Technical interview scheduled with lead data scientist', note: 'Invite sent via Google Meet', createdAt: '2026-09-26T09:30:00.000Z' },
    { id: 'se_8', applicationId: 'app_7', from: 'submitted', to: 'ai_screening', by: 'system', reason: 'Automatic queue processing', note: '', createdAt: '2026-09-27T10:05:00.000Z' },
    { id: 'se_9', applicationId: 'app_7', from: 'ai_screening', to: 'in_review', by: 'system', reason: 'Screening finished with score 42', note: '', createdAt: '2026-09-27T10:15:00.000Z' },
    { id: 'se_10', applicationId: 'app_7', from: 'in_review', to: 'rejected', by: 'usr_hr_1', reason: 'Does not satisfy required technical prerequisites', note: 'Rejection notification dispatched', createdAt: '2026-09-27T12:00:00.000Z' },
  ];
  writeCollection('status_events', statusEvents);
  console.log(`✅ Seeded ${statusEvents.length} status transition history events`);

  // 7. Interviews
  const interviews = [
    {
      id: 'int_1',
      applicationId: 'app_2',
      startsAt: '2026-10-28T14:00:00.000Z',
      mode: 'Google Meet',
      linkOrPlace: 'https://meet.google.com/cvs-aiml-meet',
      notes: 'Review candidate coursework in PyTorch and research contributions at LUMS AI Lab.',
      createdBy: 'usr_hr_1',
      status: 'scheduled',
      createdAt: '2026-09-26T09:30:00.000Z',
    },
    {
      id: 'int_2',
      applicationId: 'app_6',
      startsAt: '2026-10-29T16:00:00.000Z',
      mode: 'In-Person',
      linkOrPlace: 'Room 304, Innovation Hub, Islamabad',
      notes: 'Evaluate practical Docker scripting and basic networking knowledge.',
      createdBy: 'usr_hr_1',
      status: 'scheduled',
      createdAt: '2026-09-27T11:00:00.000Z',
    },
  ];
  writeCollection('interviews', interviews);
  console.log(`✅ Seeded ${interviews.length} interviews`);

  // 8. Notes
  const notes = [
    {
      id: 'nt_1',
      applicationId: 'app_1',
      authorId: 'usr_admin_1',
      authorName: 'Dr. Amna Siddiqui',
      text: 'Muhammad Ali demonstrated deep grasp of Flask request context during university tech symposium.',
      createdAt: '2026-09-25T11:00:00.000Z',
    },
    {
      id: 'nt_2',
      applicationId: 'app_2',
      authorId: 'usr_hr_1',
      authorName: 'Sarah Khan',
      text: 'Candidate is available to begin immediately upon final exams completion in late November.',
      createdAt: '2026-09-25T15:00:00.000Z',
    },
  ];
  writeCollection('notes', notes);
  console.log(`✅ Seeded ${notes.length} internal HR candidate notes`);

  // 9. Email Logs
  const emailLogs = [
    {
      id: 'eml_1',
      to: 'applicant@demo.com',
      subject: 'Application Received: Software Engineering Intern (APP-2026-00001)',
      template: 'application_received',
      applicationId: 'app_1',
      sentAt: '2026-09-24T10:24:05.000Z',
      status: 'sent',
    },
    {
      id: 'eml_2',
      to: 'ayesha@demo.com',
      subject: 'Interview Scheduled: AI & Machine Learning Intern (APP-2026-00002)',
      template: 'interview_scheduled',
      applicationId: 'app_2',
      sentAt: '2026-09-26T09:30:10.000Z',
      status: 'sent',
    },
  ];
  writeCollection('email_logs', emailLogs);
  console.log(`✅ Seeded ${emailLogs.length} simulated outbox email logs`);

  // 10. Counter
  writeCollection('counters', [
    {
      name: 'applications',
      value: 12,
      year: 2026,
    },
  ]);
  console.log('✅ Initialized applications tracking counter at 12');

  console.log('\n=============================================');
  console.log('🎉 CVScreen AI Database Seed Complete!');
  console.log('=============================================');
  console.log('Demo Accounts for Verification:');
  console.log('  1. Administrator : admin@cvscreen.ai / Admin123!');
  console.log('  2. HR Reviewer   : hr@cvscreen.ai / Reviewer123!');
  console.log('  3. Applicant     : applicant@demo.com / Applicant123!');
  console.log('=============================================\n');
}

runSeed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});

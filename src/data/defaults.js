// Built-in site content, shown until an admin first edits that section.
// At that moment it is copied into the database and the database takes over.

export const RESEARCH_AREAS = [
  {
    "id": "1",
    "title": "Smart Grid Technologies",
    "description": "Next-generation intelligent grid systems for improved reliability and efficiency.",
    "image": "/areas/smart-grid.webp",
    "detailed_description": "Advanced grid monitoring, control systems, and intelligent distribution networks for enhanced reliability and efficiency.",
    "research_overview": "Our smart grid research focuses on developing cutting-edge technologies for modernizing electrical power systems. We work on intelligent monitoring systems, automated control mechanisms, and advanced communication protocols that enable real-time grid management and optimization.",
    "research_objectives": [
      "Develop intelligent grid monitoring and control systems",
      "Enhance grid reliability through predictive analytics",
      "Implement advanced communication protocols for grid automation",
      "Create self-healing grid capabilities for improved resilience"
    ],
    "key_applications": [
      "Real-time grid monitoring and visualization",
      "Automated demand response systems",
      "Predictive maintenance of grid infrastructure",
      "Smart meter integration and data analytics"
    ],
    "research_output": "Our research has resulted in 5 journal publications, 3 conference papers, and 2 patent applications in smart grid technologies."
  },
  {
    "id": "2",
    "title": "Microgrids & Distributed Energy Systems",
    "description": "Localized energy grids that can operate independently or with traditional grids.",
    "image": "/areas/microgrids.webp",
    "detailed_description": "Localized energy networks that can operate independently or in conjunction with the main power grid.",
    "research_overview": "Our microgrid research focuses on creating resilient, efficient, and sustainable distributed energy systems. We develop advanced control strategies, energy management systems, and integration protocols for various distributed energy resources.",
    "research_objectives": [
      "Design and implement robust microgrid control systems",
      "Optimize energy management in distributed systems",
      "Develop seamless grid-tie and islanding capabilities",
      "Create scalable solutions for community energy independence"
    ],
    "key_applications": [
      "Campus and institutional microgrids",
      "Rural electrification projects",
      "Emergency backup power systems",
      "Industrial distributed energy solutions"
    ],
    "research_output": "Published 8 research papers on microgrid technologies and developed 2 prototype systems for real-world implementation."
  },
  {
    "id": "3",
    "title": "Renewable Energy Integration",
    "description": "Seamless integration of solar, wind, and other renewable sources.",
    "image": "/areas/renewables.webp",
    "detailed_description": "Seamless integration of solar, wind, and other renewable sources into existing grid infrastructure.",
    "research_overview": "We focus on developing advanced technologies and methodologies for integrating renewable energy sources into existing power systems while maintaining stability, reliability, and optimal performance.",
    "research_objectives": [
      "Develop advanced power electronics for renewable integration",
      "Create forecasting models for renewable energy generation",
      "Design grid stability solutions for high renewable penetration",
      "Optimize renewable energy dispatch and storage coordination"
    ],
    "key_applications": [
      "Large-scale solar and wind farm integration",
      "Distributed rooftop solar systems",
      "Hybrid renewable energy systems",
      "Grid-scale energy storage integration"
    ],
    "research_output": "Completed 3 major renewable integration projects and published 12 peer-reviewed articles on renewable energy technologies."
  },
  {
    "id": "4",
    "title": "Grid Optimization & Stability",
    "description": "Advanced algorithms for power system optimization and stability analysis.",
    "image": "/areas/stability.webp",
    "detailed_description": "Advanced algorithms and control systems to maintain grid stability and optimize power flow.",
    "research_overview": "Our research focuses on developing sophisticated algorithms and control systems that ensure power system stability while optimizing energy flow, reducing losses, and maintaining service quality.",
    "research_objectives": [
      "Develop advanced optimization algorithms for power flow",
      "Create real-time stability monitoring systems",
      "Design adaptive control strategies for dynamic grid conditions",
      "Implement machine learning for predictive grid management"
    ],
    "key_applications": [
      "Power flow optimization software",
      "Dynamic stability assessment tools",
      "Voltage and frequency control systems",
      "Load balancing and dispatch optimization"
    ],
    "research_output": "Developed 4 optimization algorithms adopted by utility companies and published 15 technical papers on grid stability."
  },
  {
    "id": "5",
    "title": "Energy Storage Systems",
    "description": "Battery management and energy storage solutions for grid applications.",
    "image": "/areas/storage.webp",
    "detailed_description": "Battery technologies, grid-scale storage solutions, and energy management systems for optimal utilization.",
    "research_overview": "We develop advanced energy storage technologies and management systems that enhance grid flexibility, enable renewable integration, and provide backup power solutions for various applications.",
    "research_objectives": [
      "Develop advanced battery management systems",
      "Create grid-scale energy storage solutions",
      "Design optimal energy storage placement strategies",
      "Implement smart charging systems for electric vehicles"
    ],
    "key_applications": [
      "Grid-scale battery storage systems",
      "Electric vehicle charging infrastructure",
      "Residential energy storage solutions",
      "Industrial backup power systems"
    ],
    "research_output": "Designed 6 energy storage systems currently in operation and published 10 research papers on battery technologies."
  },
  {
    "id": "6",
    "title": "Power System Automation",
    "description": "Automated control systems for modern power grid operations.",
    "image": "/areas/automation.webp",
    "detailed_description": "Intelligent automation systems for power generation, transmission, and distribution networks.",
    "research_overview": "Our automation research focuses on developing intelligent systems that can automatically monitor, control, and optimize power system operations with minimal human intervention.",
    "research_objectives": [
      "Design autonomous grid operation systems",
      "Develop predictive maintenance algorithms",
      "Create automated fault detection and isolation systems",
      "Implement AI-driven decision support systems"
    ],
    "key_applications": [
      "Substation automation systems",
      "Automated protection and control",
      "Remote monitoring and diagnostics",
      "Intelligent load management systems"
    ],
    "research_output": "Implemented automation systems in 8 substations and published 7 papers on power system automation technologies."
  },
  {
    "id": "7",
    "title": "Cybersecurity and AI for Power Infrastructure",
    "description": "Advanced AI-driven cybersecurity solutions protecting critical power infrastructure from emerging threats.",
    "image": "/areas/security.webp",
    "detailed_description": "Security protocols, threat detection, and AI-driven solutions for critical energy infrastructure protection.",
    "research_overview": "We develop comprehensive cybersecurity frameworks and AI-powered threat detection systems specifically designed to protect critical power infrastructure from cyber attacks and ensure system resilience.",
    "research_objectives": [
      "Develop AI-based intrusion detection systems for power grids",
      "Create secure communication protocols for smart grid networks",
      "Design resilient control systems against cyber attacks",
      "Implement blockchain technology for secure energy transactions"
    ],
    "key_applications": [
      "SCADA system security enhancement",
      "Smart grid communication security",
      "Industrial control system protection",
      "Energy trading platform security"
    ],
    "research_output": "Developed 3 cybersecurity frameworks adopted by power utilities and published 9 papers on power system security."
  }
];

export const STARTER_NOTES = [
  {
    "id": "note-1",
    "title": "Introduction to Power System Analysis",
    "content": "<h2>Power System Analysis Fundamentals</h2><p>Power system analysis is the study of electrical power systems for planning, design, and operation. This note covers the basic concepts including per-unit system, load flow analysis, and fault analysis.</p><h3>Per-Unit System</h3><p>The per-unit system simplifies calculations in power systems by expressing quantities as fractions of a defined base unit quantity.</p><pre class=\"ql-code-block\">Base Power (S_base) = 100 MVA\nBase Voltage (V_base) = varies per zone\nBase Current = S_base / (sqrt(3) * V_base)\nBase Impedance = V_base^2 / S_base</pre><h3>Key Formulas</h3><p>The power flow equation: <strong>P + jQ = V * I*</strong></p><p>Where P is real power, Q is reactive power, V is voltage phasor, and I* is conjugate of current phasor.</p>",
    "excerpt": "Fundamentals of power system analysis including per-unit system, load flow, and fault analysis.",
    "author": "Dr. Shameem Ahmad",
    "subject": "Power System Analysis",
    "published_date": "2025-01-10T10:00:00.000Z",
    "tags": [
      "power systems",
      "analysis",
      "per-unit",
      "load flow"
    ],
    "status": "published",
    "featured_image": "https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzR8MHwxfHNlYXJjaHwxfHxzbWFydCUyMGdyaWR8ZW58MHx8fHwxNzU2NTM1MTU3fDA&ixlib=rb-4.1.0&q=85",
    "is_pinned": true
  },
  {
    "id": "note-2",
    "title": "Smart Grid Communication Protocols",
    "content": "<h2>Communication Protocols in Smart Grids</h2><p>Smart grids rely on advanced communication protocols for real-time monitoring and control. This note discusses IEC 61850, DNP3, and Modbus protocols.</p><h3>IEC 61850</h3><p>IEC 61850 is an international standard for communication networks and systems in substations. It provides:</p><ul><li>Standardized data models</li><li>Fast peer-to-peer communication (GOOSE)</li><li>Sampled values for real-time measurements</li></ul><h3>Protocol Comparison</h3><table class=\"professional-table-content\" style=\"width: 100%; border-collapse: collapse;\"><thead><tr><th style=\"border: 1px solid #e5e7eb; padding: 12px;\">Protocol</th><th style=\"border: 1px solid #e5e7eb; padding: 12px;\">Speed</th><th style=\"border: 1px solid #e5e7eb; padding: 12px;\">Application</th></tr></thead><tbody><tr><td style=\"border: 1px solid #e5e7eb; padding: 12px;\">IEC 61850</td><td style=\"border: 1px solid #e5e7eb; padding: 12px;\">4ms</td><td style=\"border: 1px solid #e5e7eb; padding: 12px;\">Substation Automation</td></tr><tr><td style=\"border: 1px solid #e5e7eb; padding: 12px;\">DNP3</td><td style=\"border: 1px solid #e5e7eb; padding: 12px;\">100ms</td><td style=\"border: 1px solid #e5e7eb; padding: 12px;\">SCADA Systems</td></tr><tr><td style=\"border: 1px solid #e5e7eb; padding: 12px;\">Modbus</td><td style=\"border: 1px solid #e5e7eb; padding: 12px;\">250ms</td><td style=\"border: 1px solid #e5e7eb; padding: 12px;\">Industrial Devices</td></tr></tbody></table>",
    "excerpt": "Overview of IEC 61850, DNP3, and Modbus protocols used in smart grid systems.",
    "author": "Dr. Amirul Islam",
    "subject": "Smart Grid Technologies",
    "published_date": "2025-01-08T14:30:00.000Z",
    "tags": [
      "smart grid",
      "communication",
      "IEC 61850",
      "protocols"
    ],
    "status": "published",
    "featured_image": "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzV8MHwxfHNlYXJjaHw2fHxBSSUyMHRlY2hub2xvZ3l8ZW58MHx8fHwxNjk3MDI3MDAwfDA&ixlib=rb-4.1.0&q=85",
    "is_pinned": false
  },
  {
    "id": "note-3",
    "title": "Renewable Energy Integration Challenges",
    "content": "<h2>Challenges in Renewable Energy Integration</h2><p>Integrating renewable energy sources into the power grid presents several technical challenges that need to be addressed for stable operation.</p><h3>Key Challenges</h3><ol><li><strong>Intermittency:</strong> Solar and wind power are inherently variable</li><li><strong>Voltage Regulation:</strong> Distributed generation can cause voltage fluctuations</li><li><strong>Frequency Stability:</strong> Loss of inertia from rotating machines</li><li><strong>Power Quality:</strong> Harmonics from power electronic converters</li></ol><h3>Solutions</h3><blockquote>Energy storage systems and advanced inverter technologies are key enablers for high renewable penetration in power grids.</blockquote><p>Modern solutions include battery energy storage systems (BESS), flexible AC transmission systems (FACTS), and advanced grid-forming inverters.</p>",
    "excerpt": "Technical challenges and solutions for integrating renewable energy into power grids.",
    "author": "Dr. A. S. Nazmul Huda",
    "subject": "Renewable Energy Integration",
    "published_date": "2025-01-05T09:00:00.000Z",
    "tags": [
      "renewable energy",
      "grid integration",
      "challenges",
      "solutions"
    ],
    "status": "published",
    "featured_image": "https://images.unsplash.com/photo-1497435334941-8c899ee9e8e9?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzV8MHwxfHNlYXJjaHwyfHxyZW5ld2FibGV8ZW58MHx8fHwxNzU2NTM1MTY0fDA&ixlib=rb-4.1.0&q=85",
    "is_pinned": false
  }
];

const PHOTOS = [
  {
    "url": "https://images.unsplash.com/photo-1655300256620-680cb0f1cec3?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzh8MHwxfHNlYXJjaHwyfHxzdXN0YWluYWJsZSUyMGVuZXJneSUyMHJlc2VhcmNoJTIwbGFib3JhdG9yeXxlbnwwfHx8fDE3NTY2NTQxNDl8MA&ixlib=rb-4.1.0&q=85",
    "category": "Renewable Energy",
    "title": "Solar Panel Installation Research"
  },
  {
    "url": "https://images.unsplash.com/photo-1639313521811-fdfb1c040ddb?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzh8MHwxfHNlYXJjaHw0fHxzdXN0YWluYWJsZSUyMGVuZXJneSUyMHJlc2VhcmNoJTIwbGFib3JhdG9yeXxlbnwwfHx8fDE3NTY2NTQxNDl8MA&ixlib=rb-4.1.0&q=85",
    "category": "Smart Grid",
    "title": "Control Room Monitoring"
  },
  {
    "url": "https://images.pexels.com/photos/3861435/pexels-photo-3861435.jpeg",
    "category": "Research Activities",
    "title": "Laboratory Research Work"
  },
  {
    "url": "https://images.unsplash.com/photo-1606206873764-fd15e242df52?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzV8MHwxfHNlYXJjaHwxfHxyZXNlYXJjaCUyMGxhYm9yYXRvcnl8ZW58MHx8fHwxNzU2NjU0MTU2fDA&ixlib=rb-4.1.0&q=85",
    "category": "Research Activities",
    "title": "Laboratory Equipment Analysis"
  },
  {
    "url": "https://images.unsplash.com/photo-1608037222011-cbf484177126?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzV8MHwxfHNlYXJjaHw0fHxyZXNlYXJjaCUyMGxhYm9yYXRvcnl8ZW58MHx8fHwxNzU2NjU0MTU2fDA&ixlib=rb-4.1.0&q=85",
    "category": "Research Activities",
    "title": "University Laboratory Environment"
  },
  {
    "url": "https://images.pexels.com/photos/8539753/pexels-photo-8539753.jpeg",
    "category": "Research Activities",
    "title": "Professional Research Activities"
  },
  {
    "url": "https://images.unsplash.com/photo-1632103996718-4a47cf68b75e?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2NDF8MHwxfHNlYXJjaHwxfHxzdXN0YWluYWJsZSUyMGVuZXJneXxlbnwwfHx8fDE3NTY1MzUxNTJ8MA&ixlib=rb-4.1.0&q=85",
    "category": "Renewable Energy",
    "title": "Wind Turbine Research"
  },
  {
    "url": "https://images.unsplash.com/photo-1466611653911-95081537e5b7?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2NDF8MHwxfHNlYXJjaHwyfHxzdXN0YWluYWJsZSUyMGVuZXJneXxlbnwwfHx8fDE3NTY1MzUxNTJ8MA&ixlib=rb-4.1.0&q=85",
    "category": "Renewable Energy",
    "title": "Wind Farm Installation"
  },
  {
    "url": "https://images.unsplash.com/photo-1497435334941-8c899ee9e8e9?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzV8MHwxfHNlYXJjaHwyfHxyZW5ld2FibGV8ZW58MHx8fHwxNzU2NTM1MTY0fDA&ixlib=rb-4.1.0&q=85",
    "category": "Renewable Energy",
    "title": "Solar Panel Farm"
  },
  {
    "url": "https://images.unsplash.com/photo-1467533003447-e295ff1b0435?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzV8MHwxfHNlYXJjaHw0fHxyZW5ld2FibGV8ZW58MHx8fHwxNzU2NTM1MTY0fDA&ixlib=rb-4.1.0&q=85",
    "category": "Renewable Energy",
    "title": "Modern Wind Turbines"
  },
  {
    "url": "https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzR8MHwxfHNlYXJjaHwxfHxzbWFydCUyMGdyaWR8ZW58MHx8fHwxNzU2NTM1MTU3fDA&ixlib=rb-4.1.0&q=85",
    "category": "Smart Grid",
    "title": "Power Transmission Infrastructure"
  }
];

// Fixed ids keep the photos in this order.
export const GALLERY = PHOTOS.map((photo, i) => ({ ...photo, id: `photo-${String(i + 1).padStart(2, '0')}` }));

const unsplash = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=720&q=55`;
export const HOME_SLIDES = [
  { id: 'slide-1', image: unsplash('photo-1497435334941-8c899ee9e8e9'), title: 'Solar Energy Infrastructure', description: 'Advanced photovoltaic systems' },
  { id: 'slide-2', image: unsplash('photo-1467533003447-e295ff1b0435'), title: 'Modern Wind Technology', description: 'Efficient wind energy generation' },
  { id: 'slide-3', image: unsplash('photo-1473341304170-971dccb5ac1e'), title: 'Smart Grid Infrastructure', description: 'Next-generation power systems' },
  { id: 'slide-4', image: unsplash('photo-1466611653911-95081537e5b7'), title: 'Sustainable Energy Systems', description: 'Clean energy solutions' },
];

export const DEFAULT_SETTINGS = {
  logo: '/sesg-mark.svg',
  logo_on_dark: '/sesg-mark-transparent.svg',
  google_calendar_url: 'https://calendar.google.com/calendar/embed?src=en.bd%23holiday%40group.v.calendar.google.com&ctz=Asia%2FDhaka',
  project_date_display: 'dateRange',
  project_date_format: 'monthYear',
  contact_emails: ['A. S. Nazmul Huda, PhD; nazmul.huda@bracu.ac.bd', 'Shameem Ahmad, PhD; shameem.ahmad@bracu.ac.bd'],
  certificate_instructors: 'A. S. Nazmul Huda, PhD (Associate Professor, Department of EEE, BRAC University) and Shameem Ahmad, PhD (Associate Professor, Department of EEE, BRAC University)',
  certificate_issuers: ['Professor Arshad Mahmud Chowdhury, PhD; Pro Vice-Chancellor, BRAC University', 'Professor Md. Mosaddequr Rahman, PhD; Chairperson, Department of EEE, BRAC University'],
};

export const OBJECTIVES = [
  'Bridge the gap between research and real-world applications.',
  'Optimize power network efficiency and reliability.',
  'Advance renewable energy integration technologies.',
  'Create sustainable microgrids for distributed energy systems.',
  'Develop Energy Storage and EV Integration Systems.',
  'Enhance Cybersecurity and AI Measures for Power Grid Protection.',
  'Promote Sustainable Energy Policy and Economics.',
];

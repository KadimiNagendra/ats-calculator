export interface ContactInfo {
  name: string;
  email: string;
  phone: string;
  linkedin: string;
  github: string;
  website: string;
  location: string;
}

export interface ExperienceItem {
  company: string;
  position: string;
  location: string;
  duration: string;
  highlights: string[];
  tech?: string;
}

export interface EducationItem {
  degree: string;
  institution: string;
  location: string;
  duration: string;
  gpa?: string;
}

export interface ProjectItem {
  name: string;
  tech?: string;
  description: string;
  link?: string;
}

export interface CertificationItem {
  name: string;
  issuer: string;
  date: string;
  link?: string;
}

export interface ParsedResume {
  name: string;
  contact: ContactInfo;
  summary: string;
  skills: string[];
  experience: ExperienceItem[];
  education: EducationItem[];
  projects: ProjectItem[];
  certifications: CertificationItem[];
}

export type TemplateStyle = 'google' | 'microsoft' | 'meta' | 'amazon' | 'apple' | 'startup' | 'netflix' | 'stripe' | 'harvard' | 'airbnb' | 'tesla' | 'standard';

export const TEMPLATE_PRESETS = [
  { id: 'google', name: 'Google (Classic ATS)', color: '#1a1a1a', desc: 'Strict, minimalist single-column layout prioritizing high text scan speed and readability.', font: 'Arial, Helvetica, sans-serif' },
  { id: 'microsoft', name: 'Microsoft (Modern Corp)', color: '#0078d4', desc: 'Professional navy highlights, clean left-border lines, and balanced modern layouts.', font: '"Segoe UI", Tahoma, sans-serif' },
  { id: 'meta', name: 'Meta (Tech Bold)', color: '#008080', desc: 'Teal colors with action verbs highlighted, optimized for impact statement presentation.', font: 'Inter, system-ui, sans-serif' },
  { id: 'amazon', name: 'Amazon (Data Metrics)', color: '#e47911', desc: 'Serif font with tight borders, built for detail-dense STAR achievement bullet listings.', font: '"Times New Roman", Georgia, serif' },
  { id: 'apple', name: 'Apple (Designer)', color: '#1d1d1f', desc: 'Asymmetrical spacing, high-end sans-serif fonts, charcoal text, and clean modern details.', font: '"Helvetica Neue", Arial, sans-serif' },
  { id: 'startup', name: 'Startup (Two-Column)', color: '#6366f1', desc: 'Modern side-column structure for technical skills and certificates alongside a timeline.', font: 'Outfit, "Plus Jakarta Sans", sans-serif' },
  { id: 'netflix', name: 'Netflix (Bold Tech)', color: '#e50914', desc: 'Netflix style red underlines, structured margins, and highly legible custom dark layout details.', font: 'Inter, system-ui, sans-serif' },
  { id: 'stripe', name: 'Stripe (Developer Monospace)', color: '#635bff', desc: 'Monospace labels for technical skills, gradient left accent borders, and modern geometric styling.', font: 'Outfit, monospace, sans-serif' },
  { id: 'harvard', name: 'Harvard (Academic Executive)', color: '#a51c30', desc: 'Elegant traditional Garamond/Georgia serif font, classic lines, and formal double-column margins.', font: 'Georgia, Garamond, serif' },
  { id: 'airbnb', name: 'Airbnb (Creative Coral)', color: '#ff5a5f', desc: 'Modern minimalist design with rounded visual details and warm, friendly accents.', font: 'Inter, "Outfit", sans-serif' },
  { id: 'tesla', name: 'Tesla (Sleek Engineering)', color: '#cc0000', desc: 'High-contrast engineering layout with bold red-grey headings and a direct layout.', font: '"Outfit", "Helvetica Neue", sans-serif' },
  { id: 'standard', name: 'Standard (ATS Compliant)', color: '#4b5563', desc: 'Traditional ATS-friendly design with simple headings and clear formatting optimized for automatic parsers.', font: 'Arial, Helvetica, sans-serif' },
] as const;

export function cleanMarkdown(text: string): string {
  if (!text) return '';
  return text
    .replace(/^#+\s+/g, '') // remove heading markers like #, ##, ###
    .replace(/\*\*([^*]+)\*\*/g, '$1') // remove bold asterisks **text**
    .replace(/\*([^*]+)\*/g, '$1') // remove italic asterisks *text*
    .replace(/__([^_]+)__/g, '$1') // remove bold underscores __text__
    .replace(/_([^_]+)_/g, '$1') // remove italic underscores _text_
    .replace(/`([^`]+)`/g, '$1') // remove inline code backticks
    .trim();
}

export function parseResumeText(text: string): ParsedResume {
  if (!text) {
    return {
      name: '',
      contact: { name: '', email: '', phone: '', linkedin: '', github: '', website: '', location: '' },
      summary: '',
      skills: [],
      experience: [],
      education: [],
      projects: [],
      certifications: []
    };
  }

  const lines = text.split('\n').map(l => l.trim());
  const sections: { [key: string]: string[] } = {
    header: [],
    summary: [],
    skills: [],
    experience: [],
    education: [],
    projects: [],
    certifications: [],
  };

  let currentSection = 'header';

  for (const line of lines) {
    if (!line) continue;

    // Skip AI prompt meta-text lines or instructions
    const rawLower = line.toLowerCase();
    if (
      rawLower.includes('rewritten resume text') ||
      rawLower.includes('rewritten resume:') ||
      rawLower.includes('short notes') ||
      rawLower.includes('major improvements') ||
      rawLower.includes('improvements:') ||
      rawLower.includes('preserves facts') ||
      (rawLower.startsWith('1.') && rawLower.includes('resume')) ||
      (rawLower.startsWith('2.') && rawLower.includes('notes'))
    ) {
      continue;
    }

    // Clean markdown bold/italics, bullet symbols, number prefixes, and hashes to check for section titles
    const cleanedLineForCheck = cleanMarkdown(
      line
        .replace(/^#+\s*/, '')
        .replace(/^[-*•◦▪]\s*/, '')
        .replace(/^\d+\.\s*/, '')
    ).trim();

    const lower = cleanedLineForCheck.toLowerCase();

    // Detect section boundaries
    if (
      lower === 'professional summary' ||
      lower === 'summary' ||
      lower === 'profile' ||
      lower === 'about me' ||
      lower === 'objective' ||
      lower.startsWith('summary:')
    ) {
      currentSection = 'summary';
      continue;
    } else if (
      lower === 'skills' ||
      lower === 'technical skills' ||
      lower === 'core competencies' ||
      lower === 'skills & tools' ||
      lower === 'skills:'
    ) {
      currentSection = 'skills';
      continue;
    } else if (
      lower === 'experience' ||
      lower === 'work experience' ||
      lower === 'professional experience' ||
      lower === 'employment history' ||
      lower === 'employment' ||
      lower === 'work history'
    ) {
      currentSection = 'experience';
      continue;
    } else if (
      lower === 'education' ||
      lower === 'academic background' ||
      lower === 'academic qualifications' ||
      lower === 'education:'
    ) {
      currentSection = 'education';
      continue;
    } else if (
      lower === 'projects' ||
      lower === 'key projects' ||
      lower === 'personal projects' ||
      lower === 'academic projects' ||
      lower === 'projects:'
    ) {
      currentSection = 'projects';
      continue;
    } else if (
      lower === 'certifications' ||
      lower === 'certificates' ||
      lower === 'licenses' ||
      lower === 'certifications & licenses' ||
      lower === 'certifications:'
    ) {
      currentSection = 'certifications';
      continue;
    }

    sections[currentSection].push(line);
  }

  // Header Parsing
  let name = 'Your Name';
  const contact: ContactInfo = {
    name: '',
    email: '',
    phone: '',
    linkedin: '',
    github: '',
    website: '',
    location: '',
  };

  if (sections.header.length > 0) {
    name = cleanMarkdown(sections.header[0]);
    contact.name = name;

    // Look for contact info in the remaining header lines
    for (let i = 1; i < Math.min(sections.header.length, 6); i++) {
      const line = sections.header[i];
      const tokens = line.split(/\s*(?:\|| - | • |\t)\s*/);
      for (const token of tokens) {
        const cleanedToken = cleanMarkdown(token).trim();
        if (!cleanedToken) continue;

        const emailMatch = cleanedToken.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
        if (emailMatch && !contact.email) {
          contact.email = emailMatch[0];
          continue;
        }

        const phoneMatch = cleanedToken.match(/(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/);
        if (phoneMatch && !contact.phone) {
          contact.phone = phoneMatch[0];
          continue;
        }

        if (cleanedToken.toLowerCase().includes('github.com')) {
          const gh = cleanedToken.match(/github\.com\/[a-zA-Z0-9-_]+/);
          contact.github = gh ? 'https://' + gh[0] : cleanedToken;
        } else if (cleanedToken.toLowerCase().includes('linkedin.com')) {
          const li = cleanedToken.match(/linkedin\.com\/in\/[a-zA-Z0-9-_]+/);
          contact.linkedin = li ? 'https://' + li[0] : cleanedToken;
        } else if (cleanedToken.toLowerCase().includes('http') || cleanedToken.toLowerCase().includes('www')) {
          if (!contact.website) contact.website = cleanedToken;
        } else if (cleanedToken.length < 35) {
          if (!contact.location) contact.location = cleanedToken;
        }
      }
    }
  }

  // Summary Parsing
  const summary = cleanMarkdown(sections.summary.join(' '));

  // Skills Parsing
  let skills: string[] = [];
  if (sections.skills.length > 0) {
    skills = sections.skills.flatMap(line =>
      line.split(/[,;\u2022|]/).map(s => cleanMarkdown(s)).filter(Boolean)
    );
  }

  // Experience Parsing
  const experience: ExperienceItem[] = [];
  let currentExp: ExperienceItem | null = null;

  for (const line of sections.experience) {
    const isBullet = line.startsWith('-') || line.startsWith('*') || line.startsWith('•') || line.startsWith('◦') || line.startsWith('▪');

    if (isBullet) {
      if (!currentExp) {
        currentExp = { company: 'Company', position: 'Software Engineer', location: '', duration: '', highlights: [] };
        experience.push(currentExp);
      }
      currentExp.highlights.push(cleanMarkdown(line.replace(/^[-*•◦▪]\s*/, '')));
    } else {
      // Extract duration dates like (2020 - Present) if matching pattern
      let duration = '';
      let remainingLine = line;
      
      const dateMatch = line.match(/\(?\b(19|20)\d{2}\b\s*[-–—]\s*(?:\b(19|20)\d{2}\b|Present)\)?/i);
      if (dateMatch) {
        duration = dateMatch[0].replace(/[()]/g, '').trim();
        remainingLine = line.replace(dateMatch[0], '').trim();
      }

      // Extract tech stack in parentheses if present
      let tech = '';
      const techMatch = remainingLine.match(/\(([^)]+)\)/);
      if (techMatch) {
        tech = techMatch[1];
        remainingLine = remainingLine.replace(techMatch[0], '').trim();
      }
      
      // Clean up brackets, leading/trailing separators
      remainingLine = remainingLine.replace(/^\s*[|,\-–—]\s*/, '').replace(/\s*[|,\-–—]\s*$/, '').trim();
      
      // Split remaining parts by clear separators: space-hyphen-space, comma, or pipe
      const parts = remainingLine.split(/\s*(?:\|| - | – | — |,)\s*/).map(p => p.trim()).filter(Boolean);
      
      let position = 'Software Engineer';
      let company = 'Company';
      let location = '';

      if (parts.length >= 3) {
        position = parts[0];
        company = parts[1];
        location = parts.slice(2).join(', ');
      } else if (parts.length === 2) {
        position = parts[0];
        company = parts[1];
      } else if (parts.length === 1) {
        position = parts[0];
      }

      currentExp = {
        company: cleanMarkdown(company),
        position: cleanMarkdown(position),
        location: cleanMarkdown(location),
        duration: cleanMarkdown(duration) || 'Present',
        highlights: [],
        tech: cleanMarkdown(tech) || undefined
      };
      experience.push(currentExp);
    }
  }

  // Education Parsing
  const education: EducationItem[] = [];
  let currentEdu: EducationItem | null = null;

  for (const line of sections.education) {
    const isDetail = line.toLowerCase().includes('gpa') || line.toLowerCase().includes('minor') || line.startsWith('-') || line.startsWith('*');

    if (isDetail && currentEdu) {
      const gpaMatch = line.match(/gpa:?\s*([0-9.]+)/i);
      if (gpaMatch) {
        currentEdu.gpa = gpaMatch[1];
      }
    } else {
      let gpa = '';
      let duration = '';
      let remainingLine = line;
      
      const gpaMatch = line.match(/gpa:?\s*([0-9.]+)/i);
      if (gpaMatch) {
        gpa = gpaMatch[1];
        remainingLine = remainingLine.replace(gpaMatch[0], '').trim();
      }

      const dateMatch = remainingLine.match(/\(?\b(19|20)\d{2}\b\s*[-–—]\s*(?:\b(19|20)\d{2}\b|Present)\)?/i);
      if (dateMatch) {
        duration = dateMatch[0].replace(/[()]/g, '').trim();
        remainingLine = remainingLine.replace(dateMatch[0], '').trim();
      }
      
      remainingLine = remainingLine.replace(/^\s*[|,\-–—]\s*/, '').replace(/\s*[|,\-–—]\s*$/, '').trim();
      
      const parts = remainingLine.split(/\s*(?:\|| - | – | — |,)\s*/).map(p => p.trim()).filter(Boolean);
      let degree = 'Degree';
      let institution = 'University';
      let location = '';

      if (parts.length >= 3) {
        degree = parts[0];
        institution = parts[1];
        location = parts.slice(2).join(', ');
      } else if (parts.length === 2) {
        degree = parts[0];
        institution = parts[1];
      } else if (parts.length === 1) {
        degree = parts[0];
      }

      currentEdu = {
        degree: cleanMarkdown(degree),
        institution: cleanMarkdown(institution),
        duration: cleanMarkdown(duration),
        location: cleanMarkdown(location),
        gpa: gpa || undefined
      };
      education.push(currentEdu);
    }
  }

  // Projects Parsing
  const projects: ProjectItem[] = [];
  let currentProj: ProjectItem | null = null;

  for (const line of sections.projects) {
    const isBullet = line.startsWith('-') || line.startsWith('*') || line.startsWith('•') || line.startsWith('◦') || line.startsWith('▪');

    if (isBullet) {
      if (!currentProj) {
        currentProj = { name: 'Project Name', tech: '', description: '' };
        projects.push(currentProj);
      }
      const bulletText = line.replace(/^[-*•◦▪]\s*/, '');
      currentProj.description += (currentProj.description ? '\n' : '') + cleanMarkdown(bulletText);
    } else {
      let name = line;
      let tech = '';
      let link = '';

      const techMatch = line.match(/\(([^)]+)\)/);
      if (techMatch) {
        tech = techMatch[1];
        name = name.replace(techMatch[0], '').trim();
      }

      const urlMatch = name.match(/(?:https?:\/\/)?(?:github\.com|www\.)\S+/i);
      if (urlMatch) {
        link = urlMatch[0];
        name = name.replace(urlMatch[0], '').trim();
      }

      name = name.replace(/^\s*[|,\-–—]\s*/, '').replace(/\s*[|,\-–—]\s*$/, '').trim();

      currentProj = {
        name: cleanMarkdown(name),
        tech: cleanMarkdown(tech),
        description: '',
        link: cleanMarkdown(link)
      };
      projects.push(currentProj);
    }
  }

  // Certifications Parsing
  const certifications: CertificationItem[] = [];
  let currentCert: CertificationItem | null = null;

  if (sections.certifications) {
    for (const line of sections.certifications) {
      const isBullet = line.startsWith('-') || line.startsWith('*') || line.startsWith('•') || line.startsWith('◦') || line.startsWith('▪');

      if (isBullet) {
        const bulletText = cleanMarkdown(line.replace(/^[-*•◦▪]\s*/, ''));
        if (!currentCert) {
          currentCert = { name: bulletText, issuer: '', date: '' };
          certifications.push(currentCert);
        } else {
          currentCert.name += ' - ' + bulletText;
        }
      } else {
        let link = '';
        let date = '';
        let remainingLine = line;

        const urlMatch = line.match(/(?:https?:\/\/)?(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}\/\S*/);
        if (urlMatch) {
          link = urlMatch[0];
          remainingLine = remainingLine.replace(urlMatch[0], '').trim();
        }

        const dateMatch = remainingLine.match(/\b(19|20)\d{2}\b/);
        if (dateMatch) {
          date = dateMatch[0];
          remainingLine = remainingLine.replace(dateMatch[0], '').trim();
        }

        remainingLine = remainingLine.replace(/^\s*[|,\-–—]\s*/, '').replace(/\s*[|,\-–—]\s*$/, '').trim();

        const parts = remainingLine.split(/\s*(?:\|| - | – | — |,)\s*/).map(p => p.trim()).filter(Boolean);
        let certName = 'Certification';
        let issuer = '';

        if (parts.length >= 2) {
          certName = parts[0];
          issuer = parts[1];
        } else if (parts.length === 1) {
          certName = parts[0];
        }

        currentCert = {
          name: cleanMarkdown(certName),
          issuer: cleanMarkdown(issuer),
          date: cleanMarkdown(date),
          link: cleanMarkdown(link),
        };
        certifications.push(currentCert);
      }
    }
  }

  return {
    name: name || 'Your Name',
    contact,
    summary,
    skills,
    experience: experience.length > 0 ? experience : [
      { company: 'Google', position: 'Software Engineer', location: 'Mountain View, CA', duration: '2022 - Present', highlights: ['Led development of core features using Go and React.', 'Optimized search ranking algorithms, boosting speed by 25%.'] }
    ],
    education: education.length > 0 ? education : [
      { degree: 'B.S. in Computer Science', institution: 'Stanford University', location: 'Stanford, CA', duration: '2018 - 2022', gpa: '3.9' }
    ],
    projects: projects.length > 0 ? projects : [
      { name: 'ATS Calculator', tech: 'React, FastAPI, AWS Bedrock', description: 'Developed an automated pipeline to verify resume match accuracy against target job criteria.' }
    ],
    certifications: certifications.length > 0 ? certifications : [
      { name: 'AWS Certified Cloud Practitioner', issuer: 'Amazon Web Services', date: '2023', link: '' }
    ]
  };
}

export function renderTemplateHtml(style: TemplateStyle, data: ParsedResume, triggerPrint: boolean = false): string {
  const preset = TEMPLATE_PRESETS.find(p => p.id === style) || TEMPLATE_PRESETS[0];
  const { name, contact, summary, skills, experience, education, projects, certifications } = data;

  // Render contacts line
  const contactItems = [
    contact.email,
    contact.phone,
    contact.location,
    contact.linkedin ? `<a href="${contact.linkedin}" target="_blank">LinkedIn</a>` : '',
    contact.github ? `<a href="${contact.github}" target="_blank">GitHub</a>` : '',
    contact.website ? `<a href="${contact.website}" target="_blank">Portfolio</a>` : ''
  ].filter(Boolean);

  let templateSpecificCss = '';
  let bodyHtml = '';

  // Google template styles
  if (style === 'google') {
    templateSpecificCss = `
      .header { text-align: center; margin-bottom: 20px; }
      .header h1 { font-size: 24px; font-weight: 700; margin-bottom: 6px; letter-spacing: -0.5px; }
      .contact-line { text-align: center; font-size: 10px; color: #333; margin-bottom: 15px; }
      .contact-line a { color: #111; text-decoration: none; border-bottom: 1px solid #ccc; }
      .section-title { font-size: 11px; font-weight: 700; border-bottom: 1px solid #1a1a1a; padding-bottom: 2px; margin-top: 18px; margin-bottom: 8px; text-transform: uppercase; letter-spacing: 0.5px; }
      .exp-header, .edu-header, .proj-header { display: flex; justify-content: space-between; font-weight: 700; font-size: 10.5px; margin-bottom: 2px; }
      .exp-subheader { display: flex; justify-content: space-between; font-style: italic; font-size: 10px; margin-bottom: 5px; color: #444; }
      .item-container { margin-bottom: 12px; }
      .bullet-list { margin: 4px 0 0 16px; padding: 0; }
      .bullet-list li { font-size: 10px; line-height: 1.4; margin-bottom: 3px; color: #222; }
      .skills-container { font-size: 10px; line-height: 1.5; color: #222; }
    `;

    bodyHtml = `
      <div class="header">
        <h1>${name}</h1>
        <div class="contact-line">${contactItems.join(' &nbsp;•&nbsp; ')}</div>
      </div>
      
      ${summary ? `
        <div class="section-title">Summary</div>
        <div class="skills-container">${summary}</div>
      ` : ''}

      <div class="section-title">Experience</div>
      ${experience.map(exp => `
        <div class="item-container">
          <div class="exp-header">
            <span>${exp.company}${exp.tech ? ` &nbsp;<span style="font-weight:normal; font-style:italic; font-size: 9px; color:#555;">(${exp.tech})</span>` : ''}</span>
            <span>${exp.location}</span>
          </div>
          <div class="exp-subheader">
            <span>${exp.position}</span>
            <span>${exp.duration}</span>
          </div>
          <ul class="bullet-list">
            ${exp.highlights.map(h => `<li>${h}</li>`).join('')}
          </ul>
        </div>
      `).join('')}

      <div class="section-title">Education</div>
      ${education.map(edu => `
        <div class="item-container">
          <div class="edu-header">
            <span>${edu.institution}</span>
            <span>${edu.duration}</span>
          </div>
          <div class="exp-subheader">
            <span>${edu.degree} ${edu.gpa ? `(GPA: ${edu.gpa})` : ''}</span>
            <span>${edu.location}</span>
          </div>
        </div>
      `).join('')}

      ${projects.length > 0 ? `
        <div class="section-title">Projects</div>
        ${projects.map(proj => `
          <div class="item-container">
            <div class="proj-header">
              <span>${proj.name} ${proj.tech ? `<span style="font-weight:normal; font-style:italic;">(${proj.tech})</span>` : ''}</span>
              <span>${proj.link ? `<a href="${proj.link}" target="_blank" style="font-weight:normal; font-size: 9px; text-decoration:none; color:#111;">Link</a>` : ''}</span>
            </div>
            <ul class="bullet-list">
              ${proj.description.split('\n').map(d => `<li>${d}</li>`).join('')}
            </ul>
          </div>
        `).join('')}
      ` : ''}

      ${certifications && certifications.length > 0 ? `
        <div class="section-title">Certifications</div>
        ${certifications.map(cert => `
          <div class="item-container">
            <div class="exp-header">
              <span>${cert.name}</span>
              <span>${cert.date}</span>
            </div>
            <div class="exp-subheader">
              <span>${cert.issuer}</span>
              <span>${cert.link ? `<a href="${cert.link}" target="_blank" style="font-weight:normal; font-size: 9px; text-decoration:none; color:#111;">Verify</a>` : ''}</span>
            </div>
          </div>
        `).join('')}
      ` : ''}

      <div class="section-title">Skills</div>
      <div class="skills-container">
        <strong>Skills:</strong> ${skills.join(', ')}
      </div>
    `;
  }

  // Microsoft template styles
  else if (style === 'microsoft') {
    templateSpecificCss = `
      .header { border-bottom: 3px solid #0078d4; padding-bottom: 12px; margin-bottom: 18px; }
      .header h1 { font-size: 26px; color: #0078d4; font-weight: 700; margin: 0 0 4px 0; letter-spacing: -0.5px; text-transform: uppercase; }
      .contact-grid { display: flex; flex-wrap: wrap; gap: 10px; font-size: 9.5px; color: #444; }
      .contact-grid a { color: #0078d4; text-decoration: none; font-weight: 600; }
      .section-title { font-size: 12px; font-weight: 700; color: #0078d4; margin-top: 20px; margin-bottom: 10px; border-left: 3.5px solid #0078d4; padding-left: 8px; letter-spacing: 0.5px; text-transform: uppercase; }
      .item-container { margin-bottom: 14px; padding-left: 4px; }
      .item-header { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 2px; }
      .company-name { font-weight: 700; font-size: 11px; color: #111; }
      .position-name { font-weight: 600; font-size: 10px; color: #0078d4; font-style: italic; }
      .item-meta { font-size: 9.5px; color: #555; font-weight: normal; }
      .bullet-list { margin: 4px 0 0 16px; padding: 0; }
      .bullet-list li { font-size: 9.5px; line-height: 1.5; margin-bottom: 4px; color: #2b2b2b; }
      .skills-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px; font-size: 9.5px; line-height: 1.4; }
    `;

    bodyHtml = `
      <div class="header">
        <h1>${name}</h1>
        <div class="contact-grid">
          ${contactItems.map(c => `<span>${c}</span>`).join(' &nbsp;|&nbsp; ')}
        </div>
      </div>

      ${summary ? `
        <div class="section-title">Professional Profile</div>
        <div style="font-size: 9.5px; line-height: 1.5; color: #2b2b2b; margin-bottom: 12px;">${summary}</div>
      ` : ''}

      <div class="section-title">Professional Experience</div>
      ${experience.map(exp => `
        <div class="item-container">
          <div class="item-header">
            <span class="company-name">${exp.company} &mdash; <span class="position-name">${exp.position}</span>${exp.tech ? ` &nbsp;<span style="font-weight:normal; font-style:italic; font-size: 9.5px; color:#555;">(${exp.tech})</span>` : ''}</span>
            <span class="item-meta">${exp.duration} | ${exp.location}</span>
          </div>
          <ul class="bullet-list">
            ${exp.highlights.map(h => `<li>${h}</li>`).join('')}
          </ul>
        </div>
      `).join('')}

      <div class="section-title">Education & Credentials</div>
      ${education.map(edu => `
        <div class="item-container">
          <div class="item-header">
            <span class="company-name">${edu.institution}</span>
            <span class="item-meta">${edu.duration} | ${edu.location}</span>
          </div>
          <div style="font-size: 9.5px; color: #333; margin-top: 1px;">
            ${edu.degree} ${edu.gpa ? `&nbsp;&bull;&nbsp; GPA: ${edu.gpa}` : ''}
          </div>
        </div>
      `).join('')}

      ${projects.length > 0 ? `
        <div class="section-title">Projects</div>
        ${projects.map(proj => `
          <div class="item-container">
            <div class="item-header">
              <span class="company-name">${proj.name} ${proj.tech ? `<span style="font-weight:normal; font-size:9.5px; color:#555;">(${proj.tech})</span>` : ''}</span>
              <span class="item-meta">${proj.link ? `<a href="${proj.link}" target="_blank">View Project</a>` : ''}</span>
            </div>
            <ul class="bullet-list">
              ${proj.description.split('\n').map(d => `<li>${d}</li>`).join('')}
            </ul>
          </div>
        `).join('')}
      ` : ''}

      ${certifications && certifications.length > 0 ? `
        <div class="section-title">Certifications</div>
        ${certifications.map(cert => `
          <div class="item-container">
            <div class="item-header">
              <span class="company-name">${cert.name} &mdash; <span class="position-name">${cert.issuer}</span></span>
              <span class="item-meta">${cert.date} ${cert.link ? `| <a href="${cert.link}" target="_blank">Verify</a>` : ''}</span>
            </div>
          </div>
        `).join('')}
      ` : ''}

      <div class="section-title">Technical Expertise</div>
      <div style="font-size: 9.5px; line-height: 1.5; color: #2b2b2b;">
        <strong>Skills:</strong> ${skills.join(', ')}
      </div>
    `;
  }

  // Meta template styles
  else if (style === 'meta') {
    templateSpecificCss = `
      .header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 3px solid #008080; padding-bottom: 8px; margin-bottom: 16px; }
      .header-info h1 { font-size: 26px; font-weight: 800; color: #1e293b; margin: 0 0 4px 0; letter-spacing: -0.8px; }
      .header-contacts { text-align: right; font-size: 9px; color: #475569; display: flex; flex-direction: column; gap: 2px; }
      .header-contacts a { color: #008080; text-decoration: none; font-weight: 600; }
      .section-title { font-size: 11px; font-weight: 800; color: #008080; background-color: #f0fdfa; padding: 4px 8px; margin-top: 16px; margin-bottom: 8px; border-radius: 4px; text-transform: uppercase; letter-spacing: 0.5px; }
      .item-container { margin-bottom: 12px; padding-left: 4px; }
      .item-title-row { display: flex; justify-content: space-between; font-size: 10px; font-weight: 700; color: #0f172a; margin-bottom: 2px; }
      .item-subtitle-row { display: flex; justify-content: space-between; font-size: 9.5px; color: #008080; font-weight: 600; margin-bottom: 4px; }
      .bullet-list { margin: 4px 0 0 16px; padding: 0; }
      .bullet-list li { font-size: 9.5px; line-height: 1.45; margin-bottom: 3px; color: #334155; }
      /* Bold starter words style */
      .bullet-list li::first-line { font-weight: normal; }
      .skills-container { font-size: 9.5px; line-height: 1.5; color: #334155; padding-left: 4px; }
    `;

    bodyHtml = `
      <div class="header">
        <div class="header-info">
          <h1>${name}</h1>
          <div style="font-size: 10px; color: #64748b; font-weight: 500;">${contact.location || 'Software Engineer'}</div>
        </div>
        <div class="header-contacts">
          <div>${contact.email} &nbsp;|&nbsp; ${contact.phone}</div>
          <div>
            ${[
        contact.linkedin ? `<a href="${contact.linkedin}" target="_blank">LinkedIn</a>` : '',
        contact.github ? `<a href="${contact.github}" target="_blank">GitHub</a>` : '',
        contact.website ? `<a href="${contact.website}" target="_blank">Website</a>` : ''
      ].filter(Boolean).join(' &nbsp;•&nbsp; ')}
          </div>
        </div>
      </div>

      ${summary ? `
        <div class="section-title">Profile</div>
        <div class="skills-container">${summary}</div>
      ` : ''}

      <div class="section-title">Core Experience</div>
      ${experience.map(exp => `
        <div class="item-container">
          <div class="item-title-row">
            <span>${exp.company}${exp.tech ? ` &nbsp;<span style="font-weight:500; color:#008080; font-size:9px;">[${exp.tech}]</span>` : ''}</span>
            <span style="font-weight:500; color:#64748b;">${exp.location}</span>
          </div>
          <div class="item-subtitle-row">
            <span>${exp.position}</span>
            <span>${exp.duration}</span>
          </div>
          <ul class="bullet-list">
            ${exp.highlights.map(h => {
        // Highlight the first word if it matches an action verb
        const firstWordMatch = h.match(/^(\w+)(.*)/);
        if (firstWordMatch) {
          return `<li><strong>${firstWordMatch[1]}</strong>${firstWordMatch[2]}</li>`;
        }
        return `<li>${h}</li>`;
      }).join('')}
          </ul>
        </div>
      `).join('')}

      <div class="section-title">Education</div>
      ${education.map(edu => `
        <div class="item-container">
          <div class="item-title-row">
            <span>${edu.institution}</span>
            <span style="font-weight:500; color:#64748b;">${edu.location}</span>
          </div>
          <div class="item-subtitle-row">
            <span>${edu.degree} ${edu.gpa ? `&bull; GPA: ${edu.gpa}` : ''}</span>
            <span>${edu.duration}</span>
          </div>
        </div>
      `).join('')}

      ${projects.length > 0 ? `
        <div class="section-title">Key Projects</div>
        ${projects.map(proj => `
          <div class="item-container">
            <div class="item-title-row">
              <span>${proj.name} ${proj.tech ? `<span style="font-weight:500; color:#008080; font-size:9px;">[${proj.tech}]</span>` : ''}</span>
              <span>${proj.link ? `<a href="${proj.link}" target="_blank" style="color:#008080; font-size:9px; text-decoration:none;">View Source</a>` : ''}</span>
            </div>
            <ul class="bullet-list">
              ${proj.description.split('\n').map(d => `<li>${d}</li>`).join('')}
            </ul>
          </div>
        `).join('')}
      ` : ''}

      ${certifications && certifications.length > 0 ? `
        <div class="section-title">Certifications</div>
        ${certifications.map(cert => `
          <div class="item-container">
            <div class="item-title-row">
              <span>${cert.name}</span>
              <span style="font-weight:500; color:#64748b;">${cert.date}</span>
            </div>
            <div class="item-subtitle-row">
              <span>${cert.issuer}</span>
              <span>${cert.link ? `<a href="${cert.link}" target="_blank" style="color:#008080; font-size:9px; text-decoration:none;">Verify</a>` : ''}</span>
            </div>
          </div>
        `).join('')}
      ` : ''}

      <div class="section-title">Skills & Technologies</div>
      <div class="skills-container">
        <strong>Technical Skills:</strong> ${skills.join(', ')}
      </div>
    `;
  }

  // Amazon template styles
  else if (style === 'amazon') {
    templateSpecificCss = `
      .header { text-align: center; margin-bottom: 14px; }
      .header h1 { font-size: 22px; font-weight: bold; margin: 0 0 4px 0; letter-spacing: -0.2px; }
      .contact-block { font-size: 9.5px; color: #111; margin-bottom: 10px; }
      .contact-block a { color: #111; text-decoration: underline; }
      .section-title { font-size: 11px; font-weight: bold; border-bottom: 1px solid #222; margin-top: 14px; margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.3px; }
      .item-container { margin-bottom: 10px; }
      .item-header { display: flex; justify-content: space-between; font-size: 10px; font-weight: bold; }
      .bullet-list { margin: 2px 0 0 14px; padding: 0; }
      .bullet-list li { font-size: 9.5px; line-height: 1.35; margin-bottom: 2px; color: #111; }
      .skills-container { font-size: 9.5px; line-height: 1.4; color: #111; }
    `;

    bodyHtml = `
      <div class="header">
        <h1>${name}</h1>
        <div class="contact-block">${contactItems.join(' | ')}</div>
      </div>

      ${summary ? `
        <div class="section-title">Executive Summary</div>
        <div class="skills-container" style="margin-bottom:8px;">${summary}</div>
      ` : ''}

      <div class="section-title">Work Experience</div>
      ${experience.map(exp => `
        <div class="item-container">
          <div class="item-header">
            <span>${exp.company} &mdash; ${exp.position}${exp.tech ? ` &nbsp;<span style="font-weight:normal; font-size:9px; font-style:italic;">(${exp.tech})</span>` : ''}</span>
            <span>${exp.duration}</span>
          </div>
          <div style="font-size: 8.5px; font-style: italic; color:#555; margin-bottom:2px;">${exp.location}</div>
          <ul class="bullet-list">
            ${exp.highlights.map(h => `<li>${h}</li>`).join('')}
          </ul>
        </div>
      `).join('')}

      <div class="section-title">Education</div>
      ${education.map(edu => `
        <div class="item-container">
          <div class="item-header">
            <span>${edu.institution} &mdash; ${edu.degree}</span>
            <span>${edu.duration}</span>
          </div>
          <div style="font-size: 9.5px; color:#111; margin-top:1px;">
            ${edu.location} ${edu.gpa ? `&bull; GPA: ${edu.gpa}` : ''}
          </div>
        </div>
      `).join('')}

      ${projects.length > 0 ? `
        <div class="section-title">Technical Projects</div>
        ${projects.map(proj => `
          <div class="item-container">
            <div class="item-header">
              <span>${proj.name} ${proj.tech ? `<span style="font-weight:normal; font-size:9px; font-style:italic;">(${proj.tech})</span>` : ''}</span>
              <span>${proj.link ? `<a href="${proj.link}" target="_blank" style="font-weight:normal;">Link</a>` : ''}</span>
            </div>
            <ul class="bullet-list">
              ${proj.description.split('\n').map(d => `<li>${d}</li>`).join('')}
            </ul>
          </div>
        `).join('')}
      ` : ''}

      ${certifications && certifications.length > 0 ? `
        <div class="section-title">Certifications</div>
        ${certifications.map(cert => `
          <div class="item-container">
            <div class="item-header">
              <span>${cert.name} &mdash; ${cert.issuer}</span>
              <span>${cert.date}</span>
            </div>
            ${cert.link ? `<div style="font-size: 8.5px; font-style: italic; color:#555; margin-bottom:2px;"><a href="${cert.link}" target="_blank">Verify Certification</a></div>` : ''}
          </div>
        `).join('')}
      ` : ''}

      <div class="section-title">Skills Inventory</div>
      <div class="skills-container">
        <strong>Technical Competencies:</strong> ${skills.join(', ')}
      </div>
    `;
  }

  // Apple template styles
  else if (style === 'apple') {
    templateSpecificCss = `
      .header { margin-bottom: 24px; padding-bottom: 12px; border-bottom: 1px solid #e5e5e7; }
      .header h1 { font-size: 28px; font-weight: 800; color: #1d1d1f; margin: 0 0 6px 0; letter-spacing: -0.8px; }
      .contact-flex { display: flex; flex-wrap: wrap; gap: 12px; font-size: 9.5px; color: #86868b; }
      .contact-flex a { color: #1d1d1f; text-decoration: none; border-bottom: 1px dashed #d2d2d7; }
      .section-title { font-size: 13px; font-weight: 700; color: #1d1d1f; margin-top: 22px; margin-bottom: 10px; letter-spacing: -0.2px; }
      .item-container { margin-bottom: 16px; }
      .item-meta-row { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 4px; }
      .company-text { font-weight: 700; font-size: 11.5px; color: #1d1d1f; }
      .position-text { font-weight: 500; font-size: 10.5px; color: #515154; }
      .date-text { font-size: 9.5px; color: #86868b; font-weight: normal; }
      .bullet-list { margin: 4px 0 0 16px; padding: 0; }
      .bullet-list li { font-size: 10px; line-height: 1.5; margin-bottom: 4px; color: #515154; }
      .skills-box { background-color: #f5f5f7; border-radius: 8px; padding: 10px; font-size: 10px; line-height: 1.5; color: #515154; }
    `;

    bodyHtml = `
      <div class="header">
        <h1>${name}</h1>
        <div class="contact-flex">
          ${contactItems.join(' &nbsp;&bull;&nbsp; ')}
        </div>
      </div>

      ${summary ? `
        <div class="section-title">Overview</div>
        <div style="font-size: 10px; line-height: 1.6; color: #515154; margin-bottom: 14px;">${summary}</div>
      ` : ''}

      <div class="section-title">Experience</div>
      ${experience.map(exp => `
        <div class="item-container">
          <div class="item-meta-row">
            <span class="company-text">${exp.company} &mdash; <span class="position-text">${exp.position}</span>${exp.tech ? ` &nbsp;<span style="font-weight:normal; font-size:9.5px; color:#86868b;">(${exp.tech})</span>` : ''}</span>
            <span class="date-text">${exp.duration} | ${exp.location}</span>
          </div>
          <ul class="bullet-list">
            ${exp.highlights.map(h => `<li>${h}</li>`).join('')}
          </ul>
        </div>
      `).join('')}

      <div class="section-title">Education</div>
      ${education.map(edu => `
        <div class="item-container">
          <div class="item-meta-row">
            <span class="company-text">${edu.institution}</span>
            <span class="date-text">${edu.duration} | ${edu.location}</span>
          </div>
          <div style="font-size: 10px; color: #515154; margin-top: 2px;">
            ${edu.degree} ${edu.gpa ? `&bull; GPA: ${edu.gpa}` : ''}
          </div>
        </div>
      `).join('')}

      ${projects.length > 0 ? `
        <div class="section-title">Featured Projects</div>
        ${projects.map(proj => `
          <div class="item-container">
            <div class="item-meta-row">
              <span class="company-text">${proj.name} ${proj.tech ? `<span style="font-weight:normal; font-size:10px; color:#86868b;">(${proj.tech})</span>` : ''}</span>
              <span class="date-text">${proj.link ? `<a href="${proj.link}" target="_blank" style="color:#1d1d1f; text-decoration:none;">View</a>` : ''}</span>
            </div>
            <ul class="bullet-list">
              ${proj.description.split('\n').map(d => `<li>${d}</li>`).join('')}
            </ul>
          </div>
        `).join('')}
      ` : ''}

      ${certifications && certifications.length > 0 ? `
        <div class="section-title">Certifications</div>
        ${certifications.map(cert => `
          <div class="item-container">
            <div class="item-meta-row">
              <span class="company-text">${cert.name}</span>
              <span class="date-text">${cert.date}</span>
            </div>
            <div style="font-size: 10px; color: #515154; margin-top: 2px;">
              ${cert.issuer} ${cert.link ? `&bull; <a href="${cert.link}" target="_blank">Verify</a>` : ''}
            </div>
          </div>
        `).join('')}
      ` : ''}

      <div class="section-title">Skills & Capabilities</div>
      <div class="skills-box">
        <strong>Core Skills:</strong> ${skills.join(', ')}
      </div>
    `;
  }

  // Startup (Two Column) template styles
  else if (style === 'startup') {
    templateSpecificCss = `
      .header { background: linear-gradient(135deg, #4f46e5, #06b6d4); color: white; padding: 24px; border-radius: 12px; margin-bottom: 20px; }
      .header h1 { font-size: 26px; font-weight: 800; margin: 0 0 6px 0; letter-spacing: -0.5px; }
      .header-meta { font-size: 10px; opacity: 0.95; display: flex; flex-wrap: wrap; gap: 12px; }
      .header-meta a { color: white; text-decoration: underline; }
      .columns-wrapper { display: flex; gap: 20px; }
      .left-col { width: 30%; border-right: 1px solid #e5e7eb; padding-right: 16px; flex-shrink: 0; }
      .right-col { width: 70%; }
      .section-title { font-size: 11px; font-weight: 800; color: #4f46e5; margin-top: 16px; margin-bottom: 8px; text-transform: uppercase; letter-spacing: 0.5px; }
      .right-col .section-title { margin-top: 0; margin-bottom: 12px; border-bottom: 2px solid #f3f4f6; padding-bottom: 4px; }
      .item-container { margin-bottom: 14px; }
      .item-header { font-size: 11px; font-weight: 700; color: #111827; display: flex; justify-content: space-between; }
      .item-sub { font-size: 9.5px; font-weight: 600; color: #4f46e5; margin-bottom: 4px; }
      .item-date { font-size: 8.5px; color: #6b7280; font-weight: normal; }
      .bullet-list { margin: 4px 0 0 14px; padding: 0; }
      .bullet-list li { font-size: 9.5px; line-height: 1.4; margin-bottom: 3px; color: #374151; }
      .sidebar-section { margin-bottom: 16px; }
      .sidebar-title { font-size: 9.5px; font-weight: 800; color: #4f46e5; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 6px; }
      .skills-list { display: flex; flex-wrap: wrap; gap: 4px; margin: 0; padding: 0; list-style: none; }
      .skills-list li { font-size: 8.5px; background-color: #e0e7ff; color: #4338ca; padding: 2px 6px; border-radius: 4px; font-weight: 600; }
      .sidebar-text { font-size: 9px; line-height: 1.4; color: #4b5563; }
    `;

    bodyHtml = `
      <div class="header">
        <h1>${name}</h1>
        <div class="header-meta">
          ${contactItems.join(' &nbsp;•&nbsp; ')}
        </div>
      </div>

      <div class="columns-wrapper">
        <div class="left-col">
          ${summary ? `
            <div class="sidebar-section">
              <div class="sidebar-title">Profile</div>
              <div class="sidebar-text">${summary}</div>
            </div>
          ` : ''}
          
          <div class="sidebar-section">
            <div class="sidebar-title">Expertise</div>
            <ul class="skills-list">
              ${skills.map(s => `<li>${s}</li>`).join('')}
            </ul>
          </div>

          <div class="sidebar-section">
            <div class="sidebar-title">Education</div>
            ${education.map(edu => `
              <div style="margin-bottom:8px;">
                <div style="font-size: 9.5px; font-weight:700; color:#111;">${edu.degree}</div>
                <div style="font-size: 8.5px; color:#4b5563;">${edu.institution}</div>
                <div style="font-size: 8px; color:#9ca3af; margin-top:1px;">${edu.duration}</div>
              </div>
            `).join('')}
          </div>

          ${certifications && certifications.length > 0 ? `
            <div class="sidebar-section">
              <div class="sidebar-title">Certifications</div>
              ${certifications.map(cert => `
                <div style="margin-bottom:8px;">
                  <div style="font-size: 9.5px; font-weight:700; color:#111;">${cert.name}</div>
                  <div style="font-size: 8.5px; color:#4b5563;">${cert.issuer}</div>
                  <div style="font-size: 8px; color:#9ca3af; margin-top:1px;">${cert.date}</div>
                </div>
              `).join('')}
            </div>
          ` : ''}
        </div>

        <div class="right-col">
          <div class="section-title">Experience</div>
          ${experience.map(exp => `
            <div class="item-container">
              <div class="item-header">
                <span>${exp.company}</span>
                <span class="item-date">${exp.duration}</span>
              </div>
              <div class="item-sub">${exp.position} &bull; <span style="font-weight:normal; color:#6b7280; font-size:8.5px;">${exp.location}</span>${exp.tech ? ` &bull; <span style="font-weight:600; color:#4f46e5; font-size:8.5px;">[${exp.tech}]</span>` : ''}</div>
              <ul class="bullet-list">
                ${exp.highlights.map(h => `<li>${h}</li>`).join('')}
              </ul>
            </div>
          `).join('')}

          ${projects.length > 0 ? `
            <div class="section-title" style="margin-top:16px;">Key Projects</div>
            ${projects.map(proj => `
              <div class="item-container">
                <div class="item-header">
                  <span>${proj.name} ${proj.tech ? `<span style="font-weight:normal; font-size:8.5px; color:#6b7280;">(${proj.tech})</span>` : ''}</span>
                  <span class="item-date">${proj.link ? `<a href="${proj.link}" target="_blank" style="color:#4f46e5; text-decoration:none;">Link</a>` : ''}</span>
                </div>
                <ul class="bullet-list">
                  ${proj.description.split('\n').map(d => `<li>${d}</li>`).join('')}
                </ul>
              </div>
            `).join('')}
          ` : ''}
        </div>
      </div>
    `;
  }

  // Netflix template styles
  else if (style === 'netflix') {
    templateSpecificCss = `
      .header { border-bottom: 3px solid #e50914; padding-bottom: 12px; margin-bottom: 18px; }
      .header h1 { font-size: 26px; color: #111; font-weight: 800; margin: 0 0 4px 0; letter-spacing: -0.5px; }
      .contact-grid { display: flex; flex-wrap: wrap; gap: 10px; font-size: 9.5px; color: #555; }
      .contact-grid a { color: #e50914; text-decoration: none; }
      .section-title { font-size: 11px; font-weight: 800; color: #111; margin-top: 18px; margin-bottom: 8px; border-bottom: 2px solid #e50914; padding-bottom: 3px; text-transform: uppercase; letter-spacing: 0.5px; }
      .item-container { margin-bottom: 12px; }
      .item-header { display: flex; justify-content: space-between; font-weight: 700; font-size: 10.5px; }
      .item-sub { display: flex; justify-content: space-between; font-style: italic; font-size: 9.5px; color: #444; margin-bottom: 4px; }
      .bullet-list { margin: 4px 0 0 14px; padding: 0; }
      .bullet-list li { font-size: 9.5px; line-height: 1.4; margin-bottom: 3px; color: #222; }
      .bullet-list li::marker { color: #e50914; }
      .skills-container { font-size: 9.5px; line-height: 1.4; color: #222; }
    `;

    bodyHtml = `
      <div class="header">
        <h1>${name}</h1>
        <div class="contact-grid">${contactItems.join(' &nbsp;|&nbsp; ')}</div>
      </div>
      
      ${summary ? `
        <div class="section-title">Summary</div>
        <div class="skills-container">${summary}</div>
      ` : ''}

      <div class="section-title">Work Experience</div>
      ${experience.map(exp => `
        <div class="item-container">
          <div class="item-header">
            <span>${exp.company}${exp.tech ? ` &nbsp;<span style="font-weight:normal; font-style:italic; font-size:9.5px; color:#e50914;">(${exp.tech})</span>` : ''}</span>
            <span>${exp.location}</span>
          </div>
          <div class="item-sub">
            <span>${exp.position}</span>
            <span>${exp.duration}</span>
          </div>
          <ul class="bullet-list">
            ${exp.highlights.map(h => `<li>${h}</li>`).join('')}
          </ul>
        </div>
      `).join('')}

      <div class="section-title">Education</div>
      ${education.map(edu => `
        <div class="item-container">
          <div class="item-header">
            <span>${edu.institution}</span>
            <span>${edu.location}</span>
          </div>
          <div class="item-sub">
            <span>${edu.degree} ${edu.gpa ? `(GPA: ${edu.gpa})` : ''}</span>
            <span>${edu.duration}</span>
          </div>
        </div>
      `).join('')}

      ${projects.length > 0 ? `
        <div class="section-title">Projects</div>
        ${projects.map(proj => `
          <div class="item-container">
            <div class="item-header">
              <span>${proj.name} ${proj.tech ? `<span style="font-weight:normal; font-style:italic;">(${proj.tech})</span>` : ''}</span>
              <span>${proj.link ? `<a href="${proj.link}" target="_blank">Link</a>` : ''}</span>
            </div>
            <ul class="bullet-list">
              ${proj.description.split('\n').map(d => `<li>${d}</li>`).join('')}
            </ul>
          </div>
        `).join('')}
      ` : ''}

      ${certifications && certifications.length > 0 ? `
        <div class="section-title">Certifications</div>
        ${certifications.map(cert => `
          <div class="item-container">
            <div class="item-header">
              <span>${cert.name}</span>
              <span>${cert.date}</span>
            </div>
            <div class="item-sub">
              <span>${cert.issuer}</span>
              <span>${cert.link ? `<a href="${cert.link}" target="_blank">Verify</a>` : ''}</span>
            </div>
          </div>
        `).join('')}
      ` : ''}

      <div class="section-title">Skills</div>
      <div class="skills-container">
        <strong>Technical Skills:</strong> ${skills.join(', ')}
      </div>
    `;
  }

  // Stripe template styles
  else if (style === 'stripe') {
    templateSpecificCss = `
      .header { border-left: 4px solid #635bff; padding-left: 12px; margin-bottom: 20px; }
      .header h1 { font-size: 26px; color: #0a2540; font-weight: 800; margin: 0 0 4px 0; letter-spacing: -0.5px; }
      .contact-grid { display: flex; flex-wrap: wrap; gap: 10px; font-size: 9.5px; color: #697386; }
      .contact-grid a { color: #635bff; text-decoration: none; font-weight: 600; }
      .section-title { font-size: 11px; font-weight: 800; color: #635bff; margin-top: 18px; margin-bottom: 8px; text-transform: uppercase; letter-spacing: 1px; border-bottom: 1px solid #e3e8ee; padding-bottom: 4px; }
      .item-container { margin-bottom: 14px; }
      .item-header { display: flex; justify-content: space-between; font-weight: 700; font-size: 10.5px; color: #0a2540; }
      .item-sub { display: flex; justify-content: space-between; font-weight: 600; font-size: 9.5px; color: #635bff; margin-bottom: 4px; }
      .bullet-list { margin: 4px 0 0 14px; padding: 0; }
      .bullet-list li { font-size: 9.5px; line-height: 1.45; margin-bottom: 3px; color: #4f5b66; }
      .skills-grid { display: flex; flex-wrap: wrap; gap: 6px; }
      .skill-tag { font-family: monospace; font-size: 8.5px; background: #f7fafc; border: 1px solid #e3e8ee; padding: 2px 6px; border-radius: 4px; color: #0a2540; }
    `;

    bodyHtml = `
      <div class="header">
        <h1>${name}</h1>
        <div class="contact-grid">${contactItems.join(' &nbsp;&bull;&nbsp; ')}</div>
      </div>
      
      ${summary ? `
        <div class="section-title">Overview</div>
        <div style="font-size: 9.5px; line-height: 1.45; color:#4f5b66;">${summary}</div>
      ` : ''}

      <div class="section-title">Experience</div>
      ${experience.map(exp => `
        <div class="item-container">
          <div class="item-header">
            <span>${exp.company}${exp.tech ? ` &nbsp;<span style="font-family:monospace; font-size:8.5px; color:#635bff;">[${exp.tech}]</span>` : ''}</span>
            <span>${exp.location}</span>
          </div>
          <div class="item-sub">
            <span>${exp.position}</span>
            <span>${exp.duration}</span>
          </div>
          <ul class="bullet-list">
            ${exp.highlights.map(h => `<li>${h}</li>`).join('')}
          </ul>
        </div>
      `).join('')}

      <div class="section-title">Education</div>
      ${education.map(edu => `
        <div class="item-container">
          <div class="item-header">
            <span>${edu.institution}</span>
            <span>${edu.location}</span>
          </div>
          <div class="item-sub">
            <span>${edu.degree} ${edu.gpa ? `(GPA: ${edu.gpa})` : ''}</span>
            <span>${edu.duration}</span>
          </div>
        </div>
      `).join('')}

      ${projects.length > 0 ? `
        <div class="section-title">Projects</div>
        ${projects.map(proj => `
          <div class="item-container">
            <div class="item-header">
              <span>${proj.name} ${proj.tech ? `<span style="font-family:monospace; font-size:8.5px; color:#635bff;">[${proj.tech}]</span>` : ''}</span>
              <span>${proj.link ? `<a href="${proj.link}" target="_blank">Source</a>` : ''}</span>
            </div>
            <ul class="bullet-list">
              ${proj.description.split('\n').map(d => `<li>${d}</li>`).join('')}
            </ul>
          </div>
        `).join('')}
      ` : ''}

      ${certifications && certifications.length > 0 ? `
        <div class="section-title">Certifications</div>
        ${certifications.map(cert => `
          <div class="item-container">
            <div class="item-header">
              <span>${cert.name}</span>
              <span>${cert.date}</span>
            </div>
            <div class="item-sub">
              <span>${cert.issuer}</span>
              <span>${cert.link ? `<a href="${cert.link}" target="_blank">Verify</a>` : ''}</span>
            </div>
          </div>
        `).join('')}
      ` : ''}

      <div class="section-title">Skills & Stack</div>
      <div class="skills-grid">
        ${skills.map(s => `<span class="skill-tag">${s}</span>`).join('')}
      </div>
    `;
  }

  // Harvard template styles
  else if (style === 'harvard') {
    templateSpecificCss = `
      .header { text-align: center; margin-bottom: 18px; }
      .header h1 { font-family: Georgia, serif; font-size: 26px; font-weight: normal; color: #a51c30; margin: 0 0 4px 0; }
      .contact-line { text-align: center; font-size: 9.5px; color: #222; margin-bottom: 10px; }
      .contact-line a { color: #a51c30; text-decoration: none; }
      .section-title { font-family: Georgia, serif; font-size: 11px; font-weight: bold; color: #a51c30; margin-top: 18px; margin-bottom: 8px; border-bottom: 1px solid #a51c30; padding-bottom: 2px; text-transform: uppercase; letter-spacing: 0.5px; }
      .item-container { margin-bottom: 12px; }
      .item-header { display: flex; justify-content: space-between; font-weight: bold; font-size: 10px; color: #111; }
      .item-sub { display: flex; justify-content: space-between; font-style: italic; font-size: 9.5px; color: #333; margin-bottom: 3px; }
      .bullet-list { margin: 2px 0 0 14px; padding: 0; }
      .bullet-list li { font-size: 9.5px; line-height: 1.4; margin-bottom: 2px; color: #111; }
      .skills-container { font-size: 9.5px; line-height: 1.45; color: #111; }
    `;

    bodyHtml = `
      <div class="header">
        <h1>${name}</h1>
        <div class="contact-line">${contactItems.join(' &nbsp;&bull;&nbsp; ')}</div>
      </div>
      
      ${summary ? `
        <div class="section-title">Professional Statement</div>
        <div class="skills-container">${summary}</div>
      ` : ''}

      <div class="section-title">Employment History</div>
      ${experience.map(exp => `
        <div class="item-container">
          <div class="item-header">
            <span>${exp.company}${exp.tech ? ` &nbsp;<span style="font-weight:normal; font-style:italic; font-size:9.5px; color:#a51c30;">(${exp.tech})</span>` : ''}</span>
            <span>${exp.location}</span>
          </div>
          <div class="item-sub">
            <span>${exp.position}</span>
            <span>${exp.duration}</span>
          </div>
          <ul class="bullet-list">
            ${exp.highlights.map(h => `<li>${h}</li>`).join('')}
          </ul>
        </div>
      `).join('')}

      <div class="section-title">Education</div>
      ${education.map(edu => `
        <div class="item-container">
          <div class="item-header">
            <span>${edu.institution}</span>
            <span>${edu.location}</span>
          </div>
          <div class="item-sub">
            <span>${edu.degree} ${edu.gpa ? `(GPA: ${edu.gpa})` : ''}</span>
            <span>${edu.duration}</span>
          </div>
        </div>
      `).join('')}

      ${projects.length > 0 ? `
        <div class="section-title">Selected Projects</div>
        ${projects.map(proj => `
          <div class="item-container">
            <div class="item-header">
              <span>${proj.name} ${proj.tech ? `<span style="font-weight:normal; font-style:italic;">(${proj.tech})</span>` : ''}</span>
              <span>${proj.link ? `<a href="${proj.link}" target="_blank">Link</a>` : ''}</span>
            </div>
            <ul class="bullet-list">
              ${proj.description.split('\n').map(d => `<li>${d}</li>`).join('')}
            </ul>
          </div>
        `).join('')}
      ` : ''}

      ${certifications && certifications.length > 0 ? `
        <div class="section-title">Certifications & Licenses</div>
        ${certifications.map(cert => `
          <div class="item-container">
            <div class="item-header">
              <span>${cert.name}</span>
              <span>${cert.date}</span>
            </div>
            <div class="item-sub">
              <span>${cert.issuer}</span>
              <span>${cert.link ? `<a href="${cert.link}" target="_blank">Verify</a>` : ''}</span>
            </div>
          </div>
        `).join('')}
      ` : ''}

      <div class="section-title">Skills & Credentials</div>
      <div class="skills-container">
        <strong>Competencies:</strong> ${skills.join(', ')}
      </div>
    `;
  }

  // Airbnb style template
  else if (style === 'airbnb') {
    templateSpecificCss = `
      .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #ff5a5f; padding-bottom: 12px; margin-bottom: 18px; }
      .header h1 { font-size: 26px; color: #ff5a5f; font-weight: 800; margin: 0 0 4px 0; letter-spacing: -0.5px; }
      .contact-grid { display: flex; flex-wrap: wrap; gap: 8px; font-size: 9.5px; color: #484848; }
      .contact-grid a { color: #ff5a5f; text-decoration: none; font-weight: 600; }
      .section-title { font-size: 11px; font-weight: 800; color: #ff5a5f; margin-top: 18px; margin-bottom: 8px; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid #f2f2f2; padding-bottom: 3px; }
      .item-container { margin-bottom: 12px; }
      .item-header { display: flex; justify-content: space-between; font-weight: 700; font-size: 10.5px; color: #484848; }
      .item-sub { display: flex; justify-content: space-between; font-weight: 600; font-size: 9.5px; color: #ff5a5f; margin-bottom: 4px; }
      .bullet-list { margin: 4px 0 0 14px; padding: 0; }
      .bullet-list li { font-size: 9.5px; line-height: 1.45; margin-bottom: 3px; color: #484848; }
      .skills-container { font-size: 9.5px; line-height: 1.45; color: #484848; }
    `;

    bodyHtml = `
      <div class="header">
        <div>
          <h1>${name}</h1>
          <div class="contact-grid">${contactItems.join(' &nbsp;&bull;&nbsp; ')}</div>
        </div>
      </div>
      
      ${summary ? `
        <div class="section-title">About Me</div>
        <div style="font-size: 9.5px; line-height: 1.45; color:#484848;">${summary}</div>
      ` : ''}

      <div class="section-title">Experience</div>
      ${experience.map(exp => `
        <div class="item-container">
          <div class="item-header">
            <span>${exp.company}${exp.tech ? ` &nbsp;<span style="font-weight:normal; font-size:9.5px; color:#ff5a5f;">(${exp.tech})</span>` : ''}</span>
            <span>${exp.location}</span>
          </div>
          <div class="item-sub">
            <span>${exp.position}</span>
            <span>${exp.duration}</span>
          </div>
          <ul class="bullet-list">
            ${exp.highlights.map(h => `<li>${h}</li>`).join('')}
          </ul>
        </div>
      `).join('')}

      <div class="section-title">Education</div>
      ${education.map(edu => `
        <div class="item-container">
          <div class="item-header">
            <span>${edu.institution}</span>
            <span>${edu.location}</span>
          </div>
          <div class="item-sub">
            <span>${edu.degree} ${edu.gpa ? `(GPA: ${edu.gpa})` : ''}</span>
            <span>${edu.duration}</span>
          </div>
        </div>
      `).join('')}

      ${projects.length > 0 ? `
        <div class="section-title">Projects</div>
        ${projects.map(proj => `
          <div class="item-container">
            <div class="item-header">
              <span>${proj.name} ${proj.tech ? `<span style="font-weight:normal; font-size:9.5px; color:#ff5a5f;">(${proj.tech})</span>` : ''}</span>
              <span>${proj.link ? `<a href="${proj.link}" target="_blank">Link</a>` : ''}</span>
            </div>
            <ul class="bullet-list">
              ${proj.description.split('\n').map(d => `<li>${d}</li>`).join('')}
            </ul>
          </div>
        `).join('')}
      ` : ''}

      ${certifications && certifications.length > 0 ? `
        <div class="section-title">Certifications</div>
        ${certifications.map(cert => `
          <div class="item-container">
            <div class="item-header">
              <span>${cert.name}</span>
              <span>${cert.date}</span>
            </div>
            <div class="item-sub">
              <span>${cert.issuer}</span>
              <span>${cert.link ? `<a href="${cert.link}" target="_blank">Verify</a>` : ''}</span>
            </div>
          </div>
        `).join('')}
      ` : ''}

      <div class="section-title">Skills</div>
      <div class="skills-container">
        <strong>Skills & Tools:</strong> ${skills.join(', ')}
      </div>
    `;
  }

  // Tesla style template
  else if (style === 'tesla') {
    templateSpecificCss = `
      .header { border-bottom: 2px solid #cc0000; padding-bottom: 8px; margin-bottom: 16px; }
      .header h1 { font-size: 24px; color: #111111; font-weight: 950; margin: 0 0 4px 0; text-transform: uppercase; letter-spacing: -0.5px; }
      .contact-grid { display: flex; flex-wrap: wrap; gap: 8px; font-size: 9.5px; color: #333333; }
      .contact-grid a { color: #cc0000; text-decoration: none; font-weight: bold; }
      .section-title { font-size: 11px; font-weight: 900; color: #cc0000; margin-top: 16px; margin-bottom: 8px; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid #ddd; padding-bottom: 2px; }
      .item-container { margin-bottom: 12px; }
      .item-header { display: flex; justify-content: space-between; font-weight: bold; font-size: 10.5px; color: #111111; }
      .item-sub { display: flex; justify-content: space-between; font-weight: bold; font-size: 9.5px; color: #555555; margin-bottom: 4px; }
      .bullet-list { margin: 4px 0 0 14px; padding: 0; }
      .bullet-list li { font-size: 9.5px; line-height: 1.4; margin-bottom: 3px; color: #222222; }
      .skills-container { font-size: 9.5px; line-height: 1.4; color: #222222; }
    `;

    bodyHtml = `
      <div class="header">
        <h1>${name}</h1>
        <div class="contact-grid">${contactItems.join(' &nbsp;|&nbsp; ')}</div>
      </div>
      
      ${summary ? `
        <div class="section-title">Professional Summary</div>
        <div class="skills-container">${summary}</div>
      ` : ''}

      <div class="section-title">Professional Experience</div>
      ${experience.map(exp => `
        <div class="item-container">
          <div class="item-header">
            <span>${exp.company}${exp.tech ? ` &nbsp;<span style="font-weight:normal; font-style:italic; font-size:9.5px; color:#cc0000;">(${exp.tech})</span>` : ''}</span>
            <span>${exp.location}</span>
          </div>
          <div class="item-sub">
            <span>${exp.position}</span>
            <span>${exp.duration}</span>
          </div>
          <ul class="bullet-list">
            ${exp.highlights.map(h => `<li>${h}</li>`).join('')}
          </ul>
        </div>
      `).join('')}

      <div class="section-title">Education</div>
      ${education.map(edu => `
        <div class="item-container">
          <div class="item-header">
            <span>${edu.institution}</span>
            <span>${edu.location}</span>
          </div>
          <div class="item-sub">
            <span>${edu.degree} ${edu.gpa ? `(GPA: ${edu.gpa})` : ''}</span>
            <span>${edu.duration}</span>
          </div>
        </div>
      `).join('')}

      ${projects.length > 0 ? `
        <div class="section-title">Technical Projects</div>
        ${projects.map(proj => `
          <div class="item-container">
            <div class="item-header">
              <span>${proj.name} ${proj.tech ? `<span style="font-weight:normal; font-style:italic;">(${proj.tech})</span>` : ''}</span>
              <span>${proj.link ? `<a href="${proj.link}" target="_blank">Link</a>` : ''}</span>
            </div>
            <ul class="bullet-list">
              ${proj.description.split('\n').map(d => `<li>${d}</li>`).join('')}
            </ul>
          </div>
        `).join('')}
      ` : ''}

      ${certifications && certifications.length > 0 ? `
        <div class="section-title">Certifications</div>
        ${certifications.map(cert => `
          <div class="item-container">
            <div class="item-header">
              <span>${cert.name}</span>
              <span>${cert.date}</span>
            </div>
            <div class="item-sub">
              <span>${cert.issuer}</span>
              <span>${cert.link ? `<a href="${cert.link}" target="_blank">Verify</a>` : ''}</span>
            </div>
          </div>
        `).join('')}
      ` : ''}

      <div class="section-title">Core Competencies</div>
      <div class="skills-container">
        <strong>Technical Skills:</strong> ${skills.join(', ')}
      </div>
    `;
  }

  // Standard ATS style template
  else if (style === 'standard') {
    templateSpecificCss = `
      .header { text-align: center; margin-bottom: 15px; border-bottom: 1px solid #111; padding-bottom: 8px; }
      .header h1 { font-size: 22px; font-weight: bold; margin: 0 0 4px 0; color: #111; }
      .contact-line { text-align: center; font-size: 9.5px; color: #4b5563; margin-bottom: 5px; }
      .contact-line a { color: #111; text-decoration: none; }
      .section-title { font-size: 11px; font-weight: bold; border-bottom: 1px solid #4b5563; padding-bottom: 2px; margin-top: 14px; margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.5px; color: #111; }
      .item-container { margin-bottom: 10px; }
      .item-header { display: flex; justify-content: space-between; font-weight: bold; font-size: 10px; color: #111; }
      .item-sub { display: flex; justify-content: space-between; font-style: italic; font-size: 9.5px; color: #4b5563; margin-bottom: 3px; }
      .bullet-list { margin: 2px 0 0 14px; padding: 0; }
      .bullet-list li { font-size: 9.5px; line-height: 1.4; margin-bottom: 2px; color: #111; }
      .skills-container { font-size: 9.5px; line-height: 1.4; color: #111; }
    `;

    bodyHtml = `
      <div class="header">
        <h1>${name}</h1>
        <div class="contact-line">${contactItems.join(' | ')}</div>
      </div>
      
      ${summary ? `
        <div class="section-title">Summary</div>
        <div class="skills-container">${summary}</div>
      ` : ''}

      <div class="section-title">Professional Experience</div>
      ${experience.map(exp => `
        <div class="item-container">
          <div class="item-header">
            <span>${exp.company}${exp.tech ? ` &nbsp;<span style="font-weight:normal; font-style:italic; font-size:9.5px; color:#111;">(${exp.tech})</span>` : ''}</span>
            <span>${exp.location}</span>
          </div>
          <div class="item-sub">
            <span>${exp.position}</span>
            <span>${exp.duration}</span>
          </div>
          <ul class="bullet-list">
            ${exp.highlights.map(h => `<li>${h}</li>`).join('')}
          </ul>
        </div>
      `).join('')}

      <div class="section-title">Education</div>
      ${education.map(edu => `
        <div class="item-container">
          <div class="item-header">
            <span>${edu.institution}</span>
            <span>${edu.location}</span>
          </div>
          <div class="item-sub">
            <span>${edu.degree} ${edu.gpa ? `(GPA: ${edu.gpa})` : ''}</span>
            <span>${edu.duration}</span>
          </div>
        </div>
      `).join('')}

      ${projects.length > 0 ? `
        <div class="section-title">Projects</div>
        ${projects.map(proj => `
          <div class="item-container">
            <div class="item-header">
              <span>${proj.name} ${proj.tech ? `(${proj.tech})` : ''}</span>
              <span>${proj.link ? `<a href="${proj.link}" target="_blank">Link</a>` : ''}</span>
            </div>
            <ul class="bullet-list">
              ${proj.description.split('\n').map(d => `<li>${d}</li>`).join('')}
            </ul>
          </div>
        `).join('')}
      ` : ''}

      ${certifications && certifications.length > 0 ? `
        <div class="section-title">Certifications</div>
        ${certifications.map(cert => `
          <div class="item-container">
            <div class="item-header">
              <span>${cert.name}</span>
              <span>${cert.date}</span>
            </div>
            <div class="item-sub">
              <span>${cert.issuer}</span>
              <span>${cert.link ? `<a href="${cert.link}" target="_blank">Verify</a>` : ''}</span>
            </div>
          </div>
        `).join('')}
      ` : ''}

      <div class="section-title">Skills</div>
      <div class="skills-container">
        <strong>Technical Skills:</strong> ${skills.join(', ')}
      </div>
    `;
  }

  // Construct complete HTML file for PDF generation
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${name} - Resume</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Outfit:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <style>
    * {
      box-sizing: border-box;
      -webkit-user-select: text !important;
      -moz-user-select: text !important;
      -ms-user-select: text !important;
      user-select: text !important;
    }
    body {
      margin: 0;
      padding: 0;
      font-family: ${preset.font};
      background: white;
      color: #1a1a1a;
      -webkit-font-smoothing: antialiased;
    }
    
    .resume-page {
      width: 210mm;
      min-height: 297mm;
      padding: 15mm 20mm;
      margin: 0 auto;
      position: relative;
    }
    
    a {
      color: ${preset.color};
    }
    
    /* Layout styles */
    ${templateSpecificCss}

    @page {
      size: A4;
      margin: 0mm; /* Removes default browser headers/footers watermark (date, file name, URL) */
    }

    /* Print styles overrides */
    @media print {
      body {
        background: white;
        color: #000;
        margin: 0;
        padding: 0;
      }
      .resume-page {
        margin: 0;
        padding: 15mm 20mm; /* Restores standard A4 margins */
        width: 100%;
        min-height: 0;
        box-shadow: none;
      }
      .item-container, .sidebar-section {
        page-break-inside: avoid;
      }
      a {
        text-decoration: none;
      }
    }
  </style>
</head>
<body>
  <div class="resume-page">
    ${bodyHtml}
  </div>
  ${triggerPrint ? `
  <script>
    // Automatically trigger printing when loaded
    window.addEventListener('DOMContentLoaded', () => {
      // Delay to ensure styles and fonts render as vector text
      setTimeout(() => {
        window.print();
      }, 1000);
    });
  </script>
  ` : ''}
</body>
</html>
  `;
}

export function serializeResumeToText(data: ParsedResume): string {
  let text = '';
  if (data.name) {
    text += `${data.name}\n`;
  }
  const contactParts = [
    data.contact.email,
    data.contact.phone,
    data.contact.location,
    data.contact.linkedin,
    data.contact.github,
    data.contact.website
  ].filter(Boolean);
  if (contactParts.length > 0) {
    text += `${contactParts.join(' - ')}\n`;
  }
  text += '\n';

  if (data.summary) {
    text += `Professional Summary\n${data.summary}\n\n`;
  }

  if (data.skills && data.skills.length > 0) {
    text += `Skills\n${data.skills.join(', ')}\n\n`;
  }

  if (data.experience && data.experience.length > 0) {
    text += `Experience\n`;
    for (const exp of data.experience) {
      text += `${exp.position} - ${exp.company}${exp.tech ? ` (${exp.tech})` : ''} - ${exp.duration} - ${exp.location}\n`;
      for (const bullet of exp.highlights) {
        text += `- ${bullet}\n`;
      }
      text += '\n';
    }
  }

  if (data.education && data.education.length > 0) {
    text += `Education\n`;
    for (const edu of data.education) {
      text += `${edu.degree} - ${edu.institution} - ${edu.duration} - ${edu.location}${edu.gpa ? ` - GPA: ${edu.gpa}` : ''}\n`;
    }
    text += '\n';
  }

  if (data.projects && data.projects.length > 0) {
    text += `Projects\n`;
    for (const proj of data.projects) {
      text += `${proj.name}${proj.tech ? ` (${proj.tech})` : ''}${proj.link ? ` - ${proj.link}` : ''}\n`;
      const descLines = proj.description.split('\n').map(d => d.trim().replace(/^[-*•◦▪]\s*/, '').trim()).filter(Boolean);
      for (const line of descLines) {
        text += `- ${line}\n`;
      }
      text += '\n';
    }
  }

  if (data.certifications && data.certifications.length > 0) {
    text += `Certifications\n`;
    for (const cert of data.certifications) {
      text += `${cert.name}${cert.issuer ? ` - ${cert.issuer}` : ''}${cert.date ? ` - ${cert.date}` : ''}${cert.link ? ` - ${cert.link}` : ''}\n`;
    }
    text += '\n';
  }

  return text.trim();
}

export function renderMarkdownToHtml(text: string): string {
  if (!text) return '';
  
  const lines = text.split('\n');
  let inList = false;
  let htmlResult = '';
  
  for (const line of lines) {
    let cleaned = line.trim();
    if (!cleaned) {
      if (inList) {
        htmlResult += '</ul>';
        inList = false;
      }
      htmlResult += '<div style="height: 8px;"></div>';
      continue;
    }
    
    // Headers
    if (cleaned.startsWith('###')) {
      if (inList) { htmlResult += '</ul>'; inList = false; }
      htmlResult += `<h4 style="margin: 12px 0 6px 0; color: #ffffff; font-weight: 800; font-size: 0.95rem; font-family: Inter, sans-serif;">${cleaned.replace(/^###\s*/, '')}</h4>`;
      continue;
    }
    if (cleaned.startsWith('##')) {
      if (inList) { htmlResult += '</ul>'; inList = false; }
      htmlResult += `<h3 style="margin: 16px 0 8px 0; color: #818cf8; font-weight: 900; font-size: 1.1rem; border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 4px; font-family: Inter, sans-serif; text-transform: uppercase; letter-spacing: 0.5px;">${cleaned.replace(/^##\s*/, '')}</h3>`;
      continue;
    }
    if (cleaned.startsWith('#')) {
      if (inList) { htmlResult += '</ul>'; inList = false; }
      htmlResult += `<h2 style="margin: 20px 0 10px 0; color: #ffffff; font-weight: 950; font-size: 1.35rem; letter-spacing: -0.02em; font-family: Inter, sans-serif; text-align: center;">${cleaned.replace(/^#\s*/, '')}</h2>`;
      continue;
    }
    
    // Bullets
    if (cleaned.startsWith('-') || cleaned.startsWith('*') || cleaned.startsWith('•')) {
      if (!inList) {
        htmlResult += '<ul style="margin: 4px 0 8px 0; padding-left: 20px; list-style-type: disc;">';
        inList = true;
      }
      const bulletText = cleaned.replace(/^[-*•]\s*/, '');
      const parsedBulletText = bulletText
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/\*([^*]+)\*/g, '<em>$1</em>');
      htmlResult += `<li style="margin-bottom: 5px; font-size: 0.85rem; line-height: 1.45; color: rgba(255, 255, 255, 0.8);">${parsedBulletText}</li>`;
      continue;
    }
    
    // Standard paragraph line
    if (inList) {
      htmlResult += '</ul>';
      inList = false;
    }
    
    const parsedLine = cleaned
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>');
      
    // Detect email, linkedin, github or phone numbers for header visual polish
    if (parsedLine.includes('|') || parsedLine.includes('•')) {
      htmlResult += `<div style="margin: 0 0 12px 0; font-size: 0.8rem; color: rgba(255, 255, 255, 0.5); text-align: center; font-family: Inter, sans-serif;">${parsedLine}</div>`;
    } else {
      htmlResult += `<p style="margin: 0 0 8px 0; font-size: 0.85rem; line-height: 1.5; color: rgba(255, 255, 255, 0.85);">${parsedLine}</p>`;
    }
  }
  
  if (inList) {
    htmlResult += '</ul>';
  }
  
  return htmlResult;
}

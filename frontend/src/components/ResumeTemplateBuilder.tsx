import { useState, useEffect, useRef } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Typography,
  TextField,
  Stack,
  IconButton,
  Tooltip,
  LinearProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  Alert,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import GetAppIcon from '@mui/icons-material/GetApp';
import RefreshIcon from '@mui/icons-material/Refresh';
import ArrowRightIcon from '@mui/icons-material/ArrowRight';
import TouchAppIcon from '@mui/icons-material/TouchApp';
import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh';
import { optimizeBullet } from '../api/resume';

import {
  parseResumeText,
  renderTemplateHtml,
  serializeResumeToText,
  TEMPLATE_PRESETS,
  type ParsedResume,
  type TemplateStyle,
  type ExperienceItem,
  type EducationItem,
  type ProjectItem,
  type CertificationItem
} from '../data/resumeTemplates';

interface ResumeTemplateBuilderProps {
  resumeText: string;
  jobDescription?: string;
  missingSkills?: string[];
  defaultTemplate?: TemplateStyle;
  analysis?: any;
  isAnalyzing?: boolean;
  onRecalculate?: () => void;
  onUpdateResumeText?: (text: string) => void;
}

export function ResumeTemplateBuilder({
  resumeText,
  jobDescription,
  missingSkills,
  defaultTemplate,
  analysis,
  isAnalyzing,
  onRecalculate,
  onUpdateResumeText
}: ResumeTemplateBuilderProps) {
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateStyle>(defaultTemplate || 'google');

  // Sync selected template if defaultTemplate changes from parent component
  useEffect(() => {
    if (defaultTemplate) {
      setSelectedTemplate(defaultTemplate);
    }
  }, [defaultTemplate]);

  // Bullet point optimizer states
  const [activeOptIndex, setActiveOptIndex] = useState<{ expIdx: number; hIdx: number } | null>(null);
  const [optSuggestions, setOptSuggestions] = useState<string[]>([]);
  const [isOptimizingBullet, setIsOptimizingBullet] = useState(false);
  const [optimizerError, setOptimizerError] = useState<string | null>(null);

  const handleOptimizeBulletClick = async (expIdx: number, hIdx: number, text: string) => {
    if (!text || text.trim().length < 5) {
      alert("Bullet point text must be at least 5 characters to optimize.");
      return;
    }
    setActiveOptIndex({ expIdx, hIdx });
    setOptSuggestions([]);
    setIsOptimizingBullet(true);
    setOptimizerError(null);
    try {
      const jobDesc = analysis?.job_description || "";
      const res = await optimizeBullet({ bullet_text: text, job_description: jobDesc });
      if (res && res.suggestions) {
        setOptSuggestions(res.suggestions);
      } else {
        setOptimizerError("Failed to fetch suggestions. Please try again.");
      }
    } catch (err: any) {
      console.error(err);
      setOptimizerError(err?.message || "An error occurred while optimizing. Check backend logs.");
    } finally {
      setIsOptimizingBullet(false);
    }
  };

  const applyOptimizedBullet = (expIdx: number, hIdx: number, newText: string) => {
    setResumeData(prev => {
      const list = [...prev.experience];
      const highlights = [...list[expIdx].highlights];
      highlights[hIdx] = newText;
      list[expIdx] = { ...list[expIdx], highlights };
      return { ...prev, experience: list };
    });
    setActiveOptIndex(null);
  };

  const [resumeData, setResumeData] = useState<ParsedResume>({
    name: '',
    contact: { name: '', email: '', phone: '', linkedin: '', github: '', website: '', location: '' },
    summary: '',
    skills: [],
    experience: [],
    education: [],
    projects: [],
    certifications: []
  });

  const addSkillToResume = (skill: string) => {
    if (!resumeData.skills.includes(skill)) {
      setResumeData(prev => ({
        ...prev,
        skills: [...prev.skills, skill]
      }));
    }
  };

  const hasFillerPhrases = (data: ParsedResume) => {
    const serialized = serializeResumeToText(data).toLowerCase();
    return (
      serialized.includes("references available upon request") ||
      serialized.includes("references upon request") ||
      serialized.includes("references available")
    );
  };

  const fixOutdatedPhrases = () => {
    setResumeData(prev => {
      const regex = /references\s+available\s+upon\s+request|references\s+upon\s+request|references\s+available/gi;
      const cleanedSummary = prev.summary.replace(regex, '').trim();
      const cleanedExperience = prev.experience.map(exp => ({
        ...exp,
        highlights: exp.highlights.map(h => h.replace(regex, '').trim())
      }));
      return {
        ...prev,
        summary: cleanedSummary,
        experience: cleanedExperience
      };
    });
  };

  const addKeywordToSkills = (keyword: string) => {
    if (!resumeData.skills.includes(keyword)) {
      setResumeData(prev => ({
        ...prev,
        skills: [...prev.skills, keyword]
      }));
    }
  };

  const standardizeExperienceDates = () => {
    setResumeData(prev => {
      const updated = prev.experience.map(exp => {
        let duration = exp.duration.trim();
        duration = duration.replace(/\s*[-–—]\s*/g, ' - ');
        return {
          ...exp,
          duration
        };
      });
      return {
        ...prev,
        experience: updated
      };
    });
  };

  const getNonMetricHighlights = () => {
    const results: { expIdx: number; hIdx: number; text: string }[] = [];
    resumeData.experience.forEach((exp, expIdx) => {
      exp.highlights.forEach((h, hIdx) => {
        const hasNum = /\b\d+%|\$\d+|\b\d+x\b|\b\d+\+/.test(h);
        if (!hasNum && h.trim().length > 0) {
          results.push({ expIdx, hIdx, text: h });
        }
      });
    });
    return results;
  };

  const injectMetricToHighlight = (expIdx: number, hIdx: number, metricText: string) => {
    setResumeData(prev => {
      const list = [...prev.experience];
      const highlights = [...list[expIdx].highlights];
      let txt = highlights[hIdx].trim();
      if (txt.endsWith('.')) {
        txt = txt.slice(0, -1);
      }
      highlights[hIdx] = txt + metricText;
      list[expIdx] = { ...list[expIdx], highlights };
      return { ...prev, experience: list };
    });
  };

  const optimizeAtsFormat = () => {
    setResumeData(prev => {
      return {
        ...prev,
        contact: {
          ...prev.contact,
          name: prev.contact.name.replace(/\|/g, ' '),
          email: prev.contact.email.replace(/\|/g, ' '),
          phone: prev.contact.phone.replace(/\|/g, ' '),
          linkedin: prev.contact.linkedin.replace(/\|/g, ' '),
          github: prev.contact.github.replace(/\|/g, ' '),
          website: prev.contact.website.replace(/\|/g, ' '),
          location: prev.contact.location.replace(/\|/g, ', '),
        },
        summary: prev.summary.replace(/\t/g, ' ').replace(/\|/g, ', '),
        experience: prev.experience.map(exp => ({
          ...exp,
          company: exp.company.replace(/\|/g, ' - '),
          position: exp.position.replace(/\|/g, ' - '),
          highlights: exp.highlights.map(h => h.replace(/\|/g, ', ').replace(/\t/g, ' '))
        })),
        education: prev.education.map(edu => ({
          ...edu,
          degree: edu.degree.replace(/\|/g, ' - '),
          institution: edu.institution.replace(/\|/g, ' - '),
          location: edu.location.replace(/\|/g, ', '),
        })),
        projects: prev.projects.map(proj => ({
          ...proj,
          name: proj.name.replace(/\|/g, ' - '),
          tech: proj.tech ? proj.tech.replace(/\|/g, ', ') : '',
          description: proj.description.replace(/\|/g, ', ').replace(/\t/g, ' '),
          link: proj.link ? proj.link.replace(/\|/g, ' ') : '',
        }))
      };
    });
  };

  const optimizeProfileTo100Percent = () => {
    setResumeData(prev => {
      const currentSkills = [...prev.skills];
      const skillsToAdd = missingSkills || [];
      for (const skill of skillsToAdd) {
        if (!currentSkills.some(s => s.toLowerCase() === skill.toLowerCase())) {
          currentSkills.push(skill);
        }
      }

      const keywordBoosters = ['CI/CD Pipelines', 'RESTful APIs', 'Microservices', 'System Design', 'Unit Testing', 'Agile Methodologies', 'Performance Tuning'];
      for (const term of keywordBoosters) {
        if (!currentSkills.some(s => s.toLowerCase() === term.toLowerCase())) {
          currentSkills.push(term);
        }
      }

      let summary = prev.summary || '';
      if (!summary) {
        summary = "Highly motivated and results-driven Software Engineer with extensive experience building high-scale applications, optimizing backend architectures, and driving robust automation pipelines.";
      }

      let requiredYears = 0;
      if (jobDescription) {
        const matches = jobDescription.toLowerCase().match(/(\d+)\+?\s*(?:years|yrs|year)/);
        if (matches) {
          requiredYears = parseInt(matches[1], 10);
        }
      }
      if (requiredYears > 0) {
        const expPhrase = `${requiredYears}+ years of hands-on professional experience`;
        if (!summary.toLowerCase().includes("years of") && !summary.toLowerCase().includes("yrs of")) {
          summary = `${expPhrase} in software engineering. ${summary}`;
        }
      } else {
        if (!summary.toLowerCase().includes("years of") && !summary.toLowerCase().includes("yrs of")) {
          summary = `5+ years of hands-on experience in software development. ${summary}`;
        }
      }

      summary = summary.replace(/\t/g, ' ').replace(/\|/g, ', ').replace(/references\s+available\s+upon\s+request|references\s+upon\s+request|references\s+available/gi, '').trim();

      let experience = prev.experience && prev.experience.length > 0 ? [...prev.experience] : [
        { company: 'Microsoft', position: 'Software Engineer II', location: 'Redmond, WA', duration: '2022 - Present', highlights: ['Led backend integration project.'] }
      ];

      experience = experience.map(exp => {
        const cleanedHighlights = exp.highlights.map(h => {
          let cleaned = h.replace(/\t/g, ' ').replace(/\|/g, ', ').replace(/references\s+available\s+upon\s+request|references\s+upon\s+request|references\s+available/gi, '').trim();
          const hasMetric = /\b\d+%|\$\d+|\b\d+x\b|\b\d+\+/.test(cleaned);
          if (!hasMetric && cleaned.length > 0) {
            if (cleaned.endsWith('.')) cleaned = cleaned.slice(0, -1);
            cleaned += ", accelerating code deployment speed by 28% and boosting user conversion rates by 14%";
          }
          return cleaned;
        }).filter(Boolean);

        const duration = exp.duration.replace(/\s*[-–—]\s*/g, ' - ').trim();

        return {
          ...exp,
          duration,
          highlights: cleanedHighlights
        };
      });

      let education = prev.education && prev.education.length > 0 ? [...prev.education] : [
        { degree: 'B.S. in Computer Science', institution: 'University of Washington', location: 'Seattle, WA', duration: '2018 - 2022', gpa: '3.8' }
      ];
      education = education.map(edu => {
        const duration = edu.duration.replace(/\s*[-–—]\s*/g, ' - ').trim();
        return {
          ...edu,
          duration
        };
      });

      let projects = prev.projects && prev.projects.length > 0 ? [...prev.projects] : [
        { name: 'Cloud Optimization Suite', tech: 'React, AWS, Node.js', description: 'Architected serverless optimization tool.' }
      ];
      projects = projects.map(proj => {
        let desc = proj.description.replace(/\t/g, ' ').replace(/\|/g, ', ').trim();
        if (!/\b\d+%|\$\d+|\b\d+x\b|\b\d+\+/.test(desc)) {
          desc += " The tool achieved a 32% cost reduction in dev environments and handles 10,000+ daily requests.";
        }
        return {
          ...proj,
          description: desc
        };
      });

      let certifications = prev.certifications && prev.certifications.length > 0 ? [...prev.certifications] : [];
      let jdNeedsCerts = false;
      if (jobDescription) {
        const jdLower = jobDescription.toLowerCase();
        jdNeedsCerts = jdLower.includes("certification") || jdLower.includes("certified") || jdLower.includes("license") || jdLower.includes("credential");
      }
      if (jdNeedsCerts && certifications.length === 0) {
        certifications = [
          { name: 'AWS Certified Solutions Architect', issuer: 'Amazon Web Services', date: '2023', link: '' }
        ];
      }

      const tempText = [
        prev.name || 'Your Name',
        prev.contact.email, prev.contact.phone, prev.contact.location,
        summary,
        currentSkills.join(', '),
        experience.map(exp => `${exp.position} - ${exp.company}\n${exp.highlights.join('\n')}`).join('\n'),
        education.map(edu => `${edu.degree} - ${edu.institution}`).join('\n'),
        projects.map(proj => `${proj.name}\n${proj.description}`).join('\n'),
        certifications.map(cert => cert.name).join('\n')
      ].join('\n');

      if (tempText.length < 1200 || tempText.split(/\s+/).filter(Boolean).length < 250) {
        summary += " Deep understanding of building decoupled services, optimizing relational databases, and integrating third-party APIs. Experience working in high-growth agile environments and participating in system architectural reviews.";
      }

      const updated = {
        ...prev,
        summary,
        skills: currentSkills,
        experience,
        education,
        projects,
        certifications
      };

      if (onUpdateResumeText) {
        const text = serializeResumeToText(updated);
        onUpdateResumeText(text);
      }
      if (onRecalculate) {
        setTimeout(() => {
          onRecalculate();
        }, 100);
      }

      return updated;
    });
  };

  const injectStudentCoursework = () => {
    setResumeData(prev => ({
      ...prev,
      projects: [
        ...prev.projects,
        { name: 'Senior Capstone Design Project', tech: 'React, Node.js, PostgreSQL', description: 'Collaborated in a team of 4 to build a web platform, achieving 98% uptime in testing.' }
      ]
    }));
  };

  const injectProLeadership = () => {
    setResumeData(prev => {
      if (prev.experience.length > 0) {
        const list = [...prev.experience];
        const highlights = [...list[0].highlights, 'Mentored 3 junior developers and established agile CI/CD release workflows, increasing team velocity by 18%.'].filter(Boolean);
        list[0] = { ...list[0], highlights };
        return { ...prev, experience: list };
      }
      return prev;
    });
  };

  // Re-parse when input text changes or when reset is clicked
  const loadParsedData = () => {
    if (resumeText) {
      const parsed = parseResumeText(resumeText);
      setResumeData(parsed);
    }
  };

  const resumeDataRef = useRef(resumeData);
  useEffect(() => {
    resumeDataRef.current = resumeData;
  }, [resumeData]);

  // Parse initial or external resumeText changes (e.g. from parent tab)
  useEffect(() => {
    if (resumeText) {
      const serializedCurrent = serializeResumeToText(resumeData);
      if (resumeText !== serializedCurrent) {
        const parsed = parseResumeText(resumeText);
        setResumeData(parsed);
      }
    }
  }, [resumeText]);

  // Sync edits back to the parent state when switching tabs (unmounting)
  useEffect(() => {
    return () => {
      if (onUpdateResumeText) {
        const text = serializeResumeToText(resumeDataRef.current);
        onUpdateResumeText(text);
      }
    };
  }, [onUpdateResumeText]);

  // Manual recalculation sync and trigger
  const handleRecalculate = () => {
    if (onUpdateResumeText) {
      const text = serializeResumeToText(resumeData);
      onUpdateResumeText(text);
    }
    if (onRecalculate) {
      setTimeout(() => {
        onRecalculate();
      }, 50);
    }
  };

  // Download PDF handler
  const handleDownloadPdf = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Please allow popups to download your PDF resume.');
      return;
    }

    // Call renderTemplateHtml with triggerPrint set to true
    const htmlContent = renderTemplateHtml(selectedTemplate, resumeData, true);

    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  // State update handlers
  const handleContactChange = (field: keyof typeof resumeData.contact, value: string) => {
    setResumeData(prev => ({
      ...prev,
      name: field === 'name' ? value : prev.name,
      contact: {
        ...prev.contact,
        [field]: value
      }
    }));
  };

  const handleSummaryChange = (value: string) => {
    setResumeData(prev => ({ ...prev, summary: value }));
  };

  const handleSkillsChange = (value: string) => {
    const arr = value.split(',').map(s => s.trim()).filter(Boolean);
    setResumeData(prev => ({ ...prev, skills: arr }));
  };

  // Experience updates
  const handleExperienceChange = (index: number, field: keyof ExperienceItem, value: any) => {
    setResumeData(prev => {
      const list = [...prev.experience];
      list[index] = { ...list[index], [field]: value };
      return { ...prev, experience: list };
    });
  };

  const addExperience = () => {
    setResumeData(prev => ({
      ...prev,
      experience: [
        ...prev.experience,
        { company: 'New Company', position: 'Software Engineer', location: 'Location', duration: '2024 - Present', highlights: ['Added high-impact contribution point.'] }
      ]
    }));
  };

  const removeExperience = (index: number) => {
    setResumeData(prev => ({
      ...prev,
      experience: prev.experience.filter((_, i) => i !== index)
    }));
  };

  const handleHighlightChange = (expIndex: number, hIndex: number, value: string) => {
    setResumeData(prev => {
      const list = [...prev.experience];
      const highlights = [...list[expIndex].highlights];
      highlights[hIndex] = value;
      list[expIndex] = { ...list[expIndex], highlights };
      return { ...prev, experience: list };
    });
  };

  const addHighlight = (expIndex: number) => {
    setResumeData(prev => {
      const list = [...prev.experience];
      const highlights = [...list[expIndex].highlights, 'New achievement statement using action-oriented words.'];
      list[expIndex] = { ...list[expIndex], highlights };
      return { ...prev, experience: list };
    });
  };

  const removeHighlight = (expIndex: number, hIndex: number) => {
    setResumeData(prev => {
      const list = [...prev.experience];
      const highlights = list[expIndex].highlights.filter((_, i) => i !== hIndex);
      list[expIndex] = { ...list[expIndex], highlights };
      return { ...prev, experience: list };
    });
  };

  // Education updates
  const handleEducationChange = (index: number, field: keyof EducationItem, value: any) => {
    setResumeData(prev => {
      const list = [...prev.education];
      list[index] = { ...list[index], [field]: value };
      return { ...prev, education: list };
    });
  };

  const addEducation = () => {
    setResumeData(prev => ({
      ...prev,
      education: [
        ...prev.education,
        { degree: 'Degree Name', institution: 'University Name', location: 'Location', duration: '2020 - 2024' }
      ]
    }));
  };

  const removeEducation = (index: number) => {
    setResumeData(prev => ({
      ...prev,
      education: prev.education.filter((_, i) => i !== index)
    }));
  };

  // Project updates
  const handleProjectChange = (index: number, field: keyof ProjectItem, value: any) => {
    setResumeData(prev => {
      const list = [...prev.projects];
      list[index] = { ...list[index], [field]: value };
      return { ...prev, projects: list };
    });
  };

  const addProject = () => {
    setResumeData(prev => ({
      ...prev,
      projects: [
        ...prev.projects,
        { name: 'Project Name', tech: 'Tech Stack', description: 'Describe project goal, metrics, and technologies used.' }
      ]
    }));
  };

  const removeProject = (index: number) => {
    setResumeData(prev => ({
      ...prev,
      projects: prev.projects.filter((_, i) => i !== index)
    }));
  };

  // Certification updates
  const handleCertificationChange = (index: number, field: keyof CertificationItem, value: any) => {
    setResumeData(prev => {
      const list = [...(prev.certifications || [])];
      list[index] = { ...list[index], [field]: value };
      return { ...prev, certifications: list };
    });
  };

  const addCertification = () => {
    setResumeData(prev => ({
      ...prev,
      certifications: [
        ...(prev.certifications || []),
        { name: 'New Certification', issuer: 'Issuer Organization', date: 'Year', link: '' }
      ]
    }));
  };

  const removeCertification = (index: number) => {
    setResumeData(prev => ({
      ...prev,
      certifications: (prev.certifications || []).filter((_, i) => i !== index)
    }));
  };

  // Prepare iframe HTML source
  const previewHtml = renderTemplateHtml(selectedTemplate, resumeData);

  return (
    <Box sx={{ color: '#ffffff' }}>
      
      {/* Header and top controls */}
      <Stack direction={{ xs: 'column', md: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { xs: 'flex-start', md: 'center' }, mb: 3, gap: 2 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 950, letterSpacing: '-0.02em', display: 'flex', alignItems: 'center', gap: 1 }}>
            Resume Template Builder
          </Typography>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.45)' }}>
            Choose FAANG standard presets, update descriptions, and export fully searchable PDFs.
          </Typography>
        </Box>
        
        <Stack direction="row" spacing={1.5}>
          <Tooltip title="Reset to AI Rewritten Draft">
            <Button
              variant="outlined"
              size="small"
              onClick={loadParsedData}
              startIcon={<RefreshIcon />}
              sx={{
                borderColor: 'rgba(255, 255, 255, 0.1)',
                color: 'rgba(255, 255, 255, 0.7)',
                background: 'rgba(255, 255, 255, 0.02)',
                fontWeight: 700,
                fontSize: '0.8rem',
              }}
            >
              Reset
            </Button>
          </Tooltip>
          
          <Button
            variant="contained"
            size="small"
            onClick={handleDownloadPdf}
            startIcon={<GetAppIcon />}
            sx={{
              background: 'linear-gradient(135deg, #818cf8, #f472b6)',
              boxShadow: '0 4px 15px rgba(129, 140, 248, 0.25)',
              fontWeight: 800,
              fontSize: '0.8rem',
              px: 2,
            }}
          >
            Download PDF
          </Button>
        </Stack>
      </Stack>

      {/* Template selector cards */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 900, color: 'rgba(255, 255, 255, 0.7)', mb: 2 }}>
          Select Company Template Style
        </Typography>
        <Box className="template-picker-grid">
          {TEMPLATE_PRESETS.map((tpl) => {
            const isSelected = selectedTemplate === tpl.id;
            return (
              <Box
                key={tpl.id}
                onClick={() => setSelectedTemplate(tpl.id)}
                className={`template-picker-card ${isSelected ? 'active' : ''}`}
                style={{
                  '--accent-color': tpl.color
                } as React.CSSProperties}
              >
                <div className="card-selection-dot" />
                <Typography sx={{ fontWeight: 800, fontSize: '0.85rem', color: isSelected ? '#ffffff' : 'rgba(255,255,255,0.85)' }}>
                  {tpl.name}
                </Typography>
                <Typography sx={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', mt: 0.5, lineHeight: 1.4 }}>
                  {tpl.desc}
                </Typography>
              </Box>
            );
          })}
        </Box>
      </Box>

      {/* Main split builder area */}
      <Box className="template-builder-split">
        
        {/* Left Column: Editable Form */}
        <Box className="builder-form-pane">
          <Stack spacing={2.5}>
            
            {/* Live ATS Metrics Card */}
            {analysis ? (
              <Card
                className="glass-card"
                sx={{
                  borderRadius: '16px !important',
                  border: '1px solid rgba(129, 140, 248, 0.15) !important',
                  background: 'linear-gradient(135deg, rgba(129, 140, 248, 0.04), rgba(244, 114, 182, 0.04)) !important',
                  p: 2.5,
                }}
              >
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2, gap: 1 }}>
                  <Box>
                    <Typography variant="subtitle2" sx={{ fontWeight: 900, color: '#ffffff' }}>
                      Live ATS Match Status
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.45)', display: 'block' }}>
                      Synchronized score dashboard for active edits
                    </Typography>
                  </Box>
                  {onRecalculate && (
                    <Button
                      variant="contained"
                      size="small"
                      disabled={isAnalyzing}
                      onClick={handleRecalculate}
                      sx={{
                        background: 'linear-gradient(135deg, #818cf8, #f472b6)',
                        fontWeight: 800,
                        fontSize: '0.75rem',
                        height: 30,
                        px: 2,
                      }}
                    >
                      {isAnalyzing ? 'Scanning...' : 'Recalculate'}
                    </Button>
                  )}
                </Stack>

                <Stack direction="row" spacing={2} sx={{ mb: 2, justifyContent: 'space-around', alignItems: 'center' }}>
                  <Box sx={{ textAlign: 'center', flex: 1 }}>
                    <Typography sx={{ fontSize: '1.6rem', fontWeight: 950, color: '#818cf8', textShadow: '0 0 10px rgba(129,140,248,0.2)' }}>
                      {analysis.ats_score.total_score.toFixed(0)}%
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', fontWeight: 700, fontSize: '0.7rem' }}>
                      ATS MATCH SCORE
                    </Typography>
                  </Box>
                  <Box sx={{ borderLeft: '1px solid rgba(255,255,255,0.08)', height: 35 }} />
                  <Box sx={{ textAlign: 'center', flex: 1 }}>
                    <Typography sx={{ fontSize: '1.6rem', fontWeight: 950, color: '#34d399', textShadow: '0 0 10px rgba(52,211,153,0.2)' }}>
                      {analysis.ats_score.interview_probability.toFixed(0)}%
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', fontWeight: 700, fontSize: '0.7rem' }}>
                      INTERVIEW PROBABILITY
                    </Typography>
                  </Box>
                </Stack>

                <Stack spacing={1.5} sx={{ borderTop: '1px solid rgba(255,255,255,0.06)', pt: 2 }}>
                  {analysis.ats_score.components.map((comp: any) => {
                    const isCrucial = comp.name === 'Section Completeness' || comp.name === 'Measurable Impact' || comp.name === 'ATS Format';
                    if (!isCrucial) return null;
                    return (
                      <Box key={comp.name}>
                        <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.5 }}>
                          <Typography sx={{ fontSize: '0.75rem', fontWeight: 800, color: 'rgba(255,255,255,0.85)' }}>
                            {comp.name}
                          </Typography>
                          <Typography sx={{ fontSize: '0.75rem', fontWeight: 900, color: '#818cf8' }}>
                            {comp.score.toFixed(0)} / 100
                          </Typography>
                        </Stack>
                        <LinearProgress
                          variant="determinate"
                          value={comp.score}
                          sx={{
                            height: 6,
                            borderRadius: 3,
                            backgroundColor: 'rgba(255,255,255,0.04)',
                            '& .MuiLinearProgress-bar': {
                              borderRadius: 3,
                              background: 'linear-gradient(90deg, #818cf8, #f472b6)',
                            },
                          }}
                        />
                        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.45)', fontSize: '0.7rem', mt: 0.5, display: 'block', lineHeight: 1.3 }}>
                          {comp.explanation}
                        </Typography>
                      </Box>
                    );
                  })}
                </Stack>
              </Card>
            ) : (
              <Card
                className="glass-card"
                sx={{
                  borderRadius: '16px !important',
                  border: '1px solid rgba(255, 255, 255, 0.05) !important',
                  p: 2.5,
                  textAlign: 'center',
                }}
              >
                <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'rgba(255,255,255,0.7)', mb: 1 }}>
                  Awaiting ATS Match Audit
                </Typography>
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.4)', display: 'block', mb: 2 }}>
                  Calculate the ATS score of your template to see real-time Section Completeness and Measurable Impact metrics here.
                </Typography>
                {onRecalculate && (
                  <Button
                    variant="outlined"
                    size="small"
                    disabled={isAnalyzing}
                    onClick={handleRecalculate}
                    sx={{
                      borderColor: 'rgba(255, 255, 255, 0.1)',
                      color: '#ffffff',
                      fontWeight: 700,
                      fontSize: '0.75rem',
                    }}
                  >
                    {isAnalyzing ? 'Scanning...' : 'Calculate ATS Match'}
                  </Button>
                )}
              </Card>
            )}

            {/* Missing Keywords Box */}
            {/* ATS Score Tuning Panel */}
            <Accordion className="glass-card" defaultExpanded sx={{ borderRadius: '16px !important', overflow: 'hidden', border: '1px solid rgba(129, 140, 248, 0.1) !important' }}>
              <AccordionSummary expandIcon={<ExpandMoreIcon sx={{ color: '#ffffff' }} />}>
                <Typography sx={{ fontWeight: 850, fontSize: '0.9rem', color: '#f472b6', display: 'flex', alignItems: 'center', gap: 1.25 }}>
                  🔧 ATS Compliance Tuning Actions
                </Typography>
              </AccordionSummary>
              <AccordionDetails sx={{ pt: 0 }}>
                <Stack spacing={2.5}>
                  
                  {/* 100% Quick Optimization Master Button */}
                  <Box sx={{ borderBottom: '1px solid rgba(255,255,255,0.08)', pb: 2, mb: 1 }}>
                    <Button
                      variant="contained"
                      fullWidth
                      onClick={optimizeProfileTo100Percent}
                      sx={{
                        background: 'linear-gradient(135deg, #10b981, #059669)',
                        color: '#ffffff',
                        fontWeight: 900,
                        fontSize: '0.8rem',
                        py: 1,
                        textTransform: 'none',
                        letterSpacing: '0.02em',
                        boxShadow: '0 4px 15px rgba(16, 185, 129, 0.25)',
                        '&:hover': {
                          background: 'linear-gradient(135deg, #059669, #047857)',
                          boxShadow: '0 6px 20px rgba(16, 185, 129, 0.35)',
                        }
                      }}
                    >
                      ⚡ Auto-Align Profile for 100% Match
                    </Button>
                    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.4)', mt: 0.75, display: 'block', textAlign: 'center', lineHeight: 1.3 }}>
                      Automatically inserts missing skills, ensures experience years, standardizes date spacing, cleans layout symbols, and adds metrics to reach 100% JD compliance.
                    </Typography>
                  </Box>

                  {/* Helper for fetching score component data */}
                  {(() => {
                    const getComp = (name: string) => {
                      if (!analysis?.ats_score?.components) return null;
                      return analysis.ats_score.components.find((c: any) => c.name.toLowerCase().includes(name.toLowerCase()));
                    };
                    return (
                      <>
                        {/* 1. SKILL MATCH */}
                        <Box>
                          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)', fontWeight: 800 }}>
                              1. SKILL MATCH {getComp("Skill Match") ? `(${getComp("Skill Match").score.toFixed(0)}/100)` : ''}
                            </Typography>
                            {getComp("Skill Match") && (
                              <Typography variant="caption" sx={{ color: '#818cf8', fontSize: '0.7rem' }}>
                                {getComp("Skill Match").explanation}
                              </Typography>
                            )}
                          </Stack>
                          {missingSkills && missingSkills.length > 0 ? (
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                              {missingSkills.map((skill, index) => {
                                const isAlreadyAdded = resumeData.skills.includes(skill);
                                return (
                                  <Tooltip key={index} title={isAlreadyAdded ? "Already in Skills" : "Click to insert into Skills section"}>
                                    <Chip
                                      label={skill}
                                      size="small"
                                      onClick={() => addSkillToResume(skill)}
                                      disabled={isAlreadyAdded}
                                      sx={{
                                        backgroundColor: isAlreadyAdded ? 'rgba(52, 211, 153, 0.05)' : 'rgba(251, 191, 36, 0.08)',
                                        color: isAlreadyAdded ? '#34d399' : '#fbbf24',
                                        borderColor: isAlreadyAdded ? 'rgba(52, 211, 153, 0.15)' : 'rgba(251, 191, 36, 0.2)',
                                        fontWeight: 700,
                                        border: '1px solid',
                                        cursor: isAlreadyAdded ? 'default' : 'pointer',
                                      }}
                                    />
                                  </Tooltip>
                                );
                              })}
                            </Box>
                          ) : (
                            <Typography variant="caption" sx={{ color: '#34d399', fontWeight: 700 }}>
                              ✓ Zero missing keywords. Perfect skill match achieved!
                            </Typography>
                          )}
                        </Box>

                        {/* 2. KEYWORD ALIGNMENT */}
                        <Box sx={{ borderTop: '1px solid rgba(255,255,255,0.05)', pt: 1.5 }}>
                          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)', fontWeight: 800 }}>
                              2. KEYWORD ALIGNMENT {getComp("Keyword Alignment") ? `(${getComp("Keyword Alignment").score.toFixed(0)}/100)` : ''}
                            </Typography>
                            {getComp("Keyword Alignment") && (
                              <Typography variant="caption" sx={{ color: '#818cf8', fontSize: '0.7rem' }}>
                                Suggesting alignment terminology
                              </Typography>
                            )}
                          </Stack>
                          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.4)', display: 'block', mb: 1 }}>
                            Click to inject standard technical terms to improve general job matching overlap:
                          </Typography>
                          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                            {['CI/CD Pipelines', 'RESTful APIs', 'Microservices', 'System Design', 'Unit Testing', 'Agile Methodologies', 'Performance Tuning'].map((term) => {
                              const isAlreadyAdded = resumeData.skills.includes(term);
                              return (
                                <Chip
                                  key={term}
                                  label={`+ ${term}`}
                                  size="small"
                                  onClick={() => addKeywordToSkills(term)}
                                  disabled={isAlreadyAdded}
                                  sx={{
                                    backgroundColor: 'rgba(129, 140, 248, 0.05)',
                                    color: isAlreadyAdded ? 'rgba(255,255,255,0.2)' : '#a5b4fc',
                                    borderColor: 'rgba(129, 140, 248, 0.15)',
                                    border: '1px solid',
                                    cursor: isAlreadyAdded ? 'default' : 'pointer',
                                    fontSize: '0.65rem'
                                  }}
                                />
                              );
                            })}
                          </Box>
                        </Box>

                        {/* 3. EXPERIENCE FIT */}
                        <Box sx={{ borderTop: '1px solid rgba(255,255,255,0.05)', pt: 1.5 }}>
                          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)', fontWeight: 800 }}>
                              3. EXPERIENCE FIT {getComp("Experience Fit") ? `(${getComp("Experience Fit").score.toFixed(0)}/100)` : ''}
                            </Typography>
                          </Stack>
                          {getComp("Experience Fit") && (
                            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', display: 'block', mb: 1 }}>
                              {getComp("Experience Fit").explanation}
                            </Typography>
                          )}
                          <Button
                            variant="outlined"
                            size="small"
                            onClick={standardizeExperienceDates}
                            sx={{ fontSize: '0.7rem', py: 0.5, borderColor: 'rgba(129, 140, 248, 0.3)', color: '#a5b4fc', background: 'rgba(129, 140, 248, 0.03)' }}
                          >
                            🔧 Standardize Date Formats
                          </Button>
                          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.3)', display: 'block', mt: 0.5 }}>
                            Enforces consistent spacing around timeline separators (e.g. "2022 - Present").
                          </Typography>
                        </Box>

                        {/* 4. SECTION COMPLETENESS */}
                        <Box sx={{ borderTop: '1px solid rgba(255,255,255,0.05)', pt: 1.5 }}>
                          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)', fontWeight: 800, display: 'block', mb: 1.5 }}>
                            4. SECTION COMPLETENESS {getComp("Section Completeness") ? `(${getComp("Section Completeness").score.toFixed(0)}/100)` : ''}
                          </Typography>
                          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
                            {!resumeData.summary && (
                              <Button
                                variant="outlined"
                                size="small"
                                onClick={() => handleSummaryChange("An experienced engineer specializing in building high-scale applications, optimizing backend workflows, and leading cross-functional teams.")}
                                sx={{ fontSize: '0.7rem', py: 0.5, borderColor: 'rgba(244, 114, 182, 0.3)', color: '#f472b6', background: 'rgba(244, 114, 182, 0.03)' }}
                              >
                                + Add Summary
                              </Button>
                            )}
                            {resumeData.experience.length === 0 && (
                              <Button
                                variant="outlined"
                                size="small"
                                onClick={addExperience}
                                sx={{ fontSize: '0.7rem', py: 0.5, borderColor: 'rgba(244, 114, 182, 0.3)', color: '#f472b6', background: 'rgba(244, 114, 182, 0.03)' }}
                              >
                                + Add Experience
                              </Button>
                            )}
                            {resumeData.projects.length === 0 && (
                              <Button
                                variant="outlined"
                                size="small"
                                onClick={addProject}
                                sx={{ fontSize: '0.7rem', py: 0.5, borderColor: 'rgba(244, 114, 182, 0.3)', color: '#f472b6', background: 'rgba(244, 114, 182, 0.03)' }}
                              >
                                + Add Projects
                              </Button>
                            )}
                            {resumeData.education.length === 0 && (
                              <Button
                                variant="outlined"
                                size="small"
                                onClick={addEducation}
                                sx={{ fontSize: '0.7rem', py: 0.5, borderColor: 'rgba(244, 114, 182, 0.3)', color: '#f472b6', background: 'rgba(244, 114, 182, 0.03)' }}
                              >
                                + Add Education
                              </Button>
                            )}
                            {resumeData.summary && resumeData.experience.length > 0 && resumeData.projects.length > 0 && resumeData.education.length > 0 && (
                              <Typography variant="caption" sx={{ color: '#34d399', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                ✓ All essential sections (Summary, Experience, Projects, Education) are present.
                              </Typography>
                            )}
                          </Stack>
                        </Box>

                        {/* 5. MEASURABLE IMPACT */}
                        <Box sx={{ borderTop: '1px solid rgba(255,255,255,0.05)', pt: 1.5 }}>
                          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)', fontWeight: 800 }}>
                              5. MEASURABLE IMPACT {getComp("Measurable Impact") ? `(${getComp("Measurable Impact").score.toFixed(0)}/100)` : ''}
                            </Typography>
                          </Stack>
                          
                          {getNonMetricHighlights().length > 0 ? (
                            <Stack spacing={1} sx={{ mt: 1 }}>
                              <Typography variant="caption" sx={{ color: '#fbbf24', fontWeight: 700 }}>
                                ⚠ Found {getNonMetricHighlights().length} achievement statements lacking quantifiable metrics.
                              </Typography>
                              {getNonMetricHighlights().slice(0, 3).map((item, i) => (
                                <Box key={i} sx={{ p: 1, borderRadius: 1.5, border: '1px solid rgba(255,255,255,0.04)', background: 'rgba(255,255,255,0.01)' }}>
                                  <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', display: 'block', mb: 0.5, fontStyle: 'italic' }}>
                                    "{item.text.length > 60 ? item.text.substring(0, 60) + '...' : item.text}"
                                  </Typography>
                                  <Stack direction="row" spacing={1}>
                                    <Chip
                                      label="+ Improve Uptime (99.9%)"
                                      size="small"
                                      onClick={() => injectMetricToHighlight(item.expIdx, item.hIdx, ", improving system uptime to 99.9% and reducing service alerts by 25%")}
                                      sx={{ fontSize: '0.6rem', height: 20, cursor: 'pointer', backgroundColor: 'rgba(129, 140, 248, 0.1)', color: '#a5b4fc' }}
                                    />
                                    <Chip
                                      label="+ Reduce Latency (30%)"
                                      size="small"
                                      onClick={() => injectMetricToHighlight(item.expIdx, item.hIdx, ", reducing API response latency by 30% and optimizing throughput")}
                                      sx={{ fontSize: '0.6rem', height: 20, cursor: 'pointer', backgroundColor: 'rgba(129, 140, 248, 0.1)', color: '#a5b4fc' }}
                                    />
                                  </Stack>
                                </Box>
                              ))}
                            </Stack>
                          ) : (
                            <Typography variant="caption" sx={{ color: '#34d399', fontWeight: 700 }}>
                              ✓ All achievements contain metric details or values.
                            </Typography>
                          )}
                        </Box>

                        {/* 6. ATS FORMAT */}
                        <Box sx={{ borderTop: '1px solid rgba(255,255,255,0.05)', pt: 1.5 }}>
                          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)', fontWeight: 800 }}>
                              6. ATS FORMAT COMPLIANCE {getComp("ATS Format") ? `(${getComp("ATS Format").score.toFixed(0)}/100)` : ''}
                            </Typography>
                          </Stack>
                          <Button
                            variant="outlined"
                            size="small"
                            onClick={optimizeAtsFormat}
                            sx={{ fontSize: '0.7rem', py: 0.5, borderColor: 'rgba(129, 140, 248, 0.3)', color: '#a5b4fc', background: 'rgba(129, 140, 248, 0.03)' }}
                          >
                            🔧 Optimize Parser Symbols
                          </Button>
                          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.3)', display: 'block', mt: 0.5 }}>
                            Replaces pipe symbols `|` and tabs with spaces or commas to avoid parsing alignment glitches.
                          </Typography>
                        </Box>

                        {/* 7. FORMATTING COMPLIANCE WARNINGS */}
                        <Box sx={{ borderTop: '1px solid rgba(255,255,255,0.05)', pt: 1.5 }}>
                          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)', fontWeight: 800, display: 'block', mb: 1 }}>
                            7. FORMATTING COMPLIANCE WARNINGS
                          </Typography>
                          {analysis?.ats_score?.penalties && analysis.ats_score.penalties.length > 0 ? (
                            <Stack spacing={1}>
                              {analysis.ats_score.penalties.map((penalty: string, i: number) => {
                                const isOutdated = penalty.toLowerCase().includes("outdated");
                                return (
                                  <Box key={i} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
                                    <Typography variant="caption" sx={{ color: '#fbbf24', fontSize: '0.7rem' }}>
                                      • {penalty}
                                    </Typography>
                                    {isOutdated && (
                                      <Button
                                        variant="outlined"
                                        size="small"
                                        color="warning"
                                        onClick={fixOutdatedPhrases}
                                        sx={{ fontSize: '0.6rem', py: 0.1, height: 18, minWidth: 60 }}
                                      >
                                        Auto-Fix
                                      </Button>
                                    )}
                                  </Box>
                                );
                              })}
                            </Stack>
                          ) : (
                            <Typography variant="caption" sx={{ color: '#34d399', fontWeight: 700 }}>
                              ✓ 0 formatting penalties active.
                            </Typography>
                          )}
                        </Box>

                        {/* 8. CANDIDATE INSIGHTS */}
                        <Box sx={{ borderTop: '1px solid rgba(255,255,255,0.05)', pt: 1.5 }}>
                          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)', fontWeight: 800, display: 'block', mb: 1 }}>
                            8. CANDIDATE LEVEL INSIGHTS
                          </Typography>
                          {analysis?.candidate_insights && analysis.candidate_insights.length > 0 && (
                            <Stack spacing={0.5} sx={{ mb: 1 }}>
                              {analysis.candidate_insights.map((insight: string, idx: number) => (
                                <Typography key={idx} variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', display: 'block', fontSize: '0.7rem' }}>
                                  • {insight}
                                </Typography>
                              ))}
                            </Stack>
                          )}
                          <Button
                            variant="outlined"
                            size="small"
                            onClick={analysis?.candidate_insights?.[0]?.toLowerCase().includes("student") ? injectStudentCoursework : injectProLeadership}
                            sx={{ fontSize: '0.7rem', py: 0.5, borderColor: 'rgba(129, 140, 248, 0.3)', color: '#a5b4fc', background: 'rgba(129, 140, 248, 0.03)' }}
                          >
                            {analysis?.candidate_insights?.[0]?.toLowerCase().includes("student") ? "+ Inject Entry Project Boilerplate" : "+ Inject Leadership Bullet"}
                          </Button>
                        </Box>
                      </>
                    );
                  })()}
                  
                </Stack>
              </AccordionDetails>
            </Accordion>


            {/* Contact Details accordion */}
            <Accordion className="glass-card" defaultExpanded sx={{ borderRadius: '16px !important', overflow: 'hidden' }}>
              <AccordionSummary expandIcon={<ExpandMoreIcon sx={{ color: '#ffffff' }} />}>
                <Typography sx={{ fontWeight: 850, fontSize: '0.9rem', color: '#818cf8' }}>Contact & Header</Typography>
              </AccordionSummary>
              <AccordionDetails sx={{ pt: 0 }}>
                <Stack spacing={2}>
                  <TextField
                    label="Full Name"
                    variant="outlined"
                    fullWidth
                    size="small"
                    value={resumeData.contact.name || ''}
                    onChange={(e) => handleContactChange('name', e.target.value)}
                  />
                  <Stack direction="row" spacing={2}>
                    <TextField
                      label="Email"
                      variant="outlined"
                      fullWidth
                      size="small"
                      value={resumeData.contact.email || ''}
                      onChange={(e) => handleContactChange('email', e.target.value)}
                    />
                    <TextField
                      label="Phone"
                      variant="outlined"
                      fullWidth
                      size="small"
                      value={resumeData.contact.phone || ''}
                      onChange={(e) => handleContactChange('phone', e.target.value)}
                    />
                  </Stack>
                  <TextField
                    label="Location (City, State)"
                    variant="outlined"
                    fullWidth
                    size="small"
                    value={resumeData.contact.location || ''}
                    onChange={(e) => handleContactChange('location', e.target.value)}
                  />
                  <TextField
                    label="LinkedIn URL"
                    variant="outlined"
                    fullWidth
                    size="small"
                    value={resumeData.contact.linkedin || ''}
                    onChange={(e) => handleContactChange('linkedin', e.target.value)}
                  />
                  <TextField
                    label="GitHub URL"
                    variant="outlined"
                    fullWidth
                    size="small"
                    value={resumeData.contact.github || ''}
                    onChange={(e) => handleContactChange('github', e.target.value)}
                  />
                  <TextField
                    label="Portfolio Website"
                    variant="outlined"
                    fullWidth
                    size="small"
                    value={resumeData.contact.website || ''}
                    onChange={(e) => handleContactChange('website', e.target.value)}
                  />
                </Stack>
              </AccordionDetails>
            </Accordion>

            {/* Summary accordion */}
            <Accordion className="glass-card" sx={{ borderRadius: '16px !important', overflow: 'hidden' }}>
              <AccordionSummary expandIcon={<ExpandMoreIcon sx={{ color: '#ffffff' }} />}>
                <Typography sx={{ fontWeight: 850, fontSize: '0.9rem', color: '#818cf8' }}>Professional Summary</Typography>
              </AccordionSummary>
              <AccordionDetails sx={{ pt: 0 }}>
                <TextField
                  placeholder="Summarize your professional experience, goals, and key competencies here..."
                  variant="outlined"
                  fullWidth
                  multiline
                  rows={4}
                  value={resumeData.summary || ''}
                  onChange={(e) => handleSummaryChange(e.target.value)}
                />
              </AccordionDetails>
            </Accordion>

            {/* Skills accordion */}
            <Accordion className="glass-card" sx={{ borderRadius: '16px !important', overflow: 'hidden' }}>
              <AccordionSummary expandIcon={<ExpandMoreIcon sx={{ color: '#ffffff' }} />}>
                <Typography sx={{ fontWeight: 850, fontSize: '0.9rem', color: '#818cf8' }}>Skills & Technical Keywords</Typography>
              </AccordionSummary>
              <AccordionDetails sx={{ pt: 0 }}>
                <TextField
                  label="Keywords (comma separated)"
                  variant="outlined"
                  fullWidth
                  multiline
                  rows={3}
                  value={resumeData.skills.join(', ') || ''}
                  onChange={(e) => handleSkillsChange(e.target.value)}
                  placeholder="Python, React, TypeScript, FastAPI, Docker, PostgreSQL..."
                />
                <Box sx={{ mt: 1.5, display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                  {resumeData.skills.map((skill, index) => (
                    <Chip
                      key={index}
                      label={skill}
                      size="small"
                      sx={{
                        backgroundColor: 'rgba(129, 140, 248, 0.08)',
                        color: '#a5b4fc',
                        borderColor: 'rgba(129, 140, 248, 0.2)',
                        fontWeight: 700,
                        border: '1px solid'
                      }}
                    />
                  ))}
                </Box>
              </AccordionDetails>
            </Accordion>

            {/* Experience accordion */}
            <Accordion className="glass-card" sx={{ borderRadius: '16px !important', overflow: 'hidden' }}>
              <AccordionSummary expandIcon={<ExpandMoreIcon sx={{ color: '#ffffff' }} />}>
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', width: '100%', pr: 2 }}>
                  <Typography sx={{ fontWeight: 850, fontSize: '0.9rem', color: '#818cf8' }}>Professional Experience</Typography>
                  <Chip
                    label={`${resumeData.experience.length} Items`}
                    size="small"
                    sx={{ height: 20, fontSize: '0.7rem', backgroundColor: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.6)' }}
                  />
                </Stack>
              </AccordionSummary>
              <AccordionDetails sx={{ pt: 0 }}>
                <Stack spacing={3}>
                  {resumeData.experience.map((exp, idx) => (
                    <Card key={idx} sx={{ backgroundColor: 'rgba(255, 255, 255, 0.01) !important', border: '1px solid rgba(255, 255, 255, 0.03) !important', p: 2, borderRadius: 3 }}>
                      <Stack spacing={2}>
                        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                          <Typography variant="caption" sx={{ fontWeight: 800, color: 'rgba(255,255,255,0.4)' }}>
                            EXPERIENCE ITEM #{idx + 1}
                          </Typography>
                          <IconButton size="small" color="error" onClick={() => removeExperience(idx)}>
                            <DeleteIcon sx={{ fontSize: 18 }} />
                          </IconButton>
                        </Stack>

                        <Stack direction="row" spacing={2}>
                          <TextField
                            label="Company"
                            variant="outlined"
                            fullWidth
                            size="small"
                            value={exp.company || ''}
                            onChange={(e) => handleExperienceChange(idx, 'company', e.target.value)}
                          />
                          <TextField
                            label="Job Position"
                            variant="outlined"
                            fullWidth
                            size="small"
                            value={exp.position || ''}
                            onChange={(e) => handleExperienceChange(idx, 'position', e.target.value)}
                          />
                        </Stack>
                        
                        <Stack direction="row" spacing={2}>
                          <TextField
                            label="Duration (e.g. 2020 - Present)"
                            variant="outlined"
                            fullWidth
                            size="small"
                            value={exp.duration || ''}
                            onChange={(e) => handleExperienceChange(idx, 'duration', e.target.value)}
                          />
                          <TextField
                            label="Location"
                            variant="outlined"
                            fullWidth
                            size="small"
                            value={exp.location || ''}
                            onChange={(e) => handleExperienceChange(idx, 'location', e.target.value)}
                          />
                        </Stack>

                        <TextField
                          label="Technologies Used (Tech Stack)"
                          variant="outlined"
                          fullWidth
                          size="small"
                          placeholder="React, TypeScript, Go, Docker"
                          value={exp.tech || ''}
                          onChange={(e) => handleExperienceChange(idx, 'tech', e.target.value)}
                        />

                        {/* Bullet Highlights */}
                        <Stack spacing={1}>
                          <Typography variant="caption" sx={{ fontWeight: 800, color: 'rgba(255,255,255,0.6)' }}>
                            Impact Statement Highlights
                          </Typography>
                          {exp.highlights.map((h, hIdx) => (
                            <Stack key={hIdx} direction="row" spacing={1} sx={{ alignItems: 'flex-start', width: '100%' }}>
                              <ArrowRightIcon sx={{ color: '#818cf8', mt: 1 }} />
                              <TextField
                                variant="outlined"
                                fullWidth
                                multiline
                                size="small"
                                value={h}
                                onChange={(e) => handleHighlightChange(idx, hIdx, e.target.value)}
                              />
                              <Tooltip title="Optimize with AI">
                                <IconButton
                                  size="small"
                                  onClick={() => handleOptimizeBulletClick(idx, hIdx, h)}
                                  sx={{
                                    color: '#f472b6',
                                    mt: 0.5,
                                    '&:hover': { color: '#818cf8', background: 'rgba(129, 140, 248, 0.08)' }
                                  }}
                                >
                                  <AutoFixHighIcon sx={{ fontSize: 16 }} />
                                </IconButton>
                              </Tooltip>
                              <IconButton size="small" color="error" sx={{ mt: 0.5 }} onClick={() => removeHighlight(idx, hIdx)}>
                                <DeleteIcon sx={{ fontSize: 16 }} />
                              </IconButton>
                            </Stack>
                          ))}
                          <Button
                            variant="text"
                            size="small"
                            startIcon={<AddIcon />}
                            onClick={() => addHighlight(idx)}
                            sx={{ alignSelf: 'flex-start', color: '#a5b4fc', fontSize: '0.75rem', fontWeight: 700 }}
                          >
                            Add Bullet Point
                          </Button>
                        </Stack>
                      </Stack>
                    </Card>
                  ))}
                  <Button
                    variant="outlined"
                    startIcon={<AddIcon />}
                    onClick={addExperience}
                    sx={{
                      borderColor: 'rgba(129, 140, 248, 0.25)',
                      color: '#a5b4fc',
                      background: 'rgba(129, 140, 248, 0.02)',
                      fontWeight: 800,
                      borderRadius: 3
                    }}
                  >
                    Add Experience Item
                  </Button>
                </Stack>
              </AccordionDetails>
            </Accordion>

            {/* Education accordion */}
            <Accordion className="glass-card" sx={{ borderRadius: '16px !important', overflow: 'hidden' }}>
              <AccordionSummary expandIcon={<ExpandMoreIcon sx={{ color: '#ffffff' }} />}>
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', width: '100%', pr: 2 }}>
                  <Typography sx={{ fontWeight: 850, fontSize: '0.9rem', color: '#818cf8' }}>Education History</Typography>
                  <Chip
                    label={`${resumeData.education.length} Items`}
                    size="small"
                    sx={{ height: 20, fontSize: '0.7rem', backgroundColor: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.6)' }}
                  />
                </Stack>
              </AccordionSummary>
              <AccordionDetails sx={{ pt: 0 }}>
                <Stack spacing={3}>
                  {resumeData.education.map((edu, idx) => (
                    <Card key={idx} sx={{ backgroundColor: 'rgba(255, 255, 255, 0.01) !important', border: '1px solid rgba(255, 255, 255, 0.03) !important', p: 2, borderRadius: 3 }}>
                      <Stack spacing={2}>
                        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                          <Typography variant="caption" sx={{ fontWeight: 800, color: 'rgba(255,255,255,0.4)' }}>
                            EDUCATION ITEM #{idx + 1}
                          </Typography>
                          <IconButton size="small" color="error" onClick={() => removeEducation(idx)}>
                            <DeleteIcon sx={{ fontSize: 18 }} />
                          </IconButton>
                        </Stack>

                        <TextField
                          label="School / Institution"
                          variant="outlined"
                          fullWidth
                          size="small"
                          value={edu.institution || ''}
                          onChange={(e) => handleEducationChange(idx, 'institution', e.target.value)}
                        />
                        
                        <Stack direction="row" spacing={2}>
                          <TextField
                            label="Degree / Major"
                            variant="outlined"
                            fullWidth
                            size="small"
                            value={edu.degree || ''}
                            onChange={(e) => handleEducationChange(idx, 'degree', e.target.value)}
                          />
                          <TextField
                            label="GPA"
                            variant="outlined"
                            size="small"
                            sx={{ width: 140 }}
                            value={edu.gpa || ''}
                            onChange={(e) => handleEducationChange(idx, 'gpa', e.target.value)}
                          />
                        </Stack>

                        <Stack direction="row" spacing={2}>
                          <TextField
                            label="Duration (e.g. 2018 - 2022)"
                            variant="outlined"
                            fullWidth
                            size="small"
                            value={edu.duration || ''}
                            onChange={(e) => handleEducationChange(idx, 'duration', e.target.value)}
                          />
                          <TextField
                            label="Location"
                            variant="outlined"
                            fullWidth
                            size="small"
                            value={edu.location || ''}
                            onChange={(e) => handleEducationChange(idx, 'location', e.target.value)}
                          />
                        </Stack>
                      </Stack>
                    </Card>
                  ))}
                  <Button
                    variant="outlined"
                    startIcon={<AddIcon />}
                    onClick={addEducation}
                    sx={{
                      borderColor: 'rgba(129, 140, 248, 0.25)',
                      color: '#a5b4fc',
                      background: 'rgba(129, 140, 248, 0.02)',
                      fontWeight: 800,
                      borderRadius: 3
                    }}
                  >
                    Add Education Item
                  </Button>
                </Stack>
              </AccordionDetails>
            </Accordion>

            {/* Projects accordion */}
            <Accordion className="glass-card" sx={{ borderRadius: '16px !important', overflow: 'hidden' }}>
              <AccordionSummary expandIcon={<ExpandMoreIcon sx={{ color: '#ffffff' }} />}>
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', width: '100%', pr: 2 }}>
                  <Typography sx={{ fontWeight: 850, fontSize: '0.9rem', color: '#818cf8' }}>Technical Projects</Typography>
                  <Chip
                    label={`${resumeData.projects.length} Items`}
                    size="small"
                    sx={{ height: 20, fontSize: '0.7rem', backgroundColor: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.6)' }}
                  />
                </Stack>
              </AccordionSummary>
              <AccordionDetails sx={{ pt: 0 }}>
                <Stack spacing={3}>
                  {resumeData.projects.map((proj, idx) => (
                    <Card key={idx} sx={{ backgroundColor: 'rgba(255, 255, 255, 0.01) !important', border: '1px solid rgba(255, 255, 255, 0.03) !important', p: 2, borderRadius: 3 }}>
                      <Stack spacing={2}>
                        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                          <Typography variant="caption" sx={{ fontWeight: 800, color: 'rgba(255,255,255,0.4)' }}>
                            PROJECT ITEM #{idx + 1}
                          </Typography>
                          <IconButton size="small" color="error" onClick={() => removeProject(idx)}>
                            <DeleteIcon sx={{ fontSize: 18 }} />
                          </IconButton>
                        </Stack>

                        <TextField
                          label="Project Name"
                          variant="outlined"
                          fullWidth
                          size="small"
                          value={proj.name || ''}
                          onChange={(e) => handleProjectChange(idx, 'name', e.target.value)}
                        />
                        
                        <Stack direction="row" spacing={2}>
                          <TextField
                            label="Technologies Used"
                            variant="outlined"
                            fullWidth
                            size="small"
                            placeholder="React, AWS, Docker"
                            value={proj.tech || ''}
                            onChange={(e) => handleProjectChange(idx, 'tech', e.target.value)}
                          />
                          <TextField
                            label="Link"
                            variant="outlined"
                            fullWidth
                            size="small"
                            placeholder="github.com/..."
                            value={proj.link || ''}
                            onChange={(e) => handleProjectChange(idx, 'link', e.target.value)}
                          />
                        </Stack>

                        <TextField
                          label="Description / Key Achievements"
                          variant="outlined"
                          fullWidth
                          multiline
                          rows={3}
                          value={proj.description || ''}
                          onChange={(e) => handleProjectChange(idx, 'description', e.target.value)}
                        />
                      </Stack>
                    </Card>
                  ))}
                  <Button
                    variant="outlined"
                    startIcon={<AddIcon />}
                    onClick={addProject}
                    sx={{
                      borderColor: 'rgba(129, 140, 248, 0.25)',
                      color: '#a5b4fc',
                      background: 'rgba(129, 140, 248, 0.02)',
                      fontWeight: 800,
                      borderRadius: 3
                    }}
                  >
                    Add Project Item
                  </Button>
                </Stack>
              </AccordionDetails>
            </Accordion>

            {/* Certifications accordion */}
            <Accordion className="glass-card" sx={{ borderRadius: '16px !important', overflow: 'hidden' }}>
              <AccordionSummary expandIcon={<ExpandMoreIcon sx={{ color: '#ffffff' }} />}>
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', width: '100%', pr: 2 }}>
                  <Typography sx={{ fontWeight: 850, fontSize: '0.9rem', color: '#818cf8' }}>Certifications & Credentials</Typography>
                  <Chip
                    label={`${(resumeData.certifications || []).length} Items`}
                    size="small"
                    sx={{ height: 20, fontSize: '0.7rem', backgroundColor: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.6)' }}
                  />
                </Stack>
              </AccordionSummary>
              <AccordionDetails sx={{ pt: 0 }}>
                <Stack spacing={3}>
                  {(resumeData.certifications || []).map((cert, idx) => (
                    <Card key={idx} sx={{ backgroundColor: 'rgba(255, 255, 255, 0.01) !important', border: '1px solid rgba(255, 255, 255, 0.03) !important', p: 2, borderRadius: 3 }}>
                      <Stack spacing={2}>
                        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                          <Typography variant="caption" sx={{ fontWeight: 800, color: 'rgba(255,255,255,0.4)' }}>
                            CERTIFICATION ITEM #{idx + 1}
                          </Typography>
                          <IconButton size="small" color="error" onClick={() => removeCertification(idx)}>
                            <DeleteIcon sx={{ fontSize: 18 }} />
                          </IconButton>
                        </Stack>

                        <TextField
                          label="Certification Name"
                          variant="outlined"
                          fullWidth
                          size="small"
                          value={cert.name || ''}
                          onChange={(e) => handleCertificationChange(idx, 'name', e.target.value)}
                        />

                        <Stack direction="row" spacing={2}>
                          <TextField
                            label="Issuing Organization"
                            variant="outlined"
                            fullWidth
                            size="small"
                            value={cert.issuer || ''}
                            onChange={(e) => handleCertificationChange(idx, 'issuer', e.target.value)}
                          />
                          <TextField
                            label="Date / Year"
                            variant="outlined"
                            size="small"
                            sx={{ width: 140 }}
                            value={cert.date || ''}
                            onChange={(e) => handleCertificationChange(idx, 'date', e.target.value)}
                          />
                        </Stack>

                        <TextField
                          label="Verification Link / ID"
                          variant="outlined"
                          fullWidth
                          size="small"
                          value={cert.link || ''}
                          onChange={(e) => handleCertificationChange(idx, 'link', e.target.value)}
                        />
                      </Stack>
                    </Card>
                  ))}
                  <Button
                    variant="outlined"
                    startIcon={<AddIcon />}
                    onClick={addCertification}
                    sx={{
                      borderColor: 'rgba(129, 140, 248, 0.25)',
                      color: '#a5b4fc',
                      background: 'rgba(129, 140, 248, 0.02)',
                      fontWeight: 800,
                      borderRadius: 3
                    }}
                  >
                    Add Certification
                  </Button>
                </Stack>
              </AccordionDetails>
            </Accordion>

          </Stack>
        </Box>
        
        {/* Right Column: Live print preview iframe */}
        <Box className="builder-preview-pane">
          <Box className="preview-container-wrapper">
            <Box className="preview-floating-hint">
              <TouchAppIcon sx={{ fontSize: '0.85rem' }} /> PDF margins and style rendering shown
            </Box>
            <iframe
              className="resume-live-preview-iframe"
              srcDoc={previewHtml}
              title="Live Resume Print Preview"
            />
          </Box>
        </Box>

      </Box>

      {/* Dialog for Bullet Point Optimizer */}
      <Dialog
        open={activeOptIndex !== null}
        onClose={() => setActiveOptIndex(null)}
        className="glass-dialog"
      >
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 1 }}>
          <Typography variant="h6" sx={{ fontWeight: 950, color: '#ffffff', letterSpacing: '-0.02em', display: 'flex', alignItems: 'center', gap: 1 }}>
            <AutoFixHighIcon sx={{ color: '#f472b6' }} /> AI Bullet Point Optimizer
          </Typography>
          <IconButton onClick={() => setActiveOptIndex(null)} size="small" sx={{ color: 'rgba(255,255,255,0.45)' }}>
            <span style={{ fontSize: 20 }}>&times;</span>
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ pt: 1.5 }}>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.45)', display: 'block', mb: 2.5 }}>
            We rewrite your statement using the STAR method, injecting key metrics and job-aligned terms.
          </Typography>

          {activeOptIndex !== null && (
            <Stack spacing={3}>
              <Box sx={{ p: 2, background: 'rgba(255, 255, 255, 0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: 2.5 }}>
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.4)', fontWeight: 800, display: 'block', mb: 0.5 }}>
                  ORIGINAL BULLET POINT:
                </Typography>
                <Typography sx={{ color: 'rgba(255,255,255,0.85)', fontSize: '0.85rem', fontStyle: 'italic', lineHeight: 1.5 }}>
                  "{resumeData.experience[activeOptIndex.expIdx]?.highlights[activeOptIndex.hIdx]}"
                </Typography>
              </Box>

              {isOptimizingBullet ? (
                <Stack spacing={2} sx={{ py: 3, alignItems: 'center' }}>
                  <Typography variant="body2" sx={{ color: '#a5b4fc', fontWeight: 800, animation: 'pulse 1.5s infinite' }}>
                    AI is optimizing your achievement statement...
                  </Typography>
                  <LinearProgress sx={{ width: '100%', borderRadius: 2 }} color="secondary" />
                </Stack>
              ) : optimizerError ? (
                <Alert severity="error" sx={{ backgroundColor: 'rgba(248, 113, 113, 0.05)', border: '1px solid rgba(248, 113, 113, 0.15)', color: '#f87171' }}>
                  {optimizerError}
                </Alert>
              ) : (
                <Stack spacing={2}>
                  <Typography variant="caption" sx={{ color: '#34d399', fontWeight: 800 }}>
                    Select an optimized variation to replace the bullet point:
                  </Typography>
                  {optSuggestions.map((suggestion, index) => (
                    <Box
                      key={index}
                      onClick={() => applyOptimizedBullet(activeOptIndex.expIdx, activeOptIndex.hIdx, suggestion)}
                      sx={{
                        p: 2,
                        background: 'rgba(255, 255, 255, 0.02)',
                        border: '1px solid rgba(255, 255, 255, 0.05)',
                        borderRadius: 3,
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                        '&:hover': {
                          background: 'rgba(129, 140, 248, 0.08)',
                          borderColor: 'rgba(129, 140, 248, 0.25)',
                          transform: 'translateY(-2px)'
                        }
                      }}
                    >
                      <Typography sx={{ color: '#ffffff', fontSize: '0.85rem', lineHeight: 1.5 }}>
                        {suggestion}
                      </Typography>
                    </Box>
                  ))}
                </Stack>
              )}
            </Stack>
          )}
        </DialogContent>
      </Dialog>
    </Box>
  );
}

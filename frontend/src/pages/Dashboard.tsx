import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh';
import BoltIcon from '@mui/icons-material/Bolt';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import DescriptionIcon from '@mui/icons-material/Description';
import InsightsIcon from '@mui/icons-material/Insights';
import PsychologyIcon from '@mui/icons-material/Psychology';
import RocketLaunchIcon from '@mui/icons-material/RocketLaunch';
import WorkIcon from '@mui/icons-material/Work';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import TerminalIcon from '@mui/icons-material/Terminal';
import HistoryIcon from '@mui/icons-material/History';
import DashboardIcon from '@mui/icons-material/Dashboard';
import InfoIcon from '@mui/icons-material/Info';
import SettingsIcon from '@mui/icons-material/Settings';
import AlertIcon from '@mui/icons-material/WarningAmber';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  FormControl,
  InputLabel,
  LinearProgress,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  IconButton,
  CircularProgress,
} from '@mui/material';
import { useMutation } from '@tanstack/react-query';
import { useMemo, useState, useEffect, useCallback, useRef } from 'react';
import type { ReactNode } from 'react';
import { analyzeResume, extractResume, recommendJobs, rewriteResume, getProfile, saveProfile, suggestCertifications } from '../api/resume';
import { BreakdownCard } from '../components/BreakdownCard';
import { ScoreGauge } from '../components/ScoreGauge';
import { SkillChips } from '../components/SkillChips';
import { ResumeTemplateBuilder } from '../components/ResumeTemplateBuilder';
import { ResumeChatbot } from '../components/ResumeChatbot';
import { TEMPLATE_PRESETS, renderMarkdownToHtml, parseResumeText, renderTemplateHtml, serializeResumeToText, type TemplateStyle, type ParsedResume, type ExperienceItem, type CertificationItem } from '../data/resumeTemplates';
import type { AnalysisRequest, CandidateType } from '../types/analysis';


const sampleResume = `Upload or Type your resume here`;

const sampleJob = `Paste JD here`;

interface HistoryItem {
  timestamp: string;
  score: number;
  candidateType: CandidateType;
  resumeSnippet: string;
  jobSnippet: string;
}

export function Dashboard() {
  const [activeNav, setActiveNav] = useState<'editor' | 'history' | 'settings' | 'parser_visualizer'>('editor');
  const [workspaceTab, setWorkspaceTab] = useState<'match' | 'rewrite' | 'templates'>('match');
  const [resumeText, setResumeText] = useState(sampleResume);
  const [jobDescription, setJobDescription] = useState(sampleJob);
  const [candidateType, setCandidateType] = useState<CandidateType>('experienced');
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [historyList, setHistoryList] = useState<HistoryItem[]>([]);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [chosenTemplate, setChosenTemplate] = useState<TemplateStyle>('google');
  const [rewriteViewMode, setRewriteViewMode] = useState<'styled' | 'raw'>('styled');

  const [skillsInput, setSkillsInput] = useState('');
  const [showSavedNotice, setShowSavedNotice] = useState(false);
  const [generationJd, setGenerationJd] = useState<string | null>(null);
  const [isGeneratingFromProfile, setIsGeneratingFromProfile] = useState(false);

  // Master Profile Settings State
  const [profileData, setProfileData] = useState<ParsedResume>(() => {
    const defaultProfile: ParsedResume = {
      name: '',
      contact: { name: '', email: '', phone: '', linkedin: '', github: '', website: '', location: '' },
      summary: '',
      skills: [],
      experience: [],
      education: [],
      projects: [],
      certifications: []
    };
    const saved = localStorage.getItem('resumeiq_profile_settings');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return {
          name: parsed.name ?? '',
          contact: { ...defaultProfile.contact, ...(parsed.contact || {}) },
          summary: parsed.summary ?? '',
          skills: parsed.skills ?? [],
          experience: parsed.experience ?? [],
          education: parsed.education ?? [],
          projects: parsed.projects ?? [],
          certifications: parsed.certifications ?? []
        };
      } catch (e) {
        console.error(e);
      }
    }
    return defaultProfile;
  });

  // Load profile from DB on mount
  useEffect(() => {
    getProfile()
      .then(res => {
        if (res && res.profile_data) {
          const parsed = res.profile_data;
          const defaultProfile = {
            name: '',
            contact: { name: '', email: '', phone: '', linkedin: '', github: '', website: '', location: '' },
            summary: '',
            skills: [],
            experience: [],
            education: [],
            projects: [],
            certifications: []
          };
          setProfileData({
            name: parsed.name ?? '',
            contact: { ...defaultProfile.contact, ...(parsed.contact || {}) },
            summary: parsed.summary ?? '',
            skills: parsed.skills ?? [],
            experience: parsed.experience ?? [],
            education: parsed.education ?? [],
            projects: parsed.projects ?? [],
            certifications: parsed.certifications ?? []
          });
        }
      })
      .catch(err => {
        console.error("Failed to load profile from DB:", err);
      });
  }, []);

  // Save profile to localStorage whenever it changes as local backup
  useEffect(() => {
    localStorage.setItem('resumeiq_profile_settings', JSON.stringify(profileData));
  }, [profileData]);

  // Synchronize skillsInput text field whenever profileData.skills changes
  useEffect(() => {
    if (profileData && profileData.skills) {
      setSkillsInput(profileData.skills.join(', '));
    }
  }, [profileData.skills]);

  // Load master profile into the editor textarea
  const handleLoadMasterProfile = () => {
    const serialized = serializeResumeToText(profileData);
    if (serialized) {
      setResumeText(serialized);
      // If there's an active rewrite in rewrite tab, update it too
      if (rewriteMutation.data) {
        rewriteMutation.data.rewritten_resume = serialized;
      }
    }
  };

  const handleSaveProfile = () => {
    localStorage.setItem('resumeiq_profile_settings', JSON.stringify(profileData));
    saveProfile({ profile_data: profileData })
      .then(() => {
        setShowSavedNotice(true);
        setTimeout(() => setShowSavedNotice(false), 3000);
      })
      .catch(err => {
        console.error("Failed to save profile to DB:", err);
        alert("Failed to save profile settings to database. Please make sure backend services are online.");
      });
  };

  // Helper methods to update dynamic fields inside experience, education, projects
  const updateExperience = (index: number, key: keyof ExperienceItem, value: any) => {
    setProfileData(prev => {
      const list = [...prev.experience];
      list[index] = { ...list[index], [key]: value };
      return { ...prev, experience: list };
    });
  };

  const addExperience = () => {
    setProfileData(prev => ({
      ...prev,
      experience: [
        ...prev.experience,
        { company: '', position: '', location: '', duration: '', highlights: [] }
      ]
    }));
  };

  const deleteExperience = (index: number) => {
    setProfileData(prev => ({
      ...prev,
      experience: prev.experience.filter((_, i) => i !== index)
    }));
  };

  const addEducation = () => {
    setProfileData(prev => ({
      ...prev,
      education: [
        ...prev.education,
        { institution: '', degree: '', location: '', duration: '', gpa: '' }
      ]
    }));
  };

  const deleteEducation = (index: number) => {
    setProfileData(prev => ({
      ...prev,
      education: prev.education.filter((_, i) => i !== index)
    }));
  };

  const addProject = () => {
    setProfileData(prev => ({
      ...prev,
      projects: [
        ...prev.projects,
        { name: '', tech: '', description: '', link: '' }
      ]
    }));
  };

  const deleteProject = (index: number) => {
    setProfileData(prev => ({
      ...prev,
      projects: prev.projects.filter((_, i) => i !== index)
    }));
  };

  const updateCertification = (index: number, key: keyof CertificationItem, value: any) => {
    setProfileData(prev => {
      const list = [...(prev.certifications || [])];
      list[index] = { ...list[index], [key]: value };
      return { ...prev, certifications: list };
    });
  };

  const addCertification = () => {
    setProfileData(prev => ({
      ...prev,
      certifications: [
        ...(prev.certifications || []),
        { name: '', issuer: '', date: '', link: '' }
      ]
    }));
  };

  const deleteCertification = (index: number) => {
    setProfileData(prev => ({
      ...prev,
      certifications: (prev.certifications || []).filter((_, i) => i !== index)
    }));
  };

  const textFieldStyle = {
    '& .MuiOutlinedInput-root': {
      backgroundColor: 'rgba(8, 8, 12, 0.45)',
      border: '1px solid rgba(255, 255, 255, 0.05)',
      borderRadius: 2.5,
      color: '#cbd5e1',
      transition: 'all 0.2s ease',
      '&:hover': {
        borderColor: 'rgba(129, 140, 248, 0.25)',
        backgroundColor: 'rgba(8, 8, 12, 0.6)',
      },
      '&.Mui-focused': {
        borderColor: '#818cf8',
        boxShadow: '0 0 8px rgba(129, 140, 248, 0.15)',
      },
      '& fieldset': {
        border: 'none',
      }
    },
    '& .MuiInputLabel-root': {
      color: 'rgba(255, 255, 255, 0.4)',
      fontWeight: 700,
      fontSize: '0.85rem',
      '&.Mui-focused': {
        color: '#a5b4fc',
      }
    }
  };

  // Load history on mount
  useEffect(() => {
    const saved = localStorage.getItem('resumeiq_history');
    if (saved) {
      try {
        setHistoryList(JSON.parse(saved));
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  const payload = useMemo<AnalysisRequest>(
    () => ({
      resume_text: resumeText,
      job_description: jobDescription,
      candidate_type: candidateType,
    }),
    [candidateType, jobDescription, resumeText],
  );

  const analysisMutation = useMutation({
    mutationFn: analyzeResume,
    onSuccess: (data) => {
      // Save item to history list
      const newItem: HistoryItem = {
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        score: Math.round(data.ats_score.total_score),
        candidateType: candidateType,
        resumeSnippet: resumeText.substring(0, 60) + '...',
        jobSnippet: jobDescription.substring(0, 60) + '...',
      };
      const updated = [newItem, ...historyList.slice(0, 9)];
      setHistoryList(updated);
      localStorage.setItem('resumeiq_history', JSON.stringify(updated));
    }
  });

  const rewriteMutation = useMutation({
    mutationFn: rewriteResume,
  });
  const jobsMutation = useMutation({ mutationFn: recommendJobs });
  const certificationsMutation = useMutation({
    mutationFn: suggestCertifications,
  });
  const extractionMutation = useMutation({
    mutationFn: extractResume,
    onSuccess: (result) => {
      setResumeText(result.text);
      setUploadedFileName(`${result.filename} - ${result.word_count} words extracted`);
    },
  });

  const analysis = analysisMutation.data;
  const wordCount = resumeText.trim().split(/\s+/).filter(Boolean).length;
  const jobWordCount = jobDescription.trim().split(/\s+/).filter(Boolean).length;

  const ensureResumeText = () => {
    if (!resumeText || resumeText === sampleResume || resumeText.trim() === '') {
      const serialized = serializeResumeToText(profileData);
      if (serialized) {
        setResumeText(serialized);
        return serialized;
      }
    }
    return resumeText;
  };

  const runAnalysis = () => {
    const activeText = ensureResumeText();
    const currentPayload = {
      resume_text: activeText,
      job_description: jobDescription,
      candidate_type: candidateType,
    };
    analysisMutation.mutate(currentPayload);
    jobsMutation.mutate(currentPayload);
  };

  const handleAutoTailoring = (templateId: TemplateStyle, jdText: string) => {
    setIsGeneratingFromProfile(true);
    const profileText = serializeResumeToText(profileData);
    if (!profileText || profileText.trim().length < 50) {
      alert("Your master profile settings seem to be empty or too short. Please fill in your profile in Settings first!");
      setIsGeneratingFromProfile(false);
      setGenerationJd(null);
      return;
    }

    rewriteMutation.mutate({
      resume_text: profileText,
      job_description: jdText,
      candidate_type: candidateType,
    }, {
      onSuccess: (data) => {
        const currentPayload = {
          resume_text: data.rewritten_resume,
          job_description: jdText,
          candidate_type: candidateType,
        };
        analysisMutation.mutate(currentPayload);
        jobsMutation.mutate(currentPayload);
        
        setResumeText(data.rewritten_resume);
        
        setWorkspaceTab('templates');
        setIsGeneratingFromProfile(false);
        setGenerationJd(null);
      },
      onError: (err) => {
        console.error("Auto tailoring failed:", err);
        setIsGeneratingFromProfile(false);
        setGenerationJd(null);
        alert("Failed to tailor the resume. Please check backend logs or try again.");
      }
    });
  };

  const handleJdPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const pastedText = e.clipboardData.getData('text');
    if (pastedText && pastedText.trim().length >= 30) {
      setJobDescription(pastedText);
      setGenerationJd(pastedText);
      setIsTemplateModalOpen(true);
    }
  };

  const handleResumeUpload = (file?: File) => {
    if (!file) {
      return;
    }
    setUploadedFileName(file.name);
    extractionMutation.mutate(file);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    });
  };

  const loadHistoryItem = (item: HistoryItem) => {
    setResumeText(sampleResume); // or load real text if stored
    setJobDescription(sampleJob);
    setCandidateType(item.candidateType);
    setActiveNav('editor');
  };

  const clearHistory = () => {
    setHistoryList([]);
    localStorage.removeItem('resumeiq_history');
  };

  return (
    <Box className="app-shell">
      {/* Background Orbs */}
      <Box className="pointer-events-none fixed inset-0 z-0">
        <div className="orb orb-one" />
        <div className="orb orb-two" />
        <div className="orb orb-three" />
      </Box>

      {/* Top Navbar */}
      <div className="app-navbar">
        <div className="navbar-brand">
          <Box
            sx={{
              height: 34,
              width: 34,
              borderRadius: 2,
              background: 'linear-gradient(135deg, #818cf8, #f472b6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 15px rgba(129, 140, 248, 0.4)'
            }}
          >
            <TerminalIcon sx={{ color: '#ffffff', fontSize: 18 }} />
          </Box>
          <Typography variant="h6" sx={{ fontWeight: 950, color: '#ffffff', letterSpacing: '-0.04em' }}>
            ResumeIQ <span style={{ color: '#f472b6' }}>AI</span>
          </Typography>
          <Chip
            label="v1.2.0"
            size="small"
            sx={{
              height: 18,
              fontSize: '0.65rem',
              fontWeight: 800,
              backgroundColor: 'rgba(129, 140, 248, 0.1)',
              color: '#a5b4fc',
              border: '1px solid rgba(129, 140, 248, 0.15)'
            }}
          />
        </div>

        <div className="navbar-actions">
          <Box sx={{ display: { xs: 'none', sm: 'flex' }, alignItems: 'center', gap: 1 }}>
            <Box
              sx={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                backgroundColor: '#34d399',
                boxShadow: '0 0 8px #34d399',
                animation: 'pulse 2s infinite'
              }}
            />
            <Typography sx={{ color: 'rgba(255, 255, 255, 0.5)', fontWeight: 800, fontSize: '0.7rem', letterSpacing: '0.05em' }}>
              SERVICES ONLINE
            </Typography>
          </Box>
        </div>
      </div>

      {/* Main Layout Container */}
      <div className="main-body">
        {/* Sidebar Nav */}
        <Box className="sidebar-nav">
          <Box
            className={`sidebar-icon ${activeNav === 'editor' ? 'active' : ''}`}
            onClick={() => setActiveNav('editor')}
            title="Dashboard Editor"
          >
            <DashboardIcon />
          </Box>
          <Box
            className={`sidebar-icon ${activeNav === 'history' ? 'active' : ''}`}
            onClick={() => setActiveNav('history')}
            title="Match History"
          >
            <HistoryIcon />
          </Box>
          <Box
            className={`sidebar-icon ${activeNav === 'parser_visualizer' ? 'active' : ''}`}
            onClick={() => setActiveNav('parser_visualizer')}
            title="ATS Parser Sandbox"
          >
            <TerminalIcon />
          </Box>
          <Box
            sx={{ mt: 'auto' }}
            className={`sidebar-icon ${activeNav === 'settings' ? 'active' : ''}`}
            onClick={() => setActiveNav('settings')}
            title="Settings"
          >
            <SettingsIcon />
          </Box>
        </Box>

        {/* Dashboard Grid Split */}
        <Box className={`dashboard-layout ${workspaceTab === 'templates' || activeNav === 'settings' || activeNav === 'parser_visualizer' ? 'templates-only-layout' : ''}`}>

          {/* LEFT PANEL: Workspace */}
          <Box className={`workspace-panel ${workspaceTab === 'templates' || activeNav === 'settings' || activeNav === 'parser_visualizer' ? 'full-width-workspace' : ''}`}>
            {activeNav === 'editor' ? (
              <Stack spacing={3}>

                {/* Header title */}
                <Box>
                  <Typography variant="h4" sx={{ fontWeight: 950, color: '#ffffff', letterSpacing: '-0.03em' }}>
                    ATS Match Workspace
                  </Typography>
                  <Typography sx={{ color: 'rgba(255,255,255,0.45)', mt: 0.5, fontSize: '0.9rem' }}>
                    Paste resume details and vacancies to audit rules compliance and unlock optimization suggestions.
                  </Typography>
                </Box>

                {/* Workspace tab selectors */}
                <Box className="custom-tabs-container">
                  <Box
                    className={`custom-tab-button ${workspaceTab === 'match' ? 'active' : ''}`}
                    onClick={() => setWorkspaceTab('match')}
                  >
                    1. Resume & JD Input
                  </Box>
                  <Box
                    className={`custom-tab-button ${workspaceTab === 'rewrite' ? 'active' : ''}`}
                    onClick={() => setWorkspaceTab('rewrite')}
                  >
                    2. AI Optimized Rewrite
                  </Box>
                  <Box
                    className={`custom-tab-button ${workspaceTab === 'templates' ? 'active' : ''}`}
                    onClick={() => setWorkspaceTab('templates')}
                  >
                    3. Resume Templates
                  </Box>
                </Box>

                {workspaceTab === 'match' && (
                  <Stack spacing={3.5}>
                    {/* Drag and drop upload zone */}
                    <Box
                      component="label"
                      className="upload-zone interactive-card flex cursor-pointer flex-col items-center justify-center p-6 text-center"
                    >
                      <input
                        hidden
                        type="file"
                        accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown"
                        onChange={(event) => handleResumeUpload(event.target.files?.[0])}
                      />
                      <Box
                        sx={{
                          height: 48,
                          width: 48,
                          borderRadius: 3,
                          background: 'rgba(129, 140, 248, 0.1)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          border: '1px solid rgba(129, 140, 248, 0.2)',
                          color: '#818cf8',
                          mb: 1.5
                        }}
                      >
                        <CloudUploadIcon fontSize="small" />
                      </Box>
                      <Typography variant="subtitle1" sx={{ fontWeight: 850, color: '#ffffff', mb: 0.25 }}>
                        Drag & Drop Resume File
                      </Typography>
                      <Typography sx={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.75rem', maxWidth: 460 }}>
                        Supports PDF, DOCX, TXT, or MD format. Extracted text will populate the editor below.
                      </Typography>

                      {uploadedFileName && (
                        <Box sx={{ mt: 2 }}>
                          <Chip
                            icon={<DescriptionIcon sx={{ fontSize: '0.9rem', color: '#a5b4fc !important' }} />}
                            label={uploadedFileName}
                            size="small"
                            sx={{
                              backgroundColor: 'rgba(129, 140, 248, 0.08)',
                              color: '#a5b4fc',
                              borderColor: 'rgba(129, 140, 248, 0.2)',
                              fontWeight: 700
                            }}
                          />
                        </Box>
                      )}

                      {extractionMutation.isPending && (
                        <Box sx={{ mt: 2 }}>
                          <Chip label="Parsing text..." color="warning" size="small" sx={{ fontWeight: 700 }} />
                        </Box>
                      )}
                    </Box>

                    {/* Editor Inputs Grid */}
                    <div className="editor-grid">
                      {/* Resume Editor */}
                      <Stack spacing={1.5}>
                        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                          <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'rgba(255, 255, 255, 0.7)' }}>
                            Resume Contents
                          </Typography>
                          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                            <Button
                              size="small"
                              variant="text"
                              onClick={handleLoadMasterProfile}
                              sx={{
                                fontSize: '0.65rem',
                                color: '#a5b4fc',
                                fontWeight: 800,
                                textTransform: 'none',
                                p: 0,
                                minWidth: 0,
                                mr: 1,
                                '&:hover': { color: '#818cf8' }
                              }}
                            >
                              Load Master Profile
                            </Button>
                            <Chip
                              label={`${wordCount} words`}
                              size="small"
                              sx={{ height: 20, fontSize: '0.7rem', background: 'rgba(255, 255, 255, 0.04)', color: 'rgba(255, 255, 255, 0.5)' }}
                            />
                          </Stack>
                        </Stack>
                        <Box className="editor-container">
                          <textarea
                            className="editor-textarea"
                            value={resumeText}
                            onChange={(e) => setResumeText(e.target.value)}
                            rows={15}
                            placeholder="Paste your plain text resume content here..."
                          />
                        </Box>
                      </Stack>

                      {/* Job Description Editor */}
                      <Stack spacing={1.5}>
                        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                          <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'rgba(255, 255, 255, 0.7)' }}>
                            Target Job Description
                          </Typography>
                          <Chip
                            label={`${jobWordCount} words`}
                            size="small"
                            sx={{ height: 20, fontSize: '0.7rem', background: 'rgba(255, 255, 255, 0.04)', color: 'rgba(255, 255, 255, 0.5)' }}
                          />
                        </Stack>
                        <Box className="editor-container">
                          <textarea
                            className="editor-textarea"
                            value={jobDescription}
                            onChange={(e) => setJobDescription(e.target.value)}
                            onPaste={handleJdPaste}
                            rows={15}
                            placeholder="Paste the target job opening description here..."
                          />
                        </Box>
                      </Stack>
                    </div>

                    {/* Controls Footer */}
                    <div className="controls-footer">
                      <FormControl sx={{ minWidth: 200 }} size="small">
                        <InputLabel id="candidate-level-select">Candidate Level</InputLabel>
                        <Select
                          labelId="candidate-level-select"
                          label="Candidate Level"
                          value={candidateType}
                          onChange={(event) => setCandidateType(event.target.value as CandidateType)}
                          sx={{
                            background: 'rgba(10, 11, 16, 0.4)',
                            border: '1px solid rgba(255, 255, 255, 0.05)',
                            borderRadius: 3,
                          }}
                        >
                          <MenuItem value="student">Student / Entry</MenuItem>
                          <MenuItem value="experienced">Experienced Pro</MenuItem>
                        </Select>
                      </FormControl>

                      <div className="controls-buttons">
                        <Button
                          variant="outlined"
                          startIcon={<PsychologyIcon />}
                          disabled={analysisMutation.isPending}
                          onClick={runAnalysis}
                          sx={{
                            px: 3,
                            py: 1.25,
                            fontWeight: 800,
                            borderColor: 'rgba(255, 255, 255, 0.1)',
                            color: '#cbd5e1',
                            background: 'rgba(255, 255, 255, 0.02)',
                            '&:hover': {
                              borderColor: 'rgba(255, 255, 255, 0.25)',
                              background: 'rgba(255, 255, 255, 0.05)',
                            }
                          }}
                        >
                          {analysisMutation.isPending ? 'Calculating...' : 'Calculate ATS Match'}
                        </Button>

                        <Button
                          variant="contained"
                          startIcon={<AutoFixHighIcon />}
                          disabled={rewriteMutation.isPending || isGeneratingFromProfile}
                          onClick={() => {
                            if (!jobDescription || jobDescription === sampleJob || jobDescription.trim().length < 30) {
                              alert("Please enter or paste a valid Job Description first (minimum 30 characters).");
                              return;
                            }
                            setGenerationJd(jobDescription);
                            setIsTemplateModalOpen(true);
                          }}
                          sx={{
                            px: 3.5,
                            py: 1.25,
                            background: 'linear-gradient(135deg, #818cf8, #f472b6)',
                            boxShadow: '0 8px 25px rgba(129, 140, 248, 0.35)',
                            fontWeight: 900,
                            color: '#ffffff',
                            '&:hover': {
                              background: 'linear-gradient(135deg, #7079f4, #f43f8e)',
                            }
                          }}
                        >
                          {rewriteMutation.isPending ? 'Generating...' : 'Generate 100% ATS Resume'}
                        </Button>

                        <Button
                          variant="outlined"
                          startIcon={<AutoFixHighIcon />}
                          disabled={rewriteMutation.isPending}
                          onClick={() => {
                            const activeText = ensureResumeText();
                            rewriteMutation.mutate({
                              resume_text: activeText,
                              job_description: jobDescription,
                              candidate_type: candidateType,
                            }, {
                              onSuccess: () => {
                                setWorkspaceTab('rewrite');
                              }
                            });
                          }}
                          sx={{
                            px: 3,
                            py: 1.25,
                            fontWeight: 800,
                            borderColor: 'rgba(129, 140, 248, 0.25)',
                            color: '#a5b4fc',
                            background: 'rgba(129, 140, 248, 0.02)',
                            '&:hover': {
                              borderColor: 'rgba(129, 140, 248, 0.45)',
                              background: 'rgba(129, 140, 248, 0.08)',
                            }
                          }}
                        >
                          AI Rewrite Assist
                        </Button>
                      </div>
                    </div>
                  </Stack>
                )}

                 {workspaceTab === 'rewrite' && (
                  /* Rewrite Panel Tab */
                  <Card className="glass-card rounded-2xl">
                    <CardContent sx={{ p: 4.5 }}>
                      {rewriteMutation.data ? (
                        <Stack spacing={3}>
                          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                            <Box>
                              <Typography variant="h6" sx={{ fontWeight: 900, color: '#ffffff' }}>
                                AI Tailored Version
                              </Typography>
                              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.45)' }}>
                                Fact-preserving layout generated via {rewriteMutation.data.provider}
                              </Typography>
                            </Box>
                            <Stack direction="row" spacing={1.5}>
                              <Button
                                variant="contained"
                                size="small"
                                startIcon={<DescriptionIcon />}
                                onClick={() => setIsTemplateModalOpen(true)}
                                sx={{
                                  background: 'linear-gradient(135deg, #818cf8, #f472b6)',
                                  boxShadow: '0 4px 15px rgba(129, 140, 248, 0.25)',
                                  fontWeight: 800,
                                }}
                              >
                                Prepare Resume
                              </Button>
                              <Button
                                variant="outlined"
                                size="small"
                                startIcon={<ContentCopyIcon />}
                                onClick={() => copyToClipboard(rewriteMutation.data.rewritten_resume)}
                                sx={{
                                  borderColor: 'rgba(129, 140, 248, 0.3)',
                                  color: '#a5b4fc',
                                  background: 'rgba(129, 140, 248, 0.05)',
                                  fontWeight: 700
                                }}
                              >
                                {isCopied ? 'Copied!' : 'Copy'}
                              </Button>
                            </Stack>
                          </Stack>

                          {/* View mode toggle tabs */}
                          <Stack direction="row" spacing={1} sx={{ mt: 1, background: 'rgba(0,0,0,0.15)', p: 0.5, borderRadius: 2.5, width: 'fit-content' }}>
                            <Button
                              size="small"
                              variant={rewriteViewMode === 'styled' ? 'contained' : 'text'}
                              onClick={() => setRewriteViewMode('styled')}
                              sx={{
                                fontSize: '0.7rem',
                                fontWeight: 800,
                                py: 0.5,
                                px: 1.5,
                                background: rewriteViewMode === 'styled' ? 'rgba(255,255,255,0.06)' : 'transparent',
                                color: rewriteViewMode === 'styled' ? '#ffffff' : 'rgba(255,255,255,0.5)',
                                boxShadow: rewriteViewMode === 'styled' ? '0 2px 8px rgba(0,0,0,0.4)' : 'none',
                                textTransform: 'none'
                              }}
                            >
                              Styled Document View
                            </Button>
                            <Button
                              size="small"
                              variant={rewriteViewMode === 'raw' ? 'contained' : 'text'}
                              onClick={() => setRewriteViewMode('raw')}
                              sx={{
                                fontSize: '0.7rem',
                                fontWeight: 800,
                                py: 0.5,
                                px: 1.5,
                                background: rewriteViewMode === 'raw' ? 'rgba(255,255,255,0.06)' : 'transparent',
                                color: rewriteViewMode === 'raw' ? '#ffffff' : 'rgba(255,255,255,0.5)',
                                boxShadow: rewriteViewMode === 'raw' ? '0 2px 8px rgba(0,0,0,0.4)' : 'none',
                                textTransform: 'none'
                              }}
                            >
                              Raw Markdown Text
                            </Button>
                          </Stack>

                          {rewriteViewMode === 'styled' ? (
                            <Box 
                              sx={{
                                border: '1px solid rgba(255, 255, 255, 0.08)',
                                borderRadius: 4,
                                height: 500,
                                background: '#ffffff',
                                overflow: 'hidden',
                                boxShadow: '0 15px 35px rgba(0, 0, 0, 0.5)',
                                position: 'relative'
                              }}
                            >
                              <iframe
                                srcDoc={renderTemplateHtml(chosenTemplate, parseResumeText(rewriteMutation.data.rewritten_resume))}
                                title="AI Rewritten Styled Resume View"
                                style={{
                                  width: '100%',
                                  height: '100%',
                                  border: 'none',
                                  background: '#ffffff'
                                }}
                              />
                            </Box>
                          ) : (
                            <Box 
                              className="rewrite-panel-rendered"
                              sx={{
                                p: 4,
                                borderRadius: 3,
                                maxHeight: 500,
                                overflowY: 'auto',
                                background: 'rgba(5, 5, 8, 0.45) !important',
                                border: '1px solid rgba(255, 255, 255, 0.05) !important',
                                color: '#ffffff',
                                boxShadow: 'inset 0 2px 8px rgba(0,0,0,0.5)',
                              }}
                              dangerouslySetInnerHTML={{ __html: renderMarkdownToHtml(rewriteMutation.data.rewritten_resume) }}
                            />
                          )}

                          {rewriteMutation.data.notes && rewriteMutation.data.notes.length > 0 && (
                            <Stack spacing={1} sx={{ mt: 1 }}>
                              <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'rgba(255,255,255,0.7)', display: 'flex', alignItems: 'center', gap: 1 }}>
                                <InfoIcon sx={{ color: '#818cf8', fontSize: 18 }} /> Editor Notes
                              </Typography>
                              {rewriteMutation.data.notes.map((note, index) => (
                                <Typography key={index} variant="body2" sx={{ color: 'rgba(255,255,255,0.45)', pl: 3.5, display: 'list-item' }}>
                                  {note}
                                </Typography>
                              ))}
                            </Stack>
                          )}
                        </Stack>
                      ) : (
                        <Box sx={{ textAlign: 'center', py: 8 }}>
                          <AutoFixHighIcon sx={{ fontSize: 48, color: 'rgba(255, 255, 255, 0.15)', mb: 2 }} />
                          <Typography variant="h6" sx={{ fontWeight: 900, color: '#ffffff' }}>
                            No Rewrite Draft Generated Yet
                          </Typography>
                          <Typography sx={{ color: 'rgba(255,255,255,0.4)', maxWidth: 450, mx: 'auto', mt: 1, fontSize: '0.85rem' }}>
                            Go back to the Input Workspace, ensure your resume text is loaded, and click the "AI Rewrite Assist" button to generate a matched draft.
                          </Typography>
                        </Box>
                      )}
                    </CardContent>
                  </Card>
                )}

                {workspaceTab === 'templates' && (
                  <ResumeTemplateBuilder
                    resumeText={rewriteMutation.data?.rewritten_resume || resumeText}
                    missingSkills={analysis?.missing_skills}
                    defaultTemplate={chosenTemplate}
                    analysis={analysis}
                    isAnalyzing={analysisMutation.isPending}
                    onRecalculate={runAnalysis}
                    onUpdateResumeText={(newText) => {
                      setResumeText(newText);
                      if (rewriteMutation.data) {
                        rewriteMutation.data.rewritten_resume = newText;
                      }
                    }}
                  />
                )}
              </Stack>
            ) : activeNav === 'history' ? (
              /* HISTORY VIEW */
              <Stack spacing={3}>
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box>
                    <Typography variant="h4" sx={{ fontWeight: 950, color: '#ffffff', letterSpacing: '-0.03em' }}>
                      Audit Log History
                    </Typography>
                    <Typography sx={{ color: 'rgba(255,255,255,0.45)', mt: 0.5, fontSize: '0.9rem' }}>
                      View scores and configuration settings from your previous calculations.
                    </Typography>
                  </Box>
                  {historyList.length > 0 && (
                    <Button
                      variant="outlined"
                      color="error"
                      onClick={clearHistory}
                      sx={{ fontWeight: 700, borderColor: 'rgba(248, 113, 113, 0.2)', backgroundColor: 'rgba(248, 113, 113, 0.02)' }}
                    >
                      Clear Log
                    </Button>
                  )}
                </Stack>

                {historyList.length > 0 ? (
                  <div className="history-grid">
                    {historyList.map((item, index) => (
                      <Card
                        key={index}
                        className="interactive-card glass-card"
                        style={{ cursor: 'pointer', borderRadius: 16 }}
                        onClick={() => loadHistoryItem(item)}
                      >
                        <CardContent sx={{ p: 3 }}>
                          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                            <Chip
                              label={`Score: ${item.score}%`}
                              sx={{
                                background: item.score >= 80 ? 'rgba(52, 211, 153, 0.1)' : item.score >= 60 ? 'rgba(251, 191, 36, 0.1)' : 'rgba(248, 113, 113, 0.1)',
                                color: item.score >= 80 ? '#34d399' : item.score >= 60 ? '#fbbf24' : '#f87171',
                                fontWeight: 800,
                                border: '1px solid rgba(255,255,255,0.03)'
                              }}
                            />
                            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.3)', fontWeight: 700 }}>
                              {item.timestamp}
                            </Typography>
                          </Stack>

                          <Stack spacing={1}>
                            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.4)', display: 'block' }}>
                              <strong style={{ color: '#ffffff' }}>Level:</strong> {item.candidateType === 'experienced' ? 'Experienced Pro' : 'Student / Entry'}
                            </Typography>
                            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.4)', display: 'block', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                              <strong style={{ color: '#ffffff' }}>Resume Snippet:</strong> {item.resumeSnippet}
                            </Typography>
                          </Stack>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <Box
                    className="glass-card"
                    style={{ borderRadius: 16, padding: 64, textAlign: 'center' }}
                  >
                    <HistoryIcon sx={{ fontSize: 48, color: 'rgba(255,255,255,0.15)', mb: 2 }} />
                    <Typography variant="h6" sx={{ fontWeight: 900, color: '#ffffff' }}>
                      No Match History Found
                    </Typography>
                    <Typography sx={{ color: 'rgba(255,255,255,0.4)', mt: 1, fontSize: '0.85rem' }}>
                      Previous calculation runs will automatically log here for you to restore inputs quickly.
                    </Typography>
                  </Box>
                )}
              </Stack>
            ) : activeNav === 'settings' ? (
              /* SETTINGS VIEW */
              <Stack spacing={4} sx={{ pb: 6 }}>
                {/* Settings Header */}
                <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, justifyContent: 'space-between', alignItems: { xs: 'flex-start', md: 'center' }, gap: 2 }}>
                  <Box>
                    <Typography variant="h4" sx={{ fontWeight: 950, color: '#ffffff', letterSpacing: '-0.03em' }}>
                      Master Profile Settings
                    </Typography>
                    <Typography sx={{ color: 'rgba(255,255,255,0.45)', mt: 0.5, fontSize: '0.9rem' }}>
                      Manage your master professional profile. This serves as the background context when performing automatic ATS matches.
                    </Typography>
                  </Box>
                  <Stack direction="row" spacing={2}>
                    <Button
                      variant="contained"
                      size="small"
                      onClick={handleSaveProfile}
                      sx={{
                        background: 'linear-gradient(135deg, #818cf8, #f472b6)',
                        boxShadow: '0 4px 15px rgba(129, 140, 248, 0.25)',
                        fontWeight: 800,
                        textTransform: 'none',
                        px: 3,
                        py: 1,
                        borderRadius: 2.5,
                      }}
                    >
                      Save Profile Settings
                    </Button>
                  </Stack>
                </Box>

                {showSavedNotice && (
                  <Alert
                    severity="success"
                    sx={{
                      backgroundColor: 'rgba(52, 211, 153, 0.08) !important',
                      border: '1px solid rgba(52, 211, 153, 0.2) !important',
                      color: '#34d399',
                      borderRadius: 3,
                    }}
                  >
                    Master profile settings saved successfully!
                  </Alert>
                )}

                {/* Contact Card */}
                <Card className="glass-card" style={{ borderRadius: 16 }}>
                  <CardContent sx={{ p: 4 }}>
                    <Typography variant="h6" sx={{ fontWeight: 900, color: '#ffffff', mb: 3 }}>
                      1. Contact & Identity
                    </Typography>
                    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 3.5 }}>
                      <TextField
                        label="Full Name"
                        size="small"
                        fullWidth
                        value={profileData.name}
                        onChange={(e) => {
                          const val = e.target.value;
                          setProfileData(prev => ({ ...prev, name: val, contact: { ...prev.contact, name: val } }));
                        }}
                        sx={textFieldStyle}
                        placeholder="John Doe"
                      />
                      <TextField
                        label="Email Address"
                        size="small"
                        fullWidth
                        value={profileData.contact.email}
                        onChange={(e) => setProfileData(prev => ({ ...prev, contact: { ...prev.contact, email: e.target.value } }))}
                        sx={textFieldStyle}
                        placeholder="john.doe@example.com"
                      />
                      <TextField
                        label="Phone Number"
                        size="small"
                        fullWidth
                        value={profileData.contact.phone}
                        onChange={(e) => setProfileData(prev => ({ ...prev, contact: { ...prev.contact, phone: e.target.value } }))}
                        sx={textFieldStyle}
                        placeholder="+1 (555) 019-2834"
                      />
                      <TextField
                        label="Location"
                        size="small"
                        fullWidth
                        value={profileData.contact.location}
                        onChange={(e) => setProfileData(prev => ({ ...prev, contact: { ...prev.contact, location: e.target.value } }))}
                        sx={textFieldStyle}
                        placeholder="San Francisco, CA"
                      />
                      <TextField
                        label="LinkedIn URL"
                        size="small"
                        fullWidth
                        value={profileData.contact.linkedin}
                        onChange={(e) => setProfileData(prev => ({ ...prev, contact: { ...prev.contact, linkedin: e.target.value } }))}
                        sx={textFieldStyle}
                        placeholder="https://linkedin.com/in/johndoe"
                      />
                      <TextField
                        label="GitHub URL"
                        size="small"
                        fullWidth
                        value={profileData.contact.github}
                        onChange={(e) => setProfileData(prev => ({ ...prev, contact: { ...prev.contact, github: e.target.value } }))}
                        sx={textFieldStyle}
                        placeholder="https://github.com/johndoe"
                      />
                      <TextField
                        label="Portfolio Website"
                        size="small"
                        fullWidth
                        value={profileData.contact.website}
                        onChange={(e) => setProfileData(prev => ({ ...prev, contact: { ...prev.contact, website: e.target.value } }))}
                        sx={textFieldStyle}
                        placeholder="https://johndoe.dev"
                      />
                    </Box>
                  </CardContent>
                </Card>

                {/* Summary & Skills Card */}
                <Card className="glass-card" style={{ borderRadius: 16 }}>
                  <CardContent sx={{ p: 4 }}>
                    <Typography variant="h6" sx={{ fontWeight: 900, color: '#ffffff', mb: 3 }}>
                      2. Professional Summary & Technical Skills
                    </Typography>
                    <Stack spacing={3.5}>
                      <TextField
                        label="Professional Summary"
                        multiline
                        rows={4}
                        fullWidth
                        value={profileData.summary}
                        onChange={(e) => setProfileData(prev => ({ ...prev, summary: e.target.value }))}
                        sx={textFieldStyle}
                        placeholder="Highly motivated software engineer with 5+ years of experience building scalable web applications..."
                      />
                      <TextField
                        label="Technical Skills (Comma separated)"
                        multiline
                        rows={2}
                        fullWidth
                        value={skillsInput}
                        onChange={(e) => {
                          setSkillsInput(e.target.value);
                          const list = e.target.value.split(',').map(s => s.trim()).filter(Boolean);
                          setProfileData(prev => ({ ...prev, skills: list }));
                        }}
                        sx={textFieldStyle}
                        placeholder="React, TypeScript, Node.js, Python, PostgreSQL, AWS, Docker"
                        helperText="Provide technical skills and core competencies separated by commas."
                      />
                    </Stack>
                  </CardContent>
                </Card>

                {/* Work Experience */}
                <Card className="glass-card" style={{ borderRadius: 16 }}>
                  <CardContent sx={{ p: 4 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                      <Typography variant="h6" sx={{ fontWeight: 900, color: '#ffffff' }}>
                        3. Work Experience
                      </Typography>
                      <Button
                        size="small"
                        onClick={addExperience}
                        sx={{
                          color: '#a5b4fc',
                          fontWeight: 800,
                          textTransform: 'none',
                          border: '1px solid rgba(129, 140, 248, 0.2)',
                          backgroundColor: 'rgba(129, 140, 248, 0.05)',
                          borderRadius: 2,
                          px: 2,
                          '&:hover': {
                            backgroundColor: 'rgba(129, 140, 248, 0.15)',
                            borderColor: 'rgba(129, 140, 248, 0.4)'
                          }
                        }}
                      >
                        + Add Experience
                      </Button>
                    </Box>

                    {profileData.experience.length === 0 ? (
                      <Box sx={{ textAlign: 'center', py: 4, background: 'rgba(255,255,255,0.01)', border: '1px dashed rgba(255,255,255,0.05)', borderRadius: 3 }}>
                        <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.35)' }}>
                          No work experiences added yet. Click "+ Add Experience" to build your timeline.
                        </Typography>
                      </Box>
                    ) : (
                      <Stack spacing={3}>
                        {profileData.experience.map((exp, index) => (
                          <Box
                            key={index}
                            sx={{
                              p: 3,
                              background: 'rgba(8, 8, 12, 0.3)',
                              border: '1px solid rgba(255, 255, 255, 0.04)',
                              borderRadius: 3,
                              position: 'relative'
                            }}
                          >
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2.5 }}>
                              <Typography variant="subtitle2" sx={{ color: '#818cf8', fontWeight: 800 }}>
                                Experience Entry #{index + 1}
                              </Typography>
                              <Button
                                size="small"
                                color="error"
                                onClick={() => deleteExperience(index)}
                                sx={{ textTransform: 'none', fontWeight: 800, p: 0, minWidth: 0 }}
                              >
                                Delete Entry
                              </Button>
                            </Box>
                            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 3, mb: 3 }}>
                              <TextField
                                label="Position Title"
                                size="small"
                                fullWidth
                                value={exp.position}
                                onChange={(e) => updateExperience(index, 'position', e.target.value)}
                                sx={textFieldStyle}
                                placeholder="Senior Software Engineer"
                              />
                              <TextField
                                label="Company Name"
                                size="small"
                                fullWidth
                                value={exp.company}
                                onChange={(e) => updateExperience(index, 'company', e.target.value)}
                                sx={textFieldStyle}
                                placeholder="Google"
                              />
                              <TextField
                                label="Location"
                                size="small"
                                fullWidth
                                value={exp.location}
                                onChange={(e) => updateExperience(index, 'location', e.target.value)}
                                sx={textFieldStyle}
                                placeholder="Mountain View, CA"
                              />
                              <TextField
                                label="Duration"
                                size="small"
                                fullWidth
                                value={exp.duration}
                                onChange={(e) => updateExperience(index, 'duration', e.target.value)}
                                sx={textFieldStyle}
                                placeholder="Jan 2021 - Present"
                              />
                            </Box>
                            <TextField
                              label="Description / Achievements (One highlight per line)"
                              multiline
                              rows={4}
                              fullWidth
                              value={exp.highlights.join('\n')}
                              onChange={(e) => updateExperience(index, 'highlights', e.target.value.split('\n'))}
                              sx={textFieldStyle}
                              placeholder="Led a team of 4 engineers to rebuild the analytics dashboard using React and GraphQL.&#10;Optimized queries to reduce query latency by 45%.&#10;Collaborated with product designers to improve user retention by 12%."
                              helperText="Press Enter to add multiple accomplishments. Each line represents a separate bullet point in your resume layout."
                            />
                          </Box>
                        ))}
                      </Stack>
                    )}
                  </CardContent>
                </Card>

                {/* Education Card */}
                <Card className="glass-card" style={{ borderRadius: 16 }}>
                  <CardContent sx={{ p: 4 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                      <Typography variant="h6" sx={{ fontWeight: 900, color: '#ffffff' }}>
                        4. Education History
                      </Typography>
                      <Button
                        size="small"
                        onClick={addEducation}
                        sx={{
                          color: '#a5b4fc',
                          fontWeight: 800,
                          textTransform: 'none',
                          border: '1px solid rgba(129, 140, 248, 0.2)',
                          backgroundColor: 'rgba(129, 140, 248, 0.05)',
                          borderRadius: 2,
                          px: 2,
                          '&:hover': {
                            backgroundColor: 'rgba(129, 140, 248, 0.15)',
                            borderColor: 'rgba(129, 140, 248, 0.4)'
                          }
                        }}
                      >
                        + Add Education
                      </Button>
                    </Box>

                    {profileData.education.length === 0 ? (
                      <Box sx={{ textAlign: 'center', py: 4, background: 'rgba(255,255,255,0.01)', border: '1px dashed rgba(255,255,255,0.05)', borderRadius: 3 }}>
                        <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.35)' }}>
                          No education history entries added yet. Click "+ Add Education" to add them.
                        </Typography>
                      </Box>
                    ) : (
                      <Stack spacing={3}>
                        {profileData.education.map((edu, index) => (
                          <Box
                            key={index}
                            sx={{
                              p: 3,
                              background: 'rgba(8, 8, 12, 0.3)',
                              border: '1px solid rgba(255, 255, 255, 0.04)',
                              borderRadius: 3,
                              position: 'relative'
                            }}
                          >
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2.5 }}>
                              <Typography variant="subtitle2" sx={{ color: '#818cf8', fontWeight: 800 }}>
                                Education Entry #{index + 1}
                              </Typography>
                              <Button
                                size="small"
                                color="error"
                                onClick={() => deleteEducation(index)}
                                sx={{ textTransform: 'none', fontWeight: 800, p: 0, minWidth: 0 }}
                              >
                                Delete Entry
                              </Button>
                            </Box>
                            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 3 }}>
                              <TextField
                                label="Degree / Course"
                                size="small"
                                fullWidth
                                value={edu.degree}
                                onChange={(e) => {
                                  const list = [...profileData.education];
                                  list[index] = { ...list[index], degree: e.target.value };
                                  setProfileData(prev => ({ ...prev, education: list }));
                                }}
                                sx={textFieldStyle}
                                placeholder="B.S. in Computer Science"
                              />
                              <TextField
                                label="Institution Name"
                                size="small"
                                fullWidth
                                value={edu.institution}
                                onChange={(e) => {
                                  const list = [...profileData.education];
                                  list[index] = { ...list[index], institution: e.target.value };
                                  setProfileData(prev => ({ ...prev, education: list }));
                                }}
                                sx={textFieldStyle}
                                placeholder="Stanford University"
                              />
                              <TextField
                                label="Location"
                                size="small"
                                fullWidth
                                value={edu.location}
                                onChange={(e) => {
                                  const list = [...profileData.education];
                                  list[index] = { ...list[index], location: e.target.value };
                                  setProfileData(prev => ({ ...prev, education: list }));
                                }}
                                sx={textFieldStyle}
                                placeholder="Stanford, CA"
                              />
                              <TextField
                                label="Duration"
                                size="small"
                                fullWidth
                                value={edu.duration}
                                onChange={(e) => {
                                  const list = [...profileData.education];
                                  list[index] = { ...list[index], duration: e.target.value };
                                  setProfileData(prev => ({ ...prev, education: list }));
                                }}
                                sx={textFieldStyle}
                                placeholder="2016 - 2020"
                              />
                              <TextField
                                label="GPA"
                                size="small"
                                fullWidth
                                value={edu.gpa || ''}
                                onChange={(e) => {
                                  const list = [...profileData.education];
                                  list[index] = { ...list[index], gpa: e.target.value };
                                  setProfileData(prev => ({ ...prev, education: list }));
                                }}
                                sx={textFieldStyle}
                                placeholder="3.8 / 4.0"
                              />
                            </Box>
                          </Box>
                        ))}
                      </Stack>
                    )}
                  </CardContent>
                </Card>

                {/* Projects Card */}
                <Card className="glass-card" style={{ borderRadius: 16 }}>
                  <CardContent sx={{ p: 4 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                      <Typography variant="h6" sx={{ fontWeight: 900, color: '#ffffff' }}>
                        5. Key Projects
                      </Typography>
                      <Button
                        size="small"
                        onClick={addProject}
                        sx={{
                          color: '#a5b4fc',
                          fontWeight: 800,
                          textTransform: 'none',
                          border: '1px solid rgba(129, 140, 248, 0.2)',
                          backgroundColor: 'rgba(129, 140, 248, 0.05)',
                          borderRadius: 2,
                          px: 2,
                          '&:hover': {
                            backgroundColor: 'rgba(129, 140, 248, 0.15)',
                            borderColor: 'rgba(129, 140, 248, 0.4)'
                          }
                        }}
                      >
                        + Add Project
                      </Button>
                    </Box>

                    {profileData.projects.length === 0 ? (
                      <Box sx={{ textAlign: 'center', py: 4, background: 'rgba(255,255,255,0.01)', border: '1px dashed rgba(255,255,255,0.05)', borderRadius: 3 }}>
                        <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.35)' }}>
                          No projects added yet. Click "+ Add Project" to highlight your best builds.
                        </Typography>
                      </Box>
                    ) : (
                      <Stack spacing={3}>
                        {profileData.projects.map((proj, index) => (
                          <Box
                            key={index}
                            sx={{
                              p: 3,
                              background: 'rgba(8, 8, 12, 0.3)',
                              border: '1px solid rgba(255, 255, 255, 0.04)',
                              borderRadius: 3,
                              position: 'relative'
                            }}
                          >
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2.5 }}>
                              <Typography variant="subtitle2" sx={{ color: '#818cf8', fontWeight: 800 }}>
                                Project Entry #{index + 1}
                              </Typography>
                              <Button
                                size="small"
                                color="error"
                                onClick={() => deleteProject(index)}
                                sx={{ textTransform: 'none', fontWeight: 800, p: 0, minWidth: 0 }}
                              >
                                Delete Entry
                              </Button>
                            </Box>
                            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 3, mb: 3 }}>
                              <TextField
                                label="Project Name"
                                size="small"
                                fullWidth
                                value={proj.name}
                                onChange={(e) => {
                                  const list = [...profileData.projects];
                                  list[index] = { ...list[index], name: e.target.value };
                                  setProfileData(prev => ({ ...prev, projects: list }));
                                }}
                                sx={textFieldStyle}
                                placeholder="E-Commerce API"
                              />
                              <TextField
                                label="Technologies Used"
                                size="small"
                                fullWidth
                                value={proj.tech || ''}
                                onChange={(e) => {
                                  const list = [...profileData.projects];
                                  list[index] = { ...list[index], tech: e.target.value };
                                  setProfileData(prev => ({ ...prev, projects: list }));
                                }}
                                sx={textFieldStyle}
                                placeholder="Node.js, Express, MongoDB"
                              />
                              <TextField
                                label="Project Link / URL"
                                size="small"
                                fullWidth
                                value={proj.link || ''}
                                onChange={(e) => {
                                  const list = [...profileData.projects];
                                  list[index] = { ...list[index], link: e.target.value };
                                  setProfileData(prev => ({ ...prev, projects: list }));
                                }}
                                sx={textFieldStyle}
                                placeholder="https://github.com/johndoe/ecommerce-api"
                              />
                            </Box>
                            <TextField
                              label="Project Description"
                              multiline
                              rows={3}
                              fullWidth
                              value={proj.description}
                              onChange={(e) => {
                                const list = [...profileData.projects];
                                list[index] = { ...list[index], description: e.target.value };
                                setProfileData(prev => ({ ...prev, projects: list }));
                              }}
                              sx={textFieldStyle}
                              placeholder="Architected a RESTful API supporting 10k monthly active users. Integrated Stripe payment gateways and implemented automatic inventory caching."
                            />
                          </Box>
                        ))}
                      </Stack>
                    )}
                  </CardContent>
                </Card>

                {/* Certifications Card */}
                <Card className="glass-card" style={{ borderRadius: 16 }}>
                  <CardContent sx={{ p: 4 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                      <Typography variant="h6" sx={{ fontWeight: 950, color: '#ffffff' }}>
                        6. Certifications & Credentials
                      </Typography>
                      <Button
                        size="small"
                        onClick={addCertification}
                        sx={{
                          color: '#a5b4fc',
                          fontWeight: 800,
                          textTransform: 'none',
                          border: '1px solid rgba(129, 140, 248, 0.2)',
                          backgroundColor: 'rgba(129, 140, 248, 0.05)',
                          borderRadius: 2,
                          px: 2,
                          '&:hover': {
                            backgroundColor: 'rgba(129, 140, 248, 0.15)',
                            borderColor: 'rgba(129, 140, 248, 0.4)'
                          }
                        }}
                      >
                        + Add Certification
                      </Button>
                    </Box>

                    {!profileData.certifications || profileData.certifications.length === 0 ? (
                      <Box sx={{ textAlign: 'center', py: 4, background: 'rgba(255,255,255,0.01)', border: '1px dashed rgba(255,255,255,0.05)', borderRadius: 3 }}>
                        <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.35)' }}>
                          No certifications added yet. Click "+ Add Certification" to highlight your credentials.
                        </Typography>
                      </Box>
                    ) : (
                      <Stack spacing={3}>
                        {profileData.certifications.map((cert, index) => (
                          <Box
                            key={index}
                            sx={{
                              p: 3,
                              background: 'rgba(8, 8, 12, 0.3)',
                              border: '1px solid rgba(255, 255, 255, 0.04)',
                              borderRadius: 3,
                              position: 'relative'
                            }}
                          >
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2.5 }}>
                              <Typography variant="subtitle2" sx={{ color: '#818cf8', fontWeight: 800 }}>
                                Certification Entry #{index + 1}
                              </Typography>
                              <Button
                                size="small"
                                color="error"
                                onClick={() => deleteCertification(index)}
                                sx={{ textTransform: 'none', fontWeight: 800, p: 0, minWidth: 0 }}
                              >
                                Delete Entry
                              </Button>
                            </Box>
                            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 3 }}>
                              <TextField
                                label="Certification Name"
                                size="small"
                                fullWidth
                                value={cert.name}
                                onChange={(e) => updateCertification(index, 'name', e.target.value)}
                                sx={textFieldStyle}
                                placeholder="AWS Solutions Architect"
                              />
                              <TextField
                                label="Issuing Organization"
                                size="small"
                                fullWidth
                                value={cert.issuer}
                                onChange={(e) => updateCertification(index, 'issuer', e.target.value)}
                                sx={textFieldStyle}
                                placeholder="Amazon Web Services"
                              />
                              <TextField
                                label="Date / Year"
                                size="small"
                                fullWidth
                                value={cert.date}
                                onChange={(e) => updateCertification(index, 'date', e.target.value)}
                                sx={textFieldStyle}
                                placeholder="2023"
                              />
                              <TextField
                                label="Verification Link / ID"
                                size="small"
                                fullWidth
                                value={cert.link || ''}
                                onChange={(e) => updateCertification(index, 'link', e.target.value)}
                                sx={textFieldStyle}
                                placeholder="https://..."
                              />
                            </Box>
                          </Box>
                        ))}
                      </Stack>
                    )}
                  </CardContent>
                </Card>
              </Stack>
            ) : (
              /* PARSER VISUALIZER VIEW */
              <ATSParserSandbox resumeText={resumeText} analysis={analysis} />
            )}
          </Box>

          {/* RIGHT PANEL: Analytics Output */}
          {workspaceTab !== 'templates' && activeNav !== 'settings' && activeNav !== 'parser_visualizer' && (
            <Box className="analytics-panel">
              {analysisMutation.isPending ? (
                /* LOADING SHIMMER */
                <Stack spacing={3.5}>
                  <Box className="glass-card rounded-2xl p-6 skeleton-shimmer" sx={{ height: 180 }} />
                  <Box className="glass-card rounded-2xl p-6 skeleton-shimmer" sx={{ height: 350 }} />
                  <Box className="glass-card rounded-2xl p-6 skeleton-shimmer" sx={{ height: 200 }} />
                </Stack>
              ) : analysis ? (
                /* RESULTS LOADED STATE */
                <Stack spacing={3.5}>

                  {/* Score Gauges Row */}
                  <div className="score-gauge-row">
                    <ScoreGauge
                      label="ATS Score"
                      value={analysis.ats_score.total_score}
                    />
                    <ScoreGauge
                      label="Interview Prob."
                      value={analysis.ats_score.interview_probability}
                    />
                  </div>

                  {/* Score component breakdown */}
                  <BreakdownCard components={analysis.ats_score.components} />

                  {/* Format Warnings / Penalties */}
                  {analysis.ats_score.penalties.length > 0 && (
                    <Alert
                      severity="warning"
                      icon={<AlertIcon sx={{ color: '#fbbf24' }} />}
                      className="glass-card rounded-2xl"
                      sx={{
                        backgroundColor: 'rgba(251, 191, 36, 0.03) !important',
                        border: '1px solid rgba(251, 191, 36, 0.15) !important',
                        color: '#fbbf24',
                        p: 2.5
                      }}
                    >
                      <Typography variant="body2" sx={{ fontWeight: 800, mb: 0.5, color: '#fbbf24' }}>
                        Formatting Compliance Warnings:
                      </Typography>
                      <Box sx={{ pl: 2, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                        {analysis.ats_score.penalties.map((penalty, i) => (
                          <Typography key={i} variant="caption" sx={{ display: 'list-item', color: 'rgba(255,255,255,0.7)' }}>
                            {penalty}
                          </Typography>
                        ))}
                      </Box>
                    </Alert>
                  )}

                  {/* Comparative Keywords Matrix */}
                  <Box className="glass-card rounded-2xl p-5">
                    <Typography variant="subtitle1" sx={{ fontWeight: 900, color: '#ffffff', mb: 2.5, letterSpacing: '-0.01em' }}>
                      Keyword Target Coverage
                    </Typography>
                    <Box className="keyword-matrix-container">
                      <Box className="keyword-list-box">
                        <SkillChips title="Matched Keywords" skills={analysis.matched_skills} color="success" />
                      </Box>
                      <Box className="keyword-list-box">
                        <SkillChips title="Missing Keywords" skills={analysis.missing_skills} color="warning" />
                      </Box>
                    </Box>
                  </Box>

                  {/* Actionable suggestions checklist */}
                  <Card className="glass-card" style={{ borderRadius: 16 }}>
                    <CardContent sx={{ p: 3.5 }}>
                      <Stack spacing={3}>
                        <ResultList title="Optimization Checklist" items={analysis.optimization_suggestions} tone="purple" />
                        <ResultList title="Candidate Insights" items={analysis.candidate_insights} tone="cyan" />
                      </Stack>
                    </CardContent>
                  </Card>

                  {/* AI Certification Recommender Card */}
                  <Card className="glass-card" style={{ borderRadius: 16 }}>
                    <CardContent sx={{ p: 3.5 }}>
                      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2.5 }}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 900, color: '#ffffff', display: 'flex', alignItems: 'center', gap: 1.25 }}>
                          <WorkspacePremiumIcon sx={{ color: '#818cf8', fontSize: 20 }} /> Recommended Certifications
                        </Typography>
                        <Button
                          size="small"
                          disabled={certificationsMutation.isPending}
                          onClick={() => {
                            certificationsMutation.mutate({
                              resume_text: resumeText,
                              job_description: jobDescription
                            });
                          }}
                          sx={{
                            color: '#a5b4fc',
                            fontSize: '0.75rem',
                            fontWeight: 800,
                            textTransform: 'none',
                            border: '1px solid rgba(129, 140, 248, 0.2)',
                            backgroundColor: 'rgba(129, 140, 248, 0.05)',
                            px: 1.5,
                            borderRadius: 2,
                            '&:hover': {
                              backgroundColor: 'rgba(129, 140, 248, 0.15)',
                              borderColor: 'rgba(129, 140, 248, 0.4)'
                            }
                          }}
                        >
                          {certificationsMutation.isPending ? 'Scanning...' : certificationsMutation.data ? 'Re-scan' : 'Scan JD'}
                        </Button>
                      </Stack>

                      {certificationsMutation.isPending && (
                        <Box sx={{ py: 3, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.5 }}>
                          <CircularProgress size={24} sx={{ color: '#818cf8' }} />
                          <Typography variant="caption" sx={{ color: 'rgba(255, 255, 255, 0.4)', fontWeight: 700 }}>
                            Analyzing credentials gaps...
                          </Typography>
                        </Box>
                      )}

                      {!certificationsMutation.isPending && !certificationsMutation.data && (
                        <Typography variant="caption" sx={{ color: 'rgba(255, 255, 255, 0.4)', display: 'block', py: 1 }}>
                          Click "Scan JD" to identify high-value industry certifications that match the role description.
                        </Typography>
                      )}

                      {!certificationsMutation.isPending && certificationsMutation.data && (
                        <Stack spacing={2}>
                          {certificationsMutation.data.suggestions.length === 0 ? (
                            <Typography variant="caption" sx={{ color: '#34d399', fontWeight: 700 }}>
                              ✓ No additional certifications recommended for this resume match.
                            </Typography>
                          ) : (
                            certificationsMutation.data.suggestions.map((cert, index) => (
                              <Box
                                key={index}
                                className="interactive-card"
                                sx={{
                                  p: 2,
                                  border: '1px solid rgba(255, 255, 255, 0.04)',
                                  borderRadius: 2.5,
                                  background: 'rgba(255, 255, 255, 0.01)',
                                }}
                              >
                                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 1.5, mb: 1 }}>
                                  <Box>
                                    <Typography sx={{ fontWeight: 900, color: '#ffffff', fontSize: '0.8rem' }}>
                                      {cert.name}
                                    </Typography>
                                    <Typography sx={{ color: 'rgba(255, 255, 255, 0.4)', fontSize: '0.75rem', mt: 0.25 }}>
                                      {cert.issuer}
                                    </Typography>
                                  </Box>
                                  <Chip
                                    label={cert.difficulty}
                                    size="small"
                                    sx={{
                                      backgroundColor: cert.difficulty.toLowerCase() === 'beginner' 
                                        ? 'rgba(52, 211, 153, 0.08)' 
                                        : cert.difficulty.toLowerCase() === 'intermediate' 
                                          ? 'rgba(251, 191, 36, 0.08)' 
                                          : 'rgba(248, 113, 113, 0.08)',
                                      color: cert.difficulty.toLowerCase() === 'beginner' 
                                        ? '#34d399' 
                                        : cert.difficulty.toLowerCase() === 'intermediate' 
                                          ? '#fbbf24' 
                                          : '#f87171',
                                      fontWeight: 800,
                                      fontSize: '0.6rem',
                                      height: 18
                                    }}
                                  />
                                </Stack>
                                <Typography variant="caption" sx={{ color: 'rgba(255, 255, 255, 0.55)', display: 'block', mb: 1.5, lineHeight: 1.4 }}>
                                  {cert.reason}
                                </Typography>
                                <Button
                                  variant="outlined"
                                  size="small"
                                  onClick={() => {
                                    setProfileData(prev => ({
                                      ...prev,
                                      certifications: [
                                        ...(prev.certifications || []),
                                        { name: cert.name, issuer: cert.issuer, date: new Date().getFullYear().toString(), link: '' }
                                      ]
                                    }));
                                    alert(`Added "${cert.name}" placeholder to your Master Profile. Make sure to click "Save Profile Settings".`);
                                  }}
                                  sx={{
                                    fontSize: '0.65rem',
                                    py: 0.25,
                                    height: 24,
                                    textTransform: 'none',
                                    borderColor: 'rgba(129, 140, 248, 0.3)',
                                    color: '#a5b4fc',
                                    background: 'rgba(129, 140, 248, 0.02)',
                                    fontWeight: 700
                                  }}
                                >
                                  + Add to Profile
                                </Button>
                              </Box>
                            ))
                          )}
                        </Stack>
                      )}
                    </CardContent>
                  </Card>

                  {/* Placements Recommended Job Titles */}
                  {jobsMutation.data && (
                    <Card className="glass-card" style={{ borderRadius: 16 }}>
                      <CardContent sx={{ p: 3.5 }}>
                        <Typography variant="subtitle1" sx={{ mb: 2.5, fontWeight: 900, color: '#ffffff', display: 'flex', alignItems: 'center', gap: 1.25 }}>
                          <WorkIcon sx={{ color: '#f472b6', fontSize: 20 }} /> Suggested Placement Matches
                        </Typography>
                        <Stack spacing={2.5}>
                          {jobsMutation.data.recommendations.map((job, index) => (
                            <Box
                              key={`${job.company}-${job.title}`}
                              className="interactive-card job-card"
                            >
                              <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 2, alignItems: 'flex-start' }}>
                                <Box>
                                  <Typography sx={{ fontWeight: 900, color: '#ffffff', fontSize: '0.9rem' }}>{job.title}</Typography>
                                  <Typography sx={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.8rem', mt: 0.25 }}>
                                    {job.company} — {job.location}
                                  </Typography>
                                </Box>
                                <Chip
                                  label={`${job.match_score.toFixed(0)}% Match`}
                                  size="small"
                                  sx={{
                                    backgroundColor: 'rgba(52, 211, 153, 0.08)',
                                    color: '#34d399',
                                    fontWeight: 700,
                                    fontSize: '0.7rem'
                                  }}
                                />
                              </Stack>

                              <Stack spacing={1} sx={{ mt: 2.5 }}>
                                <LinearProgress
                                  variant="determinate"
                                  value={job.match_score}
                                  sx={{
                                    height: 5,
                                    borderRadius: 999,
                                    backgroundColor: 'rgba(255,255,255,0.04)',
                                    '& .MuiLinearProgress-bar': {
                                      borderRadius: 999,
                                      background: 'linear-gradient(90deg, #34d399, #818cf8)',
                                    },
                                  }}
                                />

                                {job.missing_skills.length > 0 && (
                                  <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.4)', display: 'block', mt: 0.5 }}>
                                    <strong style={{ color: '#fbbf24' }}>Gaps:</strong> {job.missing_skills.join(', ')}
                                  </Typography>
                                )}
                              </Stack>
                            </Box>
                          ))}
                        </Stack>
                      </CardContent>
                    </Card>
                  )}

                </Stack>
              ) : (
                /* EMPTY STATE */
                <Box className="empty-state-container">
                  <Box className="empty-state-graphic">
                    <RocketLaunchIcon sx={{ fontSize: 32 }} />
                  </Box>
                  <Typography variant="h5" sx={{ fontWeight: 900, color: '#ffffff', letterSpacing: '-0.02em', mb: 1 }}>
                    Awaiting Match Audit
                  </Typography>
                  <Typography sx={{ color: 'rgba(255,255,255,0.45)', maxWidth: 360, mx: 'auto', fontSize: '0.875rem', mb: 4, lineHeight: '1.6' }}>
                    Load your resume draft and the target vacancy description, then hit "Calculate ATS Match" to render analysis report.
                  </Typography>

                  {/* Visual outline rules instructions */}
                  <Stack spacing={2} sx={{ width: '100%', maxWidth: 380, textAlign: 'left' }}>
                    <Box sx={{ display: 'flex', gap: 2, p: 2, background: 'rgba(255,255,255,0.01)', border: '1px solid rgba(255,255,255,0.03)', borderRadius: 3 }}>
                      <WorkspacePremiumIcon sx={{ color: '#818cf8', shrink: 0, mt: 0.25 }} />
                      <Box>
                        <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#ffffff' }}>Explainable Scoring Weight</Typography>
                        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.4)', display: 'block', mt: 0.25 }}>
                          deterministic weights verify keyword density, structure, experience levels, and impact signals.
                        </Typography>
                      </Box>
                    </Box>

                    <Box sx={{ display: 'flex', gap: 2, p: 2, background: 'rgba(255,255,255,0.01)', border: '1px solid rgba(255,255,255,0.03)', borderRadius: 3 }}>
                      <AutoFixHighIcon sx={{ color: '#f472b6', shrink: 0, mt: 0.25 }} />
                      <Box>
                        <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#ffffff' }}>AI Optimization Rewrite</Typography>
                        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.4)', display: 'block', mt: 0.25 }}>
                          Tailors resume versions to bridge key missing skills while preserving historical fact metrics.
                        </Typography>
                      </Box>
                    </Box>
                  </Stack>
                </Box>
              )}
            </Box>
          )}

        </Box>
      </div>

      {/* Company Template Chooser Dialog Modal */}
      <Dialog
        open={isTemplateModalOpen}
        onClose={() => {
          setIsTemplateModalOpen(false);
          setGenerationJd(null);
        }}
        className="glass-dialog"
      >
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 1 }}>
          <Typography variant="h6" sx={{ fontWeight: 950, color: '#ffffff', letterSpacing: '-0.02em' }}>
            {generationJd ? "Generate 100% ATS Resume" : "Choose Target Company Style"}
          </Typography>
          <IconButton onClick={() => {
            setIsTemplateModalOpen(false);
            setGenerationJd(null);
          }} size="small" sx={{ color: 'rgba(255,255,255,0.45)' }}>
            <span style={{ fontSize: 20 }}>&times;</span>
          </IconButton>
        </DialogTitle>

        <DialogContent>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.45)', display: 'block', mb: 3.5 }}>
            {generationJd 
              ? "Select a template style. We will restructure your master profile settings to target this job description in a 100% ATS-compliant layout." 
              : "Select a FAANG resume template. We will compile your AI optimized resume text using this style."}
          </Typography>

          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
            {TEMPLATE_PRESETS.map((tpl) => (
              <Box
                key={tpl.id}
                onClick={() => {
                  setChosenTemplate(tpl.id);
                  setIsTemplateModalOpen(false);
                  if (generationJd) {
                    handleAutoTailoring(tpl.id, generationJd);
                  } else {
                    setWorkspaceTab('templates');
                  }
                }}
                sx={{
                  background: 'rgba(255, 255, 255, 0.02)',
                  border: '1px solid rgba(255, 255, 255, 0.04)',
                  borderRadius: 4,
                  p: 2.5,
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    transform: 'translateY(-2px)',
                    borderColor: tpl.color,
                    background: 'rgba(255, 255, 255, 0.04)',
                    boxShadow: `0 8px 20px rgba(255, 255, 255, 0.02)`,
                  }
                }}
              >
                <Typography sx={{ fontWeight: 800, fontSize: '0.85rem', color: '#ffffff' }}>
                  {tpl.name}
                </Typography>
                <Typography sx={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', mt: 0.5, lineHeight: 1.4 }}>
                  {tpl.desc}
                </Typography>
              </Box>
            ))}
          </Box>
        </DialogContent>
      </Dialog>

      {/* ResumeIQ AI Chatbot Advisor */}
      <ResumeChatbot resumeText={resumeText} jobDescription={jobDescription} />

      {/* Loading Overlay */}
      {isGeneratingFromProfile && (
        <Box
          sx={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(5, 5, 8, 0.85)',
            backdropFilter: 'blur(15px)',
            zIndex: 9999,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#ffffff',
            textAlign: 'center',
            p: 4,
          }}
        >
          <Box
            sx={{
              width: 80,
              height: 80,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #818cf8, #f472b6)',
              boxShadow: '0 0 30px rgba(129, 140, 248, 0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              mb: 4,
              animation: 'pulse 1.5s infinite',
            }}
          >
            <AutoFixHighIcon sx={{ color: '#ffffff', fontSize: 36 }} />
          </Box>
          <Typography variant="h5" sx={{ fontWeight: 950, letterSpacing: '-0.02em', mb: 1.5 }}>
            Tailoring 100% ATS Resume
          </Typography>
          <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.6)', maxWidth: 450, mb: 4, lineHeight: 1.6 }}>
            Analyzing job description keywords and restructuring your master profile experience bullets using the STAR method for maximum parser score match...
          </Typography>
          <Box sx={{ width: 280 }}>
            <LinearProgress
              sx={{
                height: 6,
                borderRadius: 999,
                backgroundColor: 'rgba(255, 255, 255, 0.05)',
                '& .MuiLinearProgress-bar': {
                  borderRadius: 999,
                  background: 'linear-gradient(90deg, #818cf8, #f472b6)',
                },
              }}
            />
          </Box>
        </Box>
      )}
    </Box>
  );
}

function Hero() {
  // Empty helper to maintain compilation interface if referenced, 
  // but we are hiding it to keep dashboard split layout extremely compact and clean.
  return null;
}

function MetricTile({
  icon,
  label,
  value,
  tone,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  tone: 'purple' | 'cyan' | 'pink' | 'amber';
}) {
  return null;
}

function MiniSignal({ label, value, color }: { label: string; value: string; color: string }) {
  return null;
}

function ResultList({ title, items, tone }: { title: string; items: string[]; tone: 'purple' | 'cyan' }) {
  const color = tone === 'purple' ? '#818cf8' : '#67e8f9';

  return (
    <Stack spacing={1.5}>
      <Typography variant="subtitle2" sx={{ fontWeight: 900, color: '#ffffff', letterSpacing: '-0.01em' }}>
        {title}
      </Typography>
      {items.map((item) => (
        <div key={item} className="result-item">
          <div
            className="result-dot"
            style={{ background: color, boxShadow: `0 0 8px ${color}` }}
          />
          <Typography sx={{ color: 'rgba(255,255,255,0.55)', fontSize: '0.8rem', lineHeight: '1.5' }}>{item}</Typography>
        </div>
      ))}
    </Stack>
  );
}

interface ATSParserSandboxProps {
  resumeText: string;
  analysis: any;
}

export function ATSParserSandbox({ resumeText, analysis }: ATSParserSandboxProps) {
  const [engine, setEngine] = useState<'greenhouse' | 'workday' | 'taleo' | 'lever'>('greenhouse');
  const [terminalLogs, setTerminalLogs] = useState<string[]>([]);
  const [isSimulating, setIsSimulating] = useState(false);
  const [activeTab, setActiveTab] = useState<'raw' | 'json' | 'warnings'>('raw');

  const resumeTextRef = useRef(resumeText);
  const analysisRef = useRef(analysis);

  useEffect(() => {
    resumeTextRef.current = resumeText;
  }, [resumeText]);

  useEffect(() => {
    analysisRef.current = analysis;
  }, [analysis]);

  const startSimulation = useCallback(() => {
    setIsSimulating(true);
    setTerminalLogs([]);
    const logs = [
      `[sys] Booting Parsing Core sandbox...`,
      `[sys] Mode: ${engine.toUpperCase()} layout reader`,
      `[info] Reading document stream (${(resumeTextRef.current || '').length} characters)...`,
      `[info] Executing visual structural grid boundaries mapper...`,
      `[info] Parsing contact blocks: phone, location, links`,
      `[info] Classifying sections...`,
      `[success] ${engine.toUpperCase()} candidate model compiled successfully.`,
      `[audit] Auditing ATS formatting compliance rules...`,
      `[audit] Scan complete: ${analysisRef.current?.ats_score?.penalties?.length || 0} alerts active.`
    ];

    let current = 0;
    const interval = setInterval(() => {
      if (current < logs.length) {
        setTerminalLogs(prev => [...prev, logs[current]]);
        current++;
      } else {
        clearInterval(interval);
        setIsSimulating(false);
      }
    }, 250);

    return () => clearInterval(interval);
  }, [engine]);

  useEffect(() => {
    const cleanUp = startSimulation();
    return cleanUp;
  }, [startSimulation]);

  // Format profile data for structured JSON display
  const parsedProfile = useMemo(() => {
    return parseResumeText(resumeText);
  }, [resumeText]);

  return (
    <Stack spacing={4} sx={{ pb: 6 }}>
      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, justifyContent: 'space-between', alignItems: { xs: 'flex-start', md: 'center' }, gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 950, color: '#ffffff', letterSpacing: '-0.03em' }}>
            ATS Parser Sandbox
          </Typography>
          <Typography sx={{ color: 'rgba(255,255,255,0.45)', mt: 0.5, fontSize: '0.9rem' }}>
            Audit exactly how Applicant Tracking Systems extract and parse your resume data.
          </Typography>
        </Box>
        <FormControl sx={{ minWidth: 240 }} size="small">
          <InputLabel id="ats-engine-label" sx={{ color: 'rgba(255,255,255,0.5)' }}>Parser Engine</InputLabel>
          <Select
            labelId="ats-engine-label"
            value={engine}
            label="Parser Engine"
            onChange={(e) => setEngine(e.target.value as any)}
            sx={{
              background: 'rgba(10, 11, 16, 0.4)',
              border: '1px solid rgba(255, 255, 255, 0.05)',
              borderRadius: 2.5,
              color: '#ffffff',
              '& .MuiSvgIcon-root': { color: 'rgba(255,255,255,0.5)' }
            }}
          >
            <MenuItem value="greenhouse">Greenhouse Parsing Engine</MenuItem>
            <MenuItem value="workday">Workday Cloud Parser</MenuItem>
            <MenuItem value="taleo">Taleo Core extractor</MenuItem>
            <MenuItem value="lever">Lever Entities API</MenuItem>
          </Select>
        </FormControl>
      </Box>

      {/* Terminal Viewport */}
      <Box
        sx={{
          borderRadius: 4,
          background: 'rgba(7, 7, 10, 0.95)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          boxShadow: '0 25px 50px rgba(0,0,0,0.6), 0 0 20px rgba(129, 140, 248, 0.05)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          height: 650
        }}
      >
        {/* Terminal Header */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            px: 3,
            py: 1.75,
            borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
            background: 'rgba(12, 13, 20, 0.8)'
          }}
        >
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <Box sx={{ width: 12, height: 12, borderRadius: '50%', background: '#ff5f56' }} />
            <Box sx={{ width: 12, height: 12, borderRadius: '50%', background: '#ffbd2e' }} />
            <Box sx={{ width: 12, height: 12, borderRadius: '50%', background: '#27c93f' }} />
            <Typography sx={{ fontFamily: 'monospace', fontSize: '0.75rem', pl: 2, color: 'rgba(255,255,255,0.4)', fontWeight: 700 }}>
              bash - sandbox-parser --engine={engine}
            </Typography>
          </Stack>

          <Button
            size="small"
            onClick={startSimulation}
            disabled={isSimulating}
            sx={{
              fontSize: '0.7rem',
              color: '#818cf8',
              fontWeight: 800,
              textTransform: 'none',
              background: 'rgba(129, 140, 248, 0.08)',
              borderRadius: 2,
              px: 1.5,
              '&:hover': { background: 'rgba(129, 140, 248, 0.15)' }
            }}
          >
            Re-run Simulator
          </Button>
        </Box>

        {/* Live Console Output Log stream */}
        <Box
          sx={{
            p: 3,
            background: 'rgba(0, 0, 0, 0.5)',
            borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
            fontFamily: 'monospace',
            fontSize: '0.75rem',
            lineHeight: 1.6,
            height: 140,
            overflowY: 'auto',
            color: '#cbd5e1',
          }}
        >
          {terminalLogs.map((log, index) => {
            let color = '#a5b4fc'; // info
            if (log?.startsWith('[success]')) color = '#34d399';
            if (log?.startsWith('[warning]')) color = '#fbbf24';
            if (log?.startsWith('[sys]')) color = '#f472b6';
            return (
              <div key={index} style={{ color }}>
                {log || ''}
              </div>
            );
          })}
          {isSimulating && (
            <span style={{ color: '#34d399', animation: 'pulse 1s infinite' }}>█</span>
          )}
        </Box>

        {/* Split Output and Navigation Tabs */}
        <Box sx={{ display: 'flex', borderBottom: '1px solid rgba(255, 255, 255, 0.05)', background: 'rgba(10, 11, 16, 0.6)' }}>
          <Box
            onClick={() => setActiveTab('raw')}
            sx={{
              px: 3,
              py: 1.5,
              cursor: 'pointer',
              borderBottom: '2px solid',
              borderColor: activeTab === 'raw' ? '#818cf8' : 'transparent',
              color: activeTab === 'raw' ? '#ffffff' : 'rgba(255,255,255,0.4)',
              fontWeight: 800,
              fontSize: '0.75rem',
              transition: 'all 0.2s ease',
              '&:hover': { color: '#ffffff' }
            }}
          >
            1. Raw Text Stream
          </Box>
          <Box
            onClick={() => setActiveTab('json')}
            sx={{
              px: 3,
              py: 1.5,
              cursor: 'pointer',
              borderBottom: '2px solid',
              borderColor: activeTab === 'json' ? '#818cf8' : 'transparent',
              color: activeTab === 'json' ? '#ffffff' : 'rgba(255,255,255,0.4)',
              fontWeight: 800,
              fontSize: '0.75rem',
              transition: 'all 0.2s ease',
              '&:hover': { color: '#ffffff' }
            }}
          >
            2. Parsed JSON Profile
          </Box>
          <Box
            onClick={() => setActiveTab('warnings')}
            sx={{
              px: 3,
              py: 1.5,
              cursor: 'pointer',
              borderBottom: '2px solid',
              borderColor: activeTab === 'warnings' ? '#818cf8' : 'transparent',
              color: activeTab === 'warnings' ? '#ffffff' : 'rgba(255,255,255,0.4)',
              fontWeight: 800,
              fontSize: '0.75rem',
              transition: 'all 0.2s ease',
              '&:hover': { color: '#ffffff' }
            }}
          >
            3. Parser Alerts & Warnings ({analysis?.ats_score?.penalties?.length || 0})
          </Box>
        </Box>

        {/* View content panel */}
        <Box sx={{ flex: 1, p: 3.5, overflowY: 'auto', background: 'rgba(5, 5, 8, 0.4)' }}>
          {activeTab === 'raw' && (
            <Box sx={{ fontFamily: 'monospace', fontSize: '0.8rem', color: '#cbd5e1', whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
              {resumeText || "No resume text loaded in workspace."}
            </Box>
          )}

          {activeTab === 'json' && (
            <Box sx={{ fontFamily: 'monospace', fontSize: '0.8rem', color: '#67e8f9', whiteSpace: 'pre-wrap' }}>
              {JSON.stringify(parsedProfile, null, 2)}
            </Box>
          )}

          {activeTab === 'warnings' && (
            <Stack spacing={2}>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#ffffff' }}>
                Layout Bounding Alerts
              </Typography>
              {analysis?.ats_score?.penalties && analysis.ats_score.penalties.length > 0 ? (
                analysis.ats_score.penalties.map((penalty: string, index: number) => (
                  <Alert
                    key={index}
                    severity="warning"
                    sx={{
                      backgroundColor: 'rgba(251, 191, 36, 0.05) !important',
                      border: '1px solid rgba(251, 191, 36, 0.15) !important',
                      color: '#fbbf24',
                      borderRadius: 3
                    }}
                  >
                    <Typography variant="body2" sx={{ fontWeight: 800, color: '#fbbf24' }}>
                      Parser Penalty Triggered
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)', mt: 0.5, display: 'block' }}>
                      {penalty}
                    </Typography>
                  </Alert>
                ))
              ) : (
                <Alert
                  severity="success"
                  sx={{
                    backgroundColor: 'rgba(52, 211, 153, 0.05) !important',
                    border: '1px solid rgba(52, 211, 153, 0.15) !important',
                    color: '#34d399',
                    borderRadius: 3
                  }}
                >
                  ✓ 100% Parser Compliant. Bounding boxes represent linear data flows perfectly without overlaps.
                </Alert>
              )}
            </Stack>
          )}
        </Box>
      </Box>
    </Stack>
  );
}

import { useState, useRef, useEffect } from 'react';
import {
  Box,
  IconButton,
  Typography,
  TextField,
  Paper,
  Stack,
  Chip,
  CircularProgress,
  Fab,
  Zoom,
  Tooltip,
} from '@mui/material';
import ChatIcon from '@mui/icons-material/Chat';
import CloseIcon from '@mui/icons-material/Close';
import SendIcon from '@mui/icons-material/Send';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import DeleteIcon from '@mui/icons-material/Delete';
import { useMutation } from '@tanstack/react-query';
import { chatAboutResume } from '../api/resume';
import type { ChatMessage } from '../types/analysis';

interface ResumeChatbotProps {
  resumeText: string;
  jobDescription: string;
}

const QUICK_PROMPTS = [
  'How can I improve my match score?',
  'What keywords am I missing?',
  'Does my experience show impact?',
  'Suggest active verbs for my bullets',
];

export function ResumeChatbot({ resumeText, jobDescription }: ResumeChatbotProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [inputText, setInputText] = useState('');
  const [history, setHistory] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: 'Hi! I am your ResumeIQ Career Advisor. Ask me any questions or doubts about how to tailormatch your resume to this job description!',
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom on history change
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [history, isOpen]);

  const chatMutation = useMutation({
    mutationFn: chatAboutResume,
    onSuccess: (data) => {
      setHistory((prev) => [
        ...prev,
        { role: 'assistant', content: data.reply },
      ]);
    },
    onError: () => {
      setHistory((prev) => [
        ...prev,
        { role: 'assistant', content: 'Oops! I had trouble connecting to the AI services. Please try again in a moment.' },
      ]);
    },
  });

  const handleSend = (text: string) => {
    if (!text.trim() || chatMutation.isPending) return;

    const userMessage: ChatMessage = { role: 'user', content: text };
    const updatedHistory = [...history, userMessage];
    
    setHistory(updatedHistory);
    setInputText('');

    chatMutation.mutate({
      resume_text: resumeText,
      job_description: jobDescription,
      message: text,
      history: updatedHistory,
    });
  };

  return (
    <Box sx={{ position: 'fixed', bottom: 24, right: 24, zIndex: 1000 }}>
      {/* Floating Toggle Button */}
      <Zoom in={!isOpen}>
        <Fab
          onClick={() => setIsOpen(true)}
          sx={{
            background: 'linear-gradient(135deg, #818cf8, #f472b6)',
            color: '#ffffff',
            boxShadow: '0 8px 30px rgba(129, 140, 248, 0.4)',
            transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
            '&:hover': {
              transform: 'scale(1.08) rotate(12deg)',
              boxShadow: '0 12px 35px rgba(129, 140, 248, 0.6)',
            },
          }}
        >
          <ChatIcon />
        </Fab>
      </Zoom>

      {/* Expanded Chat Box */}
      <Zoom in={isOpen} style={{ transformOrigin: 'bottom right' }}>
        <Paper
          className="glass-card"
          sx={{
            position: 'absolute',
            bottom: 0,
            right: 0,
            width: { xs: 'calc(100vw - 48px)', sm: 380 },
            height: 520,
            borderRadius: '20px',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            border: '1px solid rgba(255, 255, 255, 0.08) !important',
            boxShadow: '0 25px 60px rgba(0, 0, 0, 0.6)',
          }}
        >
          {/* Header */}
          <Box
            sx={{
              p: 2.25,
              background: 'linear-gradient(90deg, rgba(129, 140, 248, 0.15), rgba(244, 114, 182, 0.15))',
              borderBottom: '1px solid rgba(255, 255, 255, 0.04)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
              <Box
                sx={{
                  height: 32,
                  width: 32,
                  borderRadius: 1.5,
                  background: 'linear-gradient(135deg, #818cf8, #f472b6)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 0 10px rgba(129, 140, 248, 0.3)',
                }}
              >
                <SmartToyIcon sx={{ color: '#ffffff', fontSize: 18 }} />
              </Box>
              <Box>
                <Typography sx={{ fontWeight: 850, fontSize: '0.85rem', color: '#ffffff', letterSpacing: '-0.02em' }}>
                  AI Career Coach
                </Typography>
                <Typography sx={{ color: '#34d399', fontSize: '0.65rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <Box sx={{ width: 5, height: 5, borderRadius: '50%', backgroundColor: '#34d399', boxShadow: '0 0 5px #34d399' }} />
                  ONLINE
                </Typography>
              </Box>
            </Stack>
            
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Tooltip title="Delete Chat History">
                <IconButton
                  size="small"
                  onClick={() => {
                    setHistory([
                      {
                        role: 'assistant',
                        content: 'Hi! I am your ResumeIQ Career Advisor. Ask me any questions or doubts about how to tailormatch your resume to this job description!',
                      },
                    ]);
                  }}
                  sx={{ color: 'rgba(255,255,255,0.45)', '&:hover': { color: '#fb7185' } }}
                >
                  <DeleteIcon sx={{ fontSize: 18 }} />
                </IconButton>
              </Tooltip>
              <IconButton size="small" onClick={() => setIsOpen(false)} sx={{ color: 'rgba(255,255,255,0.45)', '&:hover': { color: '#ffffff' } }}>
                <CloseIcon sx={{ fontSize: 18 }} />
              </IconButton>
            </Stack>
          </Box>

          {/* Messages body */}
          <Box
            sx={{
              flex: 1,
              overflowY: 'auto',
              p: 2,
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
              background: 'rgba(5, 5, 8, 0.4)',
              '&::-webkit-scrollbar': {
                width: '6px',
              },
              '&::-webkit-scrollbar-track': {
                background: 'rgba(0, 0, 0, 0.05)',
              },
              '&::-webkit-scrollbar-thumb': {
                background: 'rgba(255, 255, 255, 0.1)',
                borderRadius: '3px',
              },
            }}
          >
            {history.map((msg, index) => {
              const isAssistant = msg.role === 'assistant';
              return (
                <Box
                  key={index}
                  sx={{
                    alignSelf: isAssistant ? 'flex-start' : 'flex-end',
                    maxWidth: '85%',
                  }}
                >
                  <Box
                    sx={{
                      p: 1.75,
                      borderRadius: isAssistant ? '16px 16px 16px 4px' : '16px 16px 4px 16px',
                      background: isAssistant
                        ? 'rgba(255, 255, 255, 0.03)'
                        : 'linear-gradient(135deg, #4f46e5, #ec4899)',
                      border: isAssistant ? '1px solid rgba(255, 255, 255, 0.04)' : 'none',
                      boxShadow: isAssistant ? 'none' : '0 4px 15px rgba(236, 72, 153, 0.15)',
                    }}
                  >
                    <Typography
                      sx={{
                        fontSize: '0.8rem',
                        lineHeight: 1.5,
                        color: '#ffffff',
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word',
                      }}
                    >
                      {msg.content}
                    </Typography>
                  </Box>
                </Box>
              );
            })}
            
            {/* Loading / Typing Indicator */}
            {chatMutation.isPending && (
              <Box sx={{ alignSelf: 'flex-start', maxWidth: '85%', display: 'flex', alignItems: 'center', gap: 1 }}>
                <Box
                  sx={{
                    p: 1.75,
                    borderRadius: '16px 16px 16px 4px',
                    background: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid rgba(255, 255, 255, 0.04)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.5,
                  }}
                >
                  <CircularProgress size={12} sx={{ color: '#818cf8' }} />
                  <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.4)', fontWeight: 700 }}>
                    Typing...
                  </Typography>
                </Box>
              </Box>
            )}
            
            <div ref={messagesEndRef} />
          </Box>

          {/* Quick suggestions area */}
          {history.length === 1 && (
            <Box sx={{ p: 1.5, borderTop: '1px solid rgba(255, 255, 255, 0.03)', background: 'rgba(10,11,16,0.3)' }}>
              <Typography sx={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', fontWeight: 800, mb: 1, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Suggested Questions
              </Typography>
              <Stack
                direction="row"
                spacing={1}
                sx={{
                  overflowX: 'auto',
                  flexWrap: 'nowrap',
                  pb: 1,
                  pt: 0.5,
                  '&::-webkit-scrollbar': {
                    height: '4px',
                  },
                  '&::-webkit-scrollbar-track': {
                    background: 'rgba(255, 255, 255, 0.02)',
                    borderRadius: '2px',
                  },
                  '&::-webkit-scrollbar-thumb': {
                    background: 'rgba(255, 255, 255, 0.12)',
                    borderRadius: '2px',
                  },
                }}
              >
                {QUICK_PROMPTS.map((prompt) => (
                  <Chip
                    key={prompt}
                    label={prompt}
                    onClick={() => handleSend(prompt)}
                    size="small"
                    sx={{
                      flexShrink: 0,
                      backgroundColor: 'rgba(129, 140, 248, 0.08)',
                      color: '#a5b4fc',
                      borderColor: 'rgba(129, 140, 248, 0.15)',
                      fontWeight: 700,
                      border: '1px solid',
                      fontSize: '0.65rem',
                      height: 24,
                      cursor: 'pointer',
                      '&:hover': {
                        backgroundColor: 'rgba(129, 140, 248, 0.15)',
                        borderColor: 'rgba(129, 140, 248, 0.3)',
                      },
                    }}
                  />
                ))}
              </Stack>
            </Box>
          )}

          {/* Input Panel */}
          <Box
            sx={{
              p: 2,
              borderTop: '1px solid rgba(255, 255, 255, 0.04)',
              background: 'rgba(10, 11, 16, 0.4)',
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
            }}
          >
            <TextField
              placeholder="Ask Advisor..."
              fullWidth
              size="small"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleSend(inputText);
                }
              }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  background: 'rgba(5, 5, 8, 0.5) !important',
                  borderRadius: '12px !important',
                  border: '1px solid rgba(255, 255, 255, 0.04) !important',
                  '& input': {
                    color: '#ffffff',
                    fontSize: '0.8rem',
                  },
                },
              }}
            />
            <IconButton
              onClick={() => handleSend(inputText)}
              disabled={!inputText.trim() || chatMutation.isPending}
              sx={{
                background: 'linear-gradient(135deg, #818cf8, #f472b6)',
                color: '#ffffff !important',
                height: 38,
                width: 38,
                flexShrink: 0,
                boxShadow: '0 4px 10px rgba(129, 140, 248, 0.25)',
                '&:hover': {
                  boxShadow: '0 6px 15px rgba(129, 140, 248, 0.4)',
                },
                '&:disabled': {
                  background: 'rgba(255, 255, 255, 0.03)',
                  color: 'rgba(255, 255, 255, 0.2) !important',
                  boxShadow: 'none',
                },
              }}
            >
              <SendIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Box>
        </Paper>
      </Zoom>
    </Box>
  );
}

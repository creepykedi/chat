import './App.css'
import { ApolloProvider } from "@apollo/client/react";
import { ThemeProvider, createTheme } from '@mui/material/styles'
import {
  CssBaseline, Box, Tabs, Tab, AppBar, Toolbar, Typography, Button,
  Dialog, DialogContent
} from '@mui/material'
import { useState } from 'react'
import { client } from './apollo'
import { AuthProvider, useAuth } from './auth/AuthContext'
import { useHeartbeat } from './hooks/useHeartbeat'
import LoginForm from './auth/LoginForm'
import UserManagement from './users/UserManagement'
import ChannelsManagement from './channels/ChannelsManagement'

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#dc004e',
    },
    background: {
      default: '#f5f5f5',
    },
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
    h4: {
      fontWeight: 700,
    },
    h6: {
      fontWeight: 600,
    },
  },
  shape: {
    borderRadius: 8,
  },
  components: {
    MuiCard: {
      styleOverrides: {
        root: {
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 600,
        },
      },
    },
  },
})

function AppContent() {
  const { user, logout, isAuthenticated, login } = useAuth();
  const [activeTab, setActiveTab] = useState(0);
  const [loginOpen, setLoginOpen] = useState(false);

  // Keep user online with heartbeat when authenticated
  useHeartbeat({
    userId: user?.id || 0,
    enabled: isAuthenticated && !!user?.id,
    interval: 30000, // 30 seconds
  });

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  const handleLogin = (user: { id: number; email: string; name: string; isOnline: boolean; }) => {
    login(user);
    setLoginOpen(false);
  };

  return (
    <Box sx={{ minHeight: '100vh', backgroundColor: 'background.default', minWidth: 800 }}>
      <AppBar position="static" elevation={1}>
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            Chat Application
          </Typography>
          {isAuthenticated ? (
            <>
              <Typography variant="body2" sx={{ mr: 2 }}>
                Welcome, {user?.name}!
              </Typography>
              <Button color="inherit" onClick={logout}>
                Logout
              </Button>
            </>
          ) : (
            <Button color="inherit" onClick={() => setLoginOpen(true)}>
              Login
            </Button>
          )}
        </Toolbar>
      </AppBar>
      
      <Box sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'white' }}>
        <Tabs value={activeTab} onChange={handleTabChange} centered>
          <Tab label="👥 Users" />
          <Tab label="💬 Chats" />
        </Tabs>
      </Box>
      
      <Box>
        {activeTab === 0 && <UserManagement />}
        {activeTab === 1 && <ChannelsManagement />}
      </Box>

      <Dialog open={loginOpen} onClose={() => setLoginOpen(false)}>
        <DialogContent>
          <LoginForm onLogin={handleLogin} />
        </DialogContent>
      </Dialog>
    </Box>
  );
}

function App() {
  return (
    <ApolloProvider client={client}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </ThemeProvider>
    </ApolloProvider>
  )
}

export default App

import React, { useState } from 'react';
import { 
  Box, 
  Button, 
  TextField, 
  Alert, 
  Card,
  CardContent,
  Typography,
  InputAdornment,
  CircularProgress,
} from '@mui/material';
import { gql } from '@apollo/client';
import { useMutation } from '@apollo/client/react';

type User = {
  id: number;
  email: string;
  name: string;
  isOnline: boolean;
};

const LOGIN_MUTATION = gql`
  mutation Login($email: String!) {
    login(email: $email) {
      id
      email
      name
      isOnline
    }
  }
`;

type LoginFormProps = {
  onLogin: (user: User) => void;
};

const LoginForm: React.FC<LoginFormProps> = ({ onLogin }) => {
  const [email, setEmail] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [touched, setTouched] = useState({
    email: false,
  });

  const [login, { loading }] = useMutation(LOGIN_MUTATION, {
    onCompleted: (data) => {
      if (data.login) {
        onLogin(data.login);
      } else {
        setError('User not found. Please check your email.');
      }
    },
    onError: () => {
      setError('An error occurred during login. Please try again.');
    }
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    setTouched({ email: true });
    
    if (!email.trim()) {
      setError('Please fill in your email address');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError('Please enter a valid email address');
      return;
    }

    await login({ variables: { email: email.trim() } });
  };

  const handleFieldChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value);
    if (error) {
      setError('');
    }
  };

  const handleBlur = () => {
    setTouched(prev => ({ ...prev, email: true }));
  };

  const isEmailError = touched.email && (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'background.default',
        p: 2,
      }}
    >
      <Card sx={{ maxWidth: 400, width: '100%', boxShadow: 3 }}>
        <CardContent sx={{ p: 4 }}>
          <Box textAlign="center" mb={3}>
            <Typography variant="h4" fontWeight="bold" color="text.primary" gutterBottom>
              Welcome Back
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Sign in to access your chats
            </Typography>
          </Box>
          
          {error && (
            <Alert 
              severity="error" 
              sx={{ mb: 3, borderRadius: 2 }}
              onClose={() => setError('')}
            >
              {error}
            </Alert>
          )}

          <Box
            component="form"
            onSubmit={handleSubmit}
            sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}
          >
            <TextField
              label="Email Address"
              type="email"
              value={email}
              onChange={handleFieldChange}
              onBlur={handleBlur}
              required
              disabled={loading}
              error={isEmailError}
              helperText={isEmailError ? 'Please enter a valid email address' : ''}
              fullWidth
              variant="outlined"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Typography variant="body2" color="text.secondary">📧</Typography>
                  </InputAdornment>
                ),
              }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 2,
                },
              }}
            />

            <Button
              type="submit"
              variant="contained"
              disabled={loading || !email.trim()}
              startIcon={loading ? <CircularProgress size={20} color="inherit" /> : undefined}
              sx={{
                borderRadius: 2,
                textTransform: 'none',
                py: 1.5,
                fontWeight: 600,
                fontSize: '1rem',
              }}
            >
              {loading ? 'Signing In...' : '🚀 Sign In'}
            </Button>
          </Box>

          <Box mt={3} textAlign="center">
            <Typography variant="body2" color="text.secondary">
              Don't have an account? Contact your administrator to create one.
            </Typography>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
};

export default LoginForm;

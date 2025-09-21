import React, { useState } from 'react';
import { 
  Box, 
  Button, 
  TextField, 
  Alert, 
  Card,
  CardContent,
  Typography,
  Divider,
  InputAdornment,
  CircularProgress,
} from '@mui/material';
import { gql } from '@apollo/client';
import { useMutation } from '@apollo/client/react';

type UserFormProps = {
  onCreated: () => void;
  onCancel: () => void;
};

const CREATE_USER = gql`
  mutation CreateUser($input: CreateUserInput!) {
    createUser(input: $input) {
      id
      email
      name
      isOnline
    }
  }
`;

const UserForm: React.FC<UserFormProps> = ({ onCreated, onCancel }) => {
  const [name, setName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [touched, setTouched] = useState({
    name: false,
    email: false,
  });

  const [createUser, { loading }] = useMutation(CREATE_USER, {
    onCompleted: () => {
      setName('');
      setEmail('');
      setError('');
      setTouched({ name: false, email: false });
      onCreated();
    },
    onError: (error: Error) => {
      setError(error.message);
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    // Mark all fields as touched
    setTouched({ name: true, email: true });
    
    // Basic validation
    if (!name.trim() || !email.trim()) {
      setError('Please fill in all required fields');
      return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError('Please enter a valid email address');
      return;
    }
    
    try {
      await createUser({
        variables: {
          input: {
            name: name.trim(),
            email: email.trim(),
            isOnline: false,
          },
        },
      });
    } catch {
      // Error is handled in onError callback
    }
  };

  const handleFieldChange = (field: 'name' | 'email') => (e: React.ChangeEvent<HTMLInputElement>) => {
    if (field === 'name') {
      setName(e.target.value);
    } else {
      setEmail(e.target.value);
    }
    
    // Clear error when user starts typing
    if (error) {
      setError('');
    }
  };

  const handleBlur = (field: 'name' | 'email') => () => {
    setTouched(prev => ({ ...prev, [field]: true }));
  };

  const isNameError = touched.name && !name.trim();
  const isEmailError = touched.email && (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));

  return (
    <Card elevation={0} sx={{ border: '1px solid', borderColor: 'divider' }}>
      <CardContent sx={{ p: 0 }}>
        <Box p={3}>
          <Typography variant="h6" gutterBottom fontWeight={600}>
            User Information
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Enter the details for the new user account
          </Typography>
          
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
              label="Full Name"
              value={name}
              onChange={handleFieldChange('name')}
              onBlur={handleBlur('name')}
              required
              disabled={loading}
              error={isNameError}
              helperText={isNameError ? 'Name is required' : ''}
              fullWidth
              variant="outlined"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Typography variant="body2" color="text.secondary">👤</Typography>
                  </InputAdornment>
                ),
              }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 2,
                },
              }}
            />

            <TextField
              label="Email Address"
              type="email"
              value={email}
              onChange={handleFieldChange('email')}
              onBlur={handleBlur('email')}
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

            <Divider sx={{ my: 1 }} />

            <Box display="flex" gap={2} justifyContent="flex-end">
              <Button
                variant="outlined"
                onClick={onCancel}
                disabled={loading}
                sx={{
                  borderRadius: 2,
                  textTransform: 'none',
                  px: 3,
                  py: 1,
                }}
              >
                ✕ Cancel
              </Button>
              <Button
                type="submit"
                variant="contained"
                disabled={loading || !name.trim() || !email.trim()}
                startIcon={loading ? <CircularProgress size={20} color="inherit" /> : undefined}
                sx={{
                  borderRadius: 2,
                  textTransform: 'none',
                  px: 3,
                  py: 1,
                  fontWeight: 600,
                }}
              >
                {loading ? 'Creating User...' : '💾 Create User'}
              </Button>
            </Box>
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
};

export default UserForm;
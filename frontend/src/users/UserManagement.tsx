import { useState, type JSX } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Card,
  CardContent,
  CardHeader,
  Chip,
  IconButton,
  Tooltip,
  Fab,
  Container,
  Avatar,
  Alert,
  Skeleton,
  TableContainer,
  TablePagination,
} from '@mui/material';
import { gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import UserForm from './UserForm';

type User = {
  id: string;
  email: string;
  name: string;
  isOnline: boolean;
};

type UsersData = {
  users: User[];
};

const GET_USERS = gql`
  query GetUsers {
    users {
      id
      email
      name
      isOnline
    }
  }
`;

export default function UserManagement(): JSX.Element {
  const [open, setOpen] = useState<boolean>(false);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const { data, loading, error, refetch } = useQuery<UsersData>(GET_USERS);

  const handleOpenForm = () => setOpen(true);
  const handleCloseForm = (created?: boolean) => {
    setOpen(false);
    if (created) refetch();
  };

  const handleRefresh = () => {
    refetch();
  };

  const handleChangePage = (_event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const users = data?.users || [];
  const paginatedUsers = users.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      {/* Header Section */}
      <Box sx={{ mb: 4 }}>
        <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
          <Box display="flex" alignItems="center" gap={2}>
           
            <Box>
              <Typography variant="h4" component="h1" fontWeight="bold" color="text.primary">
                User Management
              </Typography>
              <Typography variant="body1" color="text.secondary">
                Manage your application users
              </Typography>
            </Box>
          </Box>
          <Box display="flex" gap={2}>
           
            <Button
              variant="contained"
              onClick={handleOpenForm}
              sx={{
                borderRadius: 2,
                textTransform: 'none',
                px: 3,
                py: 1.5,
                fontSize: '1rem',
                fontWeight: 600,
              }}
            >
              + Add New User
            </Button>
          </Box>
        </Box>
        <Tooltip title="Refresh users">
          <IconButton onClick={handleRefresh} color="primary" sx={{ fontSize: 32 }}>
            <Typography variant="body2" sx={{ fontSize: 32 }}>↻</Typography>
          </IconButton>
        </Tooltip>
        {/* Stats Cards */}
        <Box display="flex" gap={3} sx={{ mb: 3, flexWrap: 'wrap' }}>
          <Card sx={{ flex: '1 1 200px', minWidth: 200 }}>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography color="text.secondary" gutterBottom variant="body2">
                    Total Users
                  </Typography>
                  <Typography variant="h4" component="div" fontWeight="bold">
                    {loading ? <Skeleton width={60} /> : users.length}
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'primary.light' }}>
                  <Typography variant="h6" color="primary.main">👥</Typography>
                </Avatar>
              </Box>
            </CardContent>
          </Card>
          <Card sx={{ flex: '1 1 200px', minWidth: 200 }}>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography color="text.secondary" gutterBottom variant="body2">
                    Online Users
                  </Typography>
                  <Typography variant="h4" component="div" fontWeight="bold" color="success.main">
                    {loading ? <Skeleton width={60} /> : users.filter(user => user.isOnline).length}
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'success.light' }}>
                  <Typography variant="h6" color="success.main">👤</Typography>
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Box>
      </Box>

      {/* Users Table */}
      <Card sx={{ boxShadow: 3 }}>
        <CardHeader
          title="Users"
          subheader={`${users.length} total users`}
          sx={{ pb: 1 }}
        />
        <CardContent sx={{ p: 0 }}>
          {loading ? (
            <Box p={3}>
              {[...Array(5)].map((_, index) => (
                <Box key={index} display="flex" alignItems="center" gap={2} mb={2}>
                  <Skeleton variant="circular" width={40} height={40} />
                  <Box flex={1}>
                    <Skeleton variant="text" width="60%" />
                    <Skeleton variant="text" width="40%" />
                  </Box>
                </Box>
              ))}
            </Box>
          ) : error ? (
            <Box p={3}>
              <Alert severity="error" action={
                <Button color="inherit" size="small" onClick={handleRefresh}>
                  Retry
                </Button>
              }>
                Failed to load users. Please try again.
              </Alert>
            </Box>
          ) : users.length === 0 ? (
            <Box p={6} textAlign="center">
              <Typography variant="h1" sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }}>👤</Typography>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                No users found
              </Typography>
              <Typography variant="body2" color="text.secondary" mb={3}>
                Get started by creating your first user
              </Typography>
              <Button
                variant="contained"
                onClick={handleOpenForm}
                sx={{ borderRadius: 2 }}
              >
                + Add User
              </Button>
            </Box>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ backgroundColor: 'grey.50' }}>
                    <TableCell sx={{ fontWeight: 600 }}>User</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Email</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {paginatedUsers.map((user: User) => (
                    <TableRow 
                      key={user.id} 
                      hover
                      sx={{ 
                        '&:last-child td, &:last-child th': { border: 0 },
                        '&:hover': { backgroundColor: 'action.hover' }
                      }}
                    >
                      <TableCell>
                        <Box display="flex" alignItems="center" gap={2}>
                          <Avatar sx={{ bgcolor: 'primary.main' }}>
                            {getInitials(user.name)}
                          </Avatar>
                          <Box>
                            <Typography variant="subtitle2" fontWeight={600}>
                              {user.name}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              ID: {user.id}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Box display="flex" alignItems="center" gap={1}>
                          <Typography variant="body2" color="text.secondary">📧</Typography>
                          <Typography variant="body2">{user.email}</Typography>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={user.isOnline ? 'Online' : 'Offline'}
                          color={user.isOnline ? 'success' : 'default'}
                          size="small"
                          variant={user.isOnline ? 'filled' : 'outlined'}
                        />
                      </TableCell>
                      <TableCell>
                        <Tooltip title="View details">
                          <IconButton size="small">
                            <Typography variant="body2">👁</Typography>
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <TablePagination
                rowsPerPageOptions={[5, 10, 25]}
                component="div"
                count={users.length}
                rowsPerPage={rowsPerPage}
                page={page}
                onPageChange={handleChangePage}
                onRowsPerPageChange={handleChangeRowsPerPage}
              />
            </TableContainer>
          )}
        </CardContent>
      </Card>

      {/* Floating Action Button */}
      <Fab
        color="primary"
        aria-label="add user"
        onClick={handleOpenForm}
        sx={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          display: { xs: 'flex', sm: 'none' },
        }}
      >
        <Typography variant="h6" color="white">+</Typography>
      </Fab>

      {/* Create User Dialog */}
      <Dialog 
        open={open} 
        onClose={() => handleCloseForm()}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: { borderRadius: 2 }
        }}
      >
        <DialogTitle sx={{ pb: 1 }}>
          <Box display="flex" alignItems="center" gap={2}>
            <Avatar sx={{ bgcolor: 'primary.main' }}>
              <Typography variant="h6" color="white">+</Typography>
            </Avatar>
            <Box>
              <Typography variant="h6" fontWeight={600}>
                Create New User
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Add a new user to your application
              </Typography>
            </Box>
          </Box>
        </DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <UserForm onCreated={() => handleCloseForm(true)} onCancel={() => handleCloseForm()} />
        </DialogContent>
      </Dialog>
    </Container>
  );
}
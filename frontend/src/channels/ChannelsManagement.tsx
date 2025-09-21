import { useState, type JSX } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogActions,
  Typography,
  Card,
  CardContent,
  Chip,
  Container,
  Avatar,
  Alert,
  Skeleton,
  TextField,
  InputAdornment,
  Snackbar,
} from '@mui/material';
import { gql } from '@apollo/client';
import { useQuery, useMutation, useSubscription } from '@apollo/client/react';
import { useAuth } from '../auth/AuthContext';
import ChatInterface from './ChatInterface';

type Chat = {
  id: string;
  name: string;
  description?: string;
  members: User[];
  messages: Message[];
  createdAt: string;
  updatedAt: string;
};

type User = {
  id: number;
  email: string;
  name: string;
  isOnline: boolean;
};

type Message = {
  id: string;
  content: string;
  senderName: string;
  senderEmail: string;
  timestamp: string;
  isRead: boolean;
};

type ChatsData = {
  chats: Chat[];
};

const GET_CHATS = gql`
  query GetChats {
    chats {
      id
      name
      description
      members {
        id
        name
        email
        isOnline
      }
      messages {
        id
        content
        senderName
        senderEmail
        timestamp
        isRead
      }
      createdAt
      updatedAt
    }
  }
`;

const JOIN_CHAT = gql`
  mutation JoinChat($chatId: ID!, $userId: ID!) {
    joinChat(chatId: $chatId, userId: $userId) {
      id
      name
      members {
        id
        name
        email
        isOnline
      }
    }
  }
`;

const LEAVE_CHAT = gql`
  mutation LeaveChat($chatId: ID!, $userId: ID!) {
    leaveChat(chatId: $chatId, userId: $userId) {
      id
      name
      members {
        id
        name
        email
        isOnline
      }
    }
  }
`;

const CREATE_CHAT = gql`
  mutation CreateChat($name: String!, $description: String) {
    createChat(name: $name, description: $description) {
      id
      name
      description
      members {
        id
        name
        email
        isOnline
      }
      createdAt
    }
  }
`;

const MESSAGE_ADDED_SUBSCRIPTION = gql`
  subscription OnMessageAdded($chatId: String!) {
    messageAdded(chatId: $chatId) {
      id
      content
      senderName
      senderEmail
      timestamp
      isRead
      chat {
        id
      }
    }
  }
`;

export default function ChannelsManagement(): JSX.Element {
  const { user } = useAuth();
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [notification, setNotification] = useState<{ message: string; severity: 'success' | 'error' } | null>(null);
  const [leaveConfirmDialog, setLeaveConfirmDialog] = useState<{ open: boolean; chatId: string; chatName: string }>({
    open: false,
    chatId: '',
    chatName: ''
  });

  const { data, loading, error, refetch } = useQuery<ChatsData>(GET_CHATS);
  const [joinChat] = useMutation(JOIN_CHAT);
  const [leaveChat] = useMutation(LEAVE_CHAT);
  const [createChat] = useMutation(CREATE_CHAT);

  useSubscription(MESSAGE_ADDED_SUBSCRIPTION, {
    variables: { chatId: selectedChat?.id },
    skip: !selectedChat,
    onSubscriptionData: ({ subscriptionData }) => {
      if (subscriptionData.data.messageAdded) {
        refetch();
      }
    },
  });

  const handleJoinChat = async (chatId: string) => {
    if (!user) return;
    
    try {
      await joinChat({
        variables: { chatId, userId: user.id },
      });
      refetch();
    } catch (error) {
      console.error('Error joining chat:', error);
    }
  };

  const handleLeaveChat = async (chatId: string) => {
    if (!user) return;
    
    try {
      await leaveChat({
        variables: { chatId, userId: user.id },
      });
      if (selectedChat?.id === chatId) {
        setSelectedChat(null);
      }
      setNotification({ message: 'Successfully left the chat', severity: 'success' });
      refetch();
    } catch (error) {
      console.error('Error leaving chat:', error);
      setNotification({ message: 'Failed to leave chat. Please try again.', severity: 'error' });
    }
  };

  const handleLeaveChatClick = (chatId: string, chatName: string) => {
    setLeaveConfirmDialog({ open: true, chatId, chatName });
  };

  const confirmLeaveChat = () => {
    handleLeaveChat(leaveConfirmDialog.chatId);
    setLeaveConfirmDialog({ open: false, chatId: '', chatName: '' });
  };

  const handleCreateChat = async (name: string, description?: string) => {
    try {
      await createChat({
        variables: { name, description },
      });
      setCreateDialogOpen(false);
      refetch();
    } catch (error) {
      console.error('Error creating chat:', error);
    }
  };

  const isUserInChat = (chat: Chat) => {
    return user ? chat.members.some(member => member.id === user.id) : false;
  };

  const filteredChats = data?.chats.filter(chat =>
    chat.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    chat.description?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  if (selectedChat && user) {
    return (
      <ChatInterface
        chat={selectedChat}
        currentUser={user}
        onBack={() => setSelectedChat(null)}
      />
    );
  }

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      {/* Header Section */}
      <Box sx={{ mb: 4 }}>
        <Box display="flex" alignItems="center" justifyContent="space-between" mb={3}>
          <Box>
            <Typography variant="h4" component="h1" fontWeight="bold" color="text.primary">
              Chats
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Join chats
            </Typography>
          </Box>
          <Button
            variant="contained"
            onClick={() => setCreateDialogOpen(true)}
            sx={{
              borderRadius: 2,
              textTransform: 'none',
              px: 2,
              py: 1.5,
              fontSize: '1rem',
              fontWeight: 600,
            }}
          >
             New chat
          </Button>
        </Box>

        {/* Search */}
        <TextField
          fullWidth
          placeholder="Search channels..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Typography variant="body2" color="text.secondary">🔍</Typography>
              </InputAdornment>
            ),
          }}
          sx={{
            mb: 3,
            '& .MuiOutlinedInput-root': {
              borderRadius: 2,
            },
          }}
        />
      </Box>

      {/* Channels Grid */}
      {loading ? (
        <Box display="flex" gap={3} flexWrap="wrap">
          {[...Array(6)].map((_, index) => (
            <Card key={index} sx={{ flex: '1 1 300px', minWidth: 300 }}>
              <CardContent>
                <Box display="flex" alignItems="center" gap={2} mb={2}>
                  <Skeleton variant="circular" width={40} height={40} />
                  <Box flex={1}>
                    <Skeleton variant="text" width="60%" />
                    <Skeleton variant="text" width="40%" />
                  </Box>
                </Box>
                <Skeleton variant="text" width="100%" />
                <Skeleton variant="text" width="80%" />
              </CardContent>
            </Card>
          ))}
        </Box>
      ) : error ? (
        <Alert severity="error" action={
          <Button color="inherit" size="small" onClick={() => refetch()}>
            Retry
          </Button>
        }>
          Failed to load chats. Please try again.
        </Alert>
      ) : filteredChats.length === 0 ? (
        <Box p={6} textAlign="center">
          <Typography variant="h1" sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }}>💬</Typography>
          <Typography variant="h6" color="text.secondary" gutterBottom>
            {searchTerm ? 'No chats found' : 'No chats available'}
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={3}>
            {searchTerm ? 'Try adjusting your search terms' : 'Create your first chat to get started'}
          </Typography>
          {!searchTerm && (
            <Button
              variant="contained"
              onClick={() => setCreateDialogOpen(true)}
              sx={{ borderRadius: 2 }}
            >
              Start Chat
            </Button>
          )}
        </Box>
      ) : (
        <Box display="flex" gap={3} flexWrap="wrap">
          {filteredChats.map((chat) => {
            const isJoined = isUserInChat(chat);
            const memberCount = chat.members.length;
            const onlineCount = chat.members.filter(member => member.isOnline).length;

            return (
              <Card 
                key={chat.id} 
                sx={{ 
                  flex: '1 1 300px', 
                  minWidth: 300,
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  '&:hover': {
                    transform: 'translateY(-2px)',
                    boxShadow: 4,
                  }
                }}
                onClick={() => isJoined && setSelectedChat(chat)}
              >
                <CardContent>
                  <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
                    <Box display="flex" alignItems="center" gap={2}>
                      <Avatar sx={{ bgcolor: 'primary.main' }}>
                        <Typography variant="h6" color="white">
                          {getInitials(chat.name)}
                        </Typography>
                      </Avatar>
                      <Box>
                        <Typography variant="h6" fontWeight={600}>
                          {chat.name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {memberCount} member{memberCount !== 1 ? 's' : ''} • {onlineCount} online
                        </Typography>
                      </Box>
                    </Box>
                    <Chip
                      label={isJoined ? 'Joined' : 'Available'}
                      color={isJoined ? 'success' : 'default'}
                      size="small"
                      variant={isJoined ? 'filled' : 'outlined'}
                    />
                  </Box>

                  {chat.description && (
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      {chat.description}
                    </Typography>
                  )}

                  <Box display="flex" gap={1} justifyContent="flex-end">
                    {isJoined ? (
                      <>
                        <Button
                          size="small"
                          variant="contained"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedChat(chat);
                          }}
                          sx={{ textTransform: 'none' }}
                        >
                          💬 Open Chat
                        </Button>
                        <Button
                          size="small"
                          variant="outlined"
                          color="error"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleLeaveChatClick(chat.id, chat.name);
                          }}
                          sx={{ textTransform: 'none' }}
                        >
                          ✕ Leave
                        </Button>
                      </>
                    ) : (
                      <Button
                        size="small"
                        variant="contained"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleJoinChat(chat.id);
                        }}
                        sx={{ textTransform: 'none' }}
                      >
                        + Join Channel
                      </Button>
                    )}
                  </Box>
                </CardContent>
              </Card>
            );
          })}
        </Box>
      )}

      {/* Create Channel Dialog */}
      <Dialog 
        open={createDialogOpen} 
        onClose={() => setCreateDialogOpen(false)}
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
                Create New Chat
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Start new chat for any topic
              </Typography>
            </Box>
          </Box>
        </DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <CreateChannelForm 
            onSubmit={handleCreateChat} 
            onCancel={() => setCreateDialogOpen(false)} 
          />
        </DialogContent>
      </Dialog>

      {/* Leave Chat Confirmation Dialog */}
      <Dialog
        open={leaveConfirmDialog.open}
        onClose={() => setLeaveConfirmDialog({ open: false, chatId: '', chatName: '' })}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Leave Chat</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to leave "{leaveConfirmDialog.chatName}"? You will no longer receive messages from this chat.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button 
            onClick={() => setLeaveConfirmDialog({ open: false, chatId: '', chatName: '' })}
            color="inherit"
          >
            Cancel
          </Button>
          <Button 
            onClick={confirmLeaveChat}
            color="error"
            variant="contained"
          >
            Leave Chat
          </Button>
        </DialogActions>
      </Dialog>

      {/* Notification Snackbar */}
      <Snackbar
        open={!!notification}
        autoHideDuration={4000}
        onClose={() => setNotification(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert 
          onClose={() => setNotification(null)} 
          severity={notification?.severity || 'info'}
          sx={{ width: '100%' }}
        >
          {notification?.message}
        </Alert>
      </Snackbar>
    </Container>
  );
}

// Create Channel Form Component
function CreateChannelForm({ onSubmit, onCancel }: { 
  onSubmit: (name: string, description?: string) => void; 
  onCancel: () => void; 
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      onSubmit(name.trim(), description.trim() || undefined);
      setName('');
      setDescription('');
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <TextField
        label="Channel Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
        fullWidth
        variant="outlined"
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <Typography variant="body2" color="text.secondary">💬</Typography>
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
        label="Description (Optional)"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        fullWidth
        variant="outlined"
        multiline
        rows={3}
        sx={{
          '& .MuiOutlinedInput-root': {
            borderRadius: 2,
          },
        }}
      />
      <Box display="flex" gap={2} justifyContent="flex-end">
        <Button
          variant="outlined"
          onClick={onCancel}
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
          disabled={!name.trim()}
          sx={{
            borderRadius: 2,
            textTransform: 'none',
            px: 3,
            py: 1,
            fontWeight: 600,
          }}
        >
          💾 Start New Chat
        </Button>
      </Box>
    </Box>
  );
}

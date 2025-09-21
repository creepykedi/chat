import React, { useState, useEffect, useRef, useCallback, type JSX } from 'react';
import {
  Box,
  Button,
  Typography,
  Card,
  CardContent,
  Avatar,
  TextField,
  Tooltip,
  Container,
  Skeleton,
  Divider,
} from '@mui/material';
import { gql } from '@apollo/client';
import {
  useQuery,
  useMutation,
  useSubscription,
} from '@apollo/client/react';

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
  __typename?: string;
};

// Separate component for message input to prevent re-rendering of entire chat
const MessageInput = React.memo(({ onSendMessage, disabled }: { 
  onSendMessage: (message: string) => void; 
  disabled: boolean; 
}) => {
  const [localMessage, setLocalMessage] = useState('');

  const handleSend = useCallback(() => {
    if (localMessage.trim()) {
      onSendMessage(localMessage.trim());
      setLocalMessage('');
    }
  }, [localMessage, onSendMessage]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }, [handleSend]);

  return (
    <Card sx={{ borderRadius: 2 }}>
      <CardContent>
        <Box display="flex" gap={2}>
          <TextField
            fullWidth
            variant="outlined"
            placeholder="Type your message..."
            value={localMessage}
            onChange={(e) => setLocalMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={disabled}
            multiline
            maxRows={4}
            size="small"
          />
          <Button
            variant="contained"
            onClick={handleSend}
            disabled={disabled || !localMessage.trim()}
            sx={{
              minWidth: 'auto',
              px: 3,
              alignSelf: 'flex-end'
            }}
          >
            Send
          </Button>
        </Box>
      </CardContent>
    </Card>
  );
});

MessageInput.displayName = 'MessageInput';

interface ChatInterfaceProps {
  chat: Chat;
  currentUser: User;
  onBack: () => void;
}

const GET_MESSAGES = gql`
  query GetMessages($chatId: ID!) {
    messages(chatId: $chatId) {
      __typename
      id
      content
      senderName
      senderEmail
      timestamp
      isRead
    }
  }
`;

const CREATE_MESSAGE = gql`
  mutation CreateMessage($input: CreateMessageInput!) {
    createMessage(input: $input) {
      __typename
      id
      content
      senderName
      senderEmail
      timestamp
      isRead
    }
  }
`;

const MESSAGE_ADDED_SUBSCRIPTION = gql`
  subscription OnMessageAdded($chatId: String!) {
    messageAdded(chatId: $chatId) {
      __typename
      id
      content
      senderName
      senderEmail
      timestamp
      isRead
    }
  }
`;

const USER_STATUS_CHANGED_SUBSCRIPTION = gql`
  subscription UserStatusChanged {
    userStatusChanged {
      userId
      isOnline
      timestamp
    }
  }
`;

const ChatInterface = ({ chat, currentUser, onBack }: ChatInterfaceProps): JSX.Element => {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data, loading } = useQuery<{ messages: Message[] }, { chatId: string }>(GET_MESSAGES, {
    variables: { chatId: chat.id },
  });


  type CreateMessageData = { createMessage: Message };
  type CreateMessageVars = { input: { chatId: string; content: string; senderName: string; senderEmail: string } };
  const [createMessage] = useMutation<CreateMessageData, CreateMessageVars>(CREATE_MESSAGE);


  useSubscription<{ messageAdded: Message }, { chatId: string }>(
    MESSAGE_ADDED_SUBSCRIPTION,
    {
      variables: { chatId: chat.id },
      onData: ({ client, data }) => {
        const newMessage = data.data?.messageAdded;
        if (!newMessage) return;

        // Update the cache for the specific chat
        client.cache.updateQuery<{ messages: Message[] }, { chatId: string }>(
          { query: GET_MESSAGES, variables: { chatId: chat.id } },
          (existing) => {
            if (!existing) return { messages: [newMessage] };
            // Check if this message already exists (avoid duplicates)
            if (existing.messages.some((m: Message) => m.id === newMessage.id)) {
              return existing;
            }
            return { messages: [...existing.messages, newMessage] };
          }
        );
      },
      onError: (error) => {
        console.error('[Subscription] Error:', error);
      },
    }
  );

  // Subscribe to user online status changes
  useSubscription<{ userStatusChanged: { userId: number; isOnline: boolean; timestamp: string } }>(
    USER_STATUS_CHANGED_SUBSCRIPTION,
    {
      onData: ({ client, data }) => {
        const statusChange = data.data?.userStatusChanged;
        if (!statusChange) return;

        // Update the cache for users in the current chat
        const userInChat = chat.members.find(member => member.id === statusChange.userId);
        if (userInChat) {
          client.cache.modify({
            id: client.cache.identify(userInChat),
            fields: {
              isOnline: () => statusChange.isOnline,
            },
          });
        }
      },
      onError: (error) => {
        console.error('[User Status Subscription] Error:', error);
      },
    }
  );

  const handleSendMessage = useCallback(async (messageContent: string) => {
    try {
      await createMessage({
        variables: {
          input: {
            chatId: chat.id,
            content: messageContent,
            senderName: currentUser.name,
            senderEmail: currentUser.email,
          },
        },
        optimisticResponse: {
          createMessage: {
            id: `temp-${Date.now()}`,
            content: messageContent,
            senderName: currentUser.name,
            senderEmail: currentUser.email,
            __typename: 'Message',
            timestamp: new Date().toISOString(),
            isRead: false,
          },
        },
        update: (cache, { data }) => {
          const newMsg = (data as CreateMessageData | undefined)?.createMessage;
          if (!newMsg) return;
          
          // For mutations, we need to manually update because optimistic responses
          // don't go through the merge function
          cache.updateQuery<{ messages: Message[] }, { chatId: string }>(
            { query: GET_MESSAGES, variables: { chatId: chat.id } },
            (existing) => {
              if (!existing) return { messages: [newMsg] };
              // Check if this message already exists (avoid duplicates from optimistic + real response)
              if (existing.messages.some((m: Message) => m.id === newMsg.id)) {
                return existing;
              }
              return { messages: [...existing.messages, newMsg] };
            }
          );
        },
      });
    } catch (error) {
      console.error('Error sending message:', error);
    }
  }, [createMessage, chat.id, currentUser.name, currentUser.email]);

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const formatTimestamp = (timestamp: string) => {
    if (!timestamp || timestamp === '') {
      return 'Just now';
    }

    let date: Date;
    
    // Check if timestamp is a numeric string (Unix timestamp)
    if (/^\d+$/.test(timestamp)) {
      // Convert string to number and create date
      const numTimestamp = parseInt(timestamp, 10);
      date = new Date(numTimestamp);
    } else {
      // Try to parse as ISO string or other date format
      date = new Date(timestamp);
    }
    
    if (isNaN(date.getTime())) {
      return 'Just now';
    }

    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 24) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else {
      return date.toLocaleDateString();
    }
  };

  const onlineMembers = chat.members.filter(member => member.isOnline);
  // const isCurrentUserOnline = chat.members.find(member => member.id === currentUser.id)?.isOnline || false;
  // server messages are available via `data?.messages` and we use `localMessages` as the primary render source


  // For rendering use the localMessages fallback first (ensures subscription updates show immediately)
  const renderedMessages = data?.messages ?? [];
  // scroll when renderedMessages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [renderedMessages.length]);

  return (
    <Container maxWidth="xl" sx={{ py: 2, height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Chat Header */}
      <Card sx={{ mb: 2, borderRadius: 2 }}>
        <CardContent sx={{ py: 2 }}>
          <Box display="flex" alignItems="center" justifyContent="space-between">
            <Box display="flex" alignItems="center" gap={2}>
              <Button
                variant="outlined"
                onClick={onBack}
                sx={{ minWidth: 'auto', px: 1 }}
              >
                ←
              </Button>
              <Avatar sx={{ bgcolor: 'primary.main' }}>
                <Typography variant="h6" color="white">
                  {getInitials(chat.name)}
                </Typography>
              </Avatar>
              <Box>
                <Typography variant="h6" fontWeight={600}>
                  {chat.name}
                </Typography>
                <Box display="flex" alignItems="center" gap={1}>
                  <Typography variant="caption" color="text.secondary">
                    {onlineMembers.length} of {chat.members.length} online
                  </Typography>
                  <Box display="flex" gap={0.5}>
                    {onlineMembers.slice(0, 3).map((member) => (
                      <Tooltip key={member.id} title={member.name}>
                        <Box
                          sx={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            bgcolor: 'success.main',
                          }}
                        />
                      </Tooltip>
                    ))}
                    {onlineMembers.length > 3 && (
                      <Typography variant="caption" color="text.secondary">
                        +{onlineMembers.length - 3}
                      </Typography>
                    )}
                  </Box>
                </Box>
              </Box>
            </Box>

          </Box>
          {chat.description && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              {chat.description}
            </Typography>
          )}
        </CardContent>
      </Card>

      {/* Messages Area */}
      <Card sx={{ flex: 1, display: 'flex', flexDirection: 'column', borderRadius: 2 }}>
        <Box
          sx={{
            flex: 1,
            overflowY: 'auto',
            p: 2,
            display: 'flex',
            flexDirection: 'column',
            gap: 1,
          }}
        >
          {loading ? (
            <Box>
              {[...Array(5)].map((_, index) => (
                <Box key={index} display="flex" gap={2} mb={2}>
                  <Skeleton variant="circular" width={40} height={40} />
                  <Box flex={1}>
                    <Skeleton variant="text" width="30%" />
                    <Skeleton variant="text" width="80%" />
                  </Box>
                </Box>
              ))}
            </Box>
          ) : renderedMessages.length === 0 ? (
            <Box textAlign="center" py={4}>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                No messages yet
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Start the conversation by sending a message below
              </Typography>
            </Box>
          ) : (
            renderedMessages.map((msg: Message) => {
              const isOwnMessage = msg.senderEmail === currentUser.email;
              const sender = chat.members.find(member => member.email === msg.senderEmail);
              const isSenderOnline = sender?.isOnline || false;

              return (
                <Box
                  key={msg.id}
                  display="flex"
                  gap={2}
                  justifyContent={isOwnMessage ? 'flex-end' : 'flex-start'}
                  mb={1}
                >
                  {!isOwnMessage && (
                    <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.light' }}>
                      <Typography variant="caption" color="primary.main">
                        {getInitials(msg.senderName)}
                      </Typography>
                    </Avatar>
                  )}
                  <Box
                    sx={{
                      maxWidth: '70%',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: isOwnMessage ? 'flex-end' : 'flex-start',
                    }}
                  >
                    <Box
                      sx={{
                        bgcolor: isOwnMessage ? 'primary.main' : 'grey.100',
                        color: isOwnMessage ? 'white' : 'text.primary',
                        px: 2,
                        py: 1,
                        borderRadius: 2,
                        mb: 0.5,
                      }}
                    >
                      <Typography variant="body2">{msg.content}</Typography>
                    </Box>
                    <Box display="flex" alignItems="center" gap={1}>
                      <Typography variant="caption" color="text.secondary">
                        {msg.senderName}
                      </Typography>
                      <Box
                        sx={{
                          width: 6,
                          height: 6,
                          borderRadius: '50%',
                          bgcolor: isSenderOnline ? 'success.main' : 'grey.400',
                        }}
                      />
                      <Typography variant="caption" color="text.secondary">
                        {formatTimestamp(msg.timestamp)}
                      </Typography>
                    </Box>
                  </Box>
                  {/* {isOwnMessage && (
                    <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main' }}>
                      <Typography variant="caption" color="white">
                        {getInitials(msg.senderName)}
                      </Typography>
                    </Avatar>
                  )} */}
                </Box>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </Box>

        <Divider />

      </Card>

      {/* Message Input */}
      <MessageInput 
        onSendMessage={handleSendMessage} 
        disabled={false} 
      />
    </Container>
  );
};

export default ChatInterface;

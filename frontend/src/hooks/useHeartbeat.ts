import { useEffect, useRef } from 'react';
import { useMutation } from '@apollo/client/react';
import { gql } from '@apollo/client';

const HEARTBEAT_MUTATION = gql`
  mutation Heartbeat($userId: ID!) {
    heartbeat(userId: $userId)
  }
`;

interface HeartbeatHookProps {
  userId: number;
  enabled: boolean;
  interval?: number; // in milliseconds, default 30 seconds
}

export const useHeartbeat = ({ userId, enabled, interval = 30000 }: HeartbeatHookProps) => {
  const [sendHeartbeat] = useMutation(HEARTBEAT_MUTATION);
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled || !userId) {
      // Clear existing interval if disabled
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    // Send immediate heartbeat on enable
    sendHeartbeat({
      variables: { userId: userId.toString() },
    }).catch((error) => {
      console.error('[Heartbeat] Failed to send heartbeat:', error);
    });

    // Set up recurring heartbeat
    intervalRef.current = setInterval(() => {
      sendHeartbeat({
        variables: { userId: userId.toString() },
      }).catch((error) => {
        console.error('[Heartbeat] Failed to send heartbeat:', error);
      });
    }, interval);

    // Cleanup on unmount or when dependencies change
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [userId, enabled, interval, sendHeartbeat]);

  // Handle page visibility changes to pause/resume heartbeat
  useEffect(() => {
    if (!enabled) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        // Page is hidden, clear interval
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
      } else {
        // Page is visible, restart heartbeat
        if (!intervalRef.current && userId) {
          // Send immediate heartbeat
          sendHeartbeat({
            variables: { userId: userId.toString() },
          }).catch((error) => {
            console.error('[Heartbeat] Failed to send heartbeat on visibility change:', error);
          });

          // Restart interval
          intervalRef.current = setInterval(() => {
            sendHeartbeat({
              variables: { userId: userId.toString() },
            }).catch((error) => {
              console.error('[Heartbeat] Failed to send heartbeat:', error);
            });
          }, interval);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [enabled, userId, interval, sendHeartbeat]);

  // Handle beforeunload to mark user offline
  useEffect(() => {
    if (!enabled) return;

    const handleBeforeUnload = () => {
      // Send a final heartbeat with a very short TTL or use a different mutation to mark offline
      // For now, we rely on the TTL in Redis to handle disconnect
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [enabled]);
};
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'success' | 'info' | 'warning' | 'error';
  isRead: boolean;
  createdAt: string;
  testId?: string;
  testLibraryId?: string;
  categoryId?: string;
  testName?: string;
  score?: number;
}

// Get read notification IDs from localStorage
const getReadNotificationIds = (): Set<string> => {
  try {
    const stored = localStorage.getItem('readNotificationIds');
    return stored ? new Set(JSON.parse(stored)) : new Set();
  } catch {
    return new Set();
  }
};

// Save read notification IDs to localStorage
const saveReadNotificationIds = (ids: Set<string>) => {
  localStorage.setItem('readNotificationIds', JSON.stringify([...ids]));
};

export const useNotifications = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const { user, userRole } = useAuth();

  const fetchNotifications = async () => {
    if (!user || !userRole) return;

    try {
      setLoading(true);
      let fetchedNotifications: Notification[] = [];
      const readIds = getReadNotificationIds();

      if (userRole === 'candidate') {
        // For candidates: Show notifications when tests are evaluated
        const { data: evaluatedTests, error: candidateError } = await supabase
          .from('tests')
          .select(`
            id,
            status,
            created_at,
            category_id,
            test_library_id,
            test_categories(name),
            evaluations(
              id,
              score,
              feedback,
              evaluated_at
            )
          `)
          .eq('candidate_id', user.id)
          .eq('status', 'evaluated')
          .order('created_at', { ascending: false });

        if (candidateError) throw candidateError;

        fetchedNotifications = evaluatedTests?.map(test => ({
          id: `test-${test.id}`,
          title: 'Test Evaluated',
          message: `Your ${test.test_categories?.name} test has been evaluated with a score of ${test.evaluations?.[0]?.score || 'N/A'}`,
          type: (test.evaluations?.[0]?.score || 0) >= 70 ? 'success' : 'warning',
          isRead: readIds.has(`test-${test.id}`),
          createdAt: test.evaluations?.[0]?.evaluated_at || test.created_at,
          testId: test.id,
          testLibraryId: test.test_library_id,
          categoryId: test.category_id,
          testName: test.test_categories?.name,
          score: test.evaluations?.[0]?.score
        })) || [];

      } else if (userRole === 'teacher') {
        // For teachers: Show notifications for new tests assigned to them
        const { data: assignedTests, error: teacherError } = await supabase
          .from('tests')
          .select(`
            id,
            status,
            assigned_at,
            category_id,
            test_library_id,
            test_categories(name),
            candidate_id
          `)
          .eq('assigned_teacher_id', user.id)
          .eq('status', 'submitted')
          .order('assigned_at', { ascending: false });

        if (teacherError) throw teacherError;

        // Get candidate names separately
        const candidateIds = assignedTests?.map(test => test.candidate_id) || [];
        const { data: candidates } = await supabase
          .from('profiles')
          .select('user_id, full_name')
          .in('user_id', candidateIds);

        const candidateMap = candidates?.reduce((acc, candidate) => {
          acc[candidate.user_id] = candidate.full_name;
          return acc;
        }, {} as Record<string, string>) || {};

        fetchedNotifications = assignedTests?.map(test => ({
          id: `assignment-${test.id}`,
          title: 'New Test Assignment',
          message: `You have been assigned to evaluate ${candidateMap[test.candidate_id] || 'a candidate'}'s ${test.test_categories?.name} test`,
          type: 'info' as const,
          isRead: readIds.has(`assignment-${test.id}`),
          createdAt: test.assigned_at || new Date().toISOString(),
          testId: test.id,
          testLibraryId: test.test_library_id,
          categoryId: test.category_id,
          testName: test.test_categories?.name
        })) || [];
      }

      setNotifications(fetchedNotifications);
      setUnreadCount(fetchedNotifications.filter(n => !n.isRead).length);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = (notificationId: string) => {
    // Update localStorage
    const readIds = getReadNotificationIds();
    readIds.add(notificationId);
    saveReadNotificationIds(readIds);

    // Update local state
    setNotifications(prev => 
      prev.map(n => 
        n.id === notificationId ? { ...n, isRead: true } : n
      )
    );
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  const markAllAsRead = () => {
    // Update localStorage
    const readIds = getReadNotificationIds();
    notifications.forEach(n => readIds.add(n.id));
    saveReadNotificationIds(readIds);

    // Update local state
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  useEffect(() => {
    fetchNotifications();
  }, [user, userRole]);

  // Set up real-time subscriptions for notifications
  useEffect(() => {
    if (!user || !userRole) return;

    let channel: any;

    if (userRole === 'candidate') {
      // Listen for evaluation updates
      channel = supabase
        .channel('candidate-notifications')
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'tests',
            filter: `candidate_id=eq.${user.id}`
          },
          (payload) => {
            if (payload.new.status === 'evaluated') {
              fetchNotifications();
            }
          }
        )
        .subscribe();
    } else if (userRole === 'teacher') {
      // Listen for new test assignments
      channel = supabase
        .channel('teacher-notifications')
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'tests',
            filter: `assigned_teacher_id=eq.${user.id}`
          },
          (payload) => {
            if (payload.new.status === 'submitted' && payload.old.assigned_teacher_id !== payload.new.assigned_teacher_id) {
              fetchNotifications();
            }
          }
        )
        .subscribe();
    }

    return () => {
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [user, userRole]);

  return {
    notifications,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead,
    refetch: fetchNotifications
  };
};

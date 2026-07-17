import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export const useNotifications = () => {
  const { user } = useAuth();

  useEffect(() => {
    // 1. Request native browser notification permission
    if (user && 'Notification' in window) {
      if (Notification.permission === 'default') {
        Notification.requestPermission().then((permission) => {
          console.log(`Browser notification permission: ${permission}`);
        });
      }
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;

    const checkNotifications = async () => {
      try {
        const response = await api.get('/reminders/pending-notifications');
        const pendingReminders = response.data;

        if (pendingReminders.length > 0) {
          pendingReminders.forEach((reminder: any) => {
            const medName = reminder.medicine?.name || 'Medication';
            const dosage = reminder.medicine?.dosage || '1 dose';
            const instructions = reminder.medicine?.notes || 'Take with water.';
            const timeSlot = reminder.time_slot;
            
            // Check if permission is granted, then pop alert
            if ('Notification' in window && Notification.permission === 'granted') {
              const notification = new Notification(`MediAssist AI: Dosing Reminder`, {
                body: `Time for your ${timeSlot} dose of ${medName} (${dosage}).\nInstructions: ${instructions}`,
                icon: 'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>❤️</text></svg>',
                tag: `reminder-${reminder.id}`,
                requireInteraction: true // Keeps notification visible until user interacts
              });

              notification.onclick = () => {
                window.focus();
                // Navigate user to details of this reminder
                window.location.href = `/reminders/${reminder.id}`;
              };
            } else {
              // Fallback to console or custom alert in case browser dispatches are disabled
              console.log(`[FALLBACK ALERT] Take your ${medName} ${dosage} for ${timeSlot}`);
            }

            // Immediately acknowledge so the notification is only sent once
            api.post(`/reminders/pending-notifications/${reminder.id}/ack`)
              .catch(err => console.error('Failed to acknowledge notification', err));
          });
        }
      } catch (error) {
        console.error('Error fetching pending notifications', error);
      }
    };

    // Run immediately, then poll every 30 seconds
    checkNotifications();
    const interval = setInterval(checkNotifications, 30000);

    return () => clearInterval(interval);
  }, [user]);
};

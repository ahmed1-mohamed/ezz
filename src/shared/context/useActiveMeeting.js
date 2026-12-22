import { useContext } from 'react';
import { ActiveMeetingContext } from './ActiveMeetingContextValue.js';

export function useActiveMeeting() {
  const ctx = useContext(ActiveMeetingContext);
  if (!ctx) {
    throw new Error('useActiveMeeting must be used within an ActiveMeetingProvider');
  }
  return ctx;
}

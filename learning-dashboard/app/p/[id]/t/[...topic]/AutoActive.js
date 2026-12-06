'use client';
import { useEffect } from 'react';
import { setActive } from '@/lib/client';

// Otwarcie tematu w trybie nauki ustawia go jako aktywny: Pomodoro (w nagłówku i w zasobniku) publikuje czas do tego tematu.
export default function AutoActive({ topicKey, activeKey }) {
  useEffect(() => {
    if (topicKey !== activeKey) setActive(topicKey).catch(() => {});
  }, [topicKey, activeKey]);
  return null;
}

import React from 'react';
import { useNavigate } from 'react-router-dom';
import NameGeneratorTool from '../components/NameGeneratorTool';
import { AppUser, ToastState } from '../types';

interface NameGeneratorPageProps {
  currentUser: AppUser | null;
  onShowToast: (message: string, type?: ToastState['type']) => void;
}

export default function NameGeneratorPage({
  currentUser,
  onShowToast,
}: NameGeneratorPageProps) {
  const navigate = useNavigate();

  return (
    <NameGeneratorTool
      currentUser={currentUser}
      onBack={() => navigate(currentUser ? '/tools' : '/')}
      backLabel={currentUser ? 'Back to Tools' : 'Back to Home'}
      onShowToast={onShowToast}
    />
  );
}

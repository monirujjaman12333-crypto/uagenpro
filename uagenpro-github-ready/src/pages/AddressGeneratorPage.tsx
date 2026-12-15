import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AddressGeneratorTool from '../components/AddressGeneratorTool';
import { isUserExpired } from '../utils/userStatus';
import { AppUser } from '../types';

interface AddressGeneratorPageProps {
  currentUser: AppUser | { name: string; email: string; role: string; expiryDate?: string; durationDays?: number | string; approvedAt?: string } | null;
  onShowToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export default function AddressGeneratorPage({ currentUser, onShowToast }: AddressGeneratorPageProps) {
  const navigate = useNavigate();

  useEffect(() => {
    if (!currentUser) {
      navigate('/login', { replace: true });
      return;
    }

    if (isUserExpired(currentUser)) {
      onShowToast('Your account access has expired. Please contact admin.', 'error');
      navigate('/tools', { replace: true });
    }
  }, [currentUser, navigate, onShowToast]);

  if (!currentUser) return null;

  return (
    <div className="flex-grow pt-4">
      <AddressGeneratorTool 
        currentUser={currentUser as any}
        onBack={() => navigate('/tools')}
        onShowToast={onShowToast}
      />
    </div>
  );
}

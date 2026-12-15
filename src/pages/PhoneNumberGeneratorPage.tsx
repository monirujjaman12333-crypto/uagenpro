import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import PhoneNumberGeneratorTool from '../components/PhoneNumberGeneratorTool';

interface PhoneNumberGeneratorPageProps {
  currentUser: any;
  onShowToast: (message: string, type?: any) => void;
}

export default function PhoneNumberGeneratorPage({ currentUser, onShowToast }: PhoneNumberGeneratorPageProps) {
  const navigate = useNavigate();

  useEffect(() => {
    if (!currentUser) {
      navigate('/login', { replace: true });
    }
  }, [currentUser, navigate]);

  if (!currentUser) return null;

  return (
    <PhoneNumberGeneratorTool 
      currentUser={currentUser}
      onBack={() => navigate('/tools')}
      onShowToast={onShowToast}
    />
  );
}

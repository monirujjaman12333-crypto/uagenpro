import { AppUser } from '../types';

/**
 * Checks if a user's account has expired based on status and expiryDate.
 * Super Admin (role === 'admin' or email === 'mdmuinali2006@gmail.com') is permanently active.
 */
export function isUserExpired(user: { role?: string; email?: string; status?: string; expiryDate?: string } | null | undefined): boolean {
  if (!user) return false;

  // Super Admin never expires
  if (user.role === 'admin' || user.email === 'mdmuinali2006@gmail.com') {
    return false;
  }

  // Explicitly marked as expired
  if (user.status === 'expired') {
    return true;
  }

  // Approved user with an expiry date
  if (user.status === 'approved' && user.expiryDate) {
    if (user.expiryDate === 'lifetime') {
      return false;
    }
    const expiryTime = new Date(user.expiryDate).getTime();
    if (!isNaN(expiryTime)) {
      return expiryTime <= Date.now();
    }
  }

  return false;
}

/**
 * Formats a date string into readable Bengali / English display format.
 */
export function formatUserDate(dateStr?: string): string {
  if (!dateStr) return 'Not available';
  if (dateStr === 'lifetime') return 'Lifetime';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return dateStr;
  }
}

/**
 * Returns detailed status information and remaining time for a user.
 */
export function getUserExpiryDetails(user: AppUser) {
  const isLifetime = user.expiryDate === 'lifetime' || user.durationDays === 'lifetime' || (!user.expiryDate && user.status === 'approved' && user.role === 'admin');
  const isSuperAdmin = user.role === 'admin' || user.email === 'mdmuinali2006@gmail.com';
  
  const expired = !isSuperAdmin && !isLifetime && isUserExpired(user);
  
  let remainingText = '';
  let formattedExpiry = 'Lifetime Access';

  if (isSuperAdmin || isLifetime) {
    formattedExpiry = 'Lifetime Access';
    remainingText = 'Unlimited';
  } else if (user.expiryDate) {
    const expiryTime = new Date(user.expiryDate).getTime();
    if (!isNaN(expiryTime)) {
      formattedExpiry = formatUserDate(user.expiryDate);
      const diffMs = expiryTime - Date.now();
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      const diffHours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

      if (diffMs <= 0) {
        const pastDays = Math.abs(diffDays);
        if (pastDays === 0) {
          remainingText = 'Expired earlier today';
        } else {
          remainingText = `Expired ${pastDays} day${pastDays > 1 ? 's' : ''} ago`;
        }
      } else if (diffDays === 0) {
        remainingText = `Expires in ${diffHours} hour${diffHours > 1 ? 's' : ''}`;
      } else {
        remainingText = `${diffDays} day${diffDays > 1 ? 's' : ''} remaining`;
      }
    }
  } else if (user.status === 'approved') {
    formattedExpiry = 'Lifetime (Legacy)';
    remainingText = 'Active';
  }

  const formattedApproved = formatUserDate(user.approvedAt || user.createdAt);

  return {
    isExpired: expired,
    isLifetime,
    isSuperAdmin,
    formattedExpiry,
    formattedApproved,
    remainingText,
    effectiveStatus: expired ? 'expired' : user.status
  };
}

/**
 * Calculates a future expiry ISO string given a duration.
 */
export function calculateExpiryDate(days: number | 'lifetime', startDate: Date = new Date()): string {
  if (days === 'lifetime') {
    return 'lifetime';
  }
  const target = new Date(startDate.getTime() + days * 24 * 60 * 60 * 1000);
  return target.toISOString();
}
